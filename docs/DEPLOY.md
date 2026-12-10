# Déploiement sur Scaleway

Cible : **Serverless Containers** pour l'application, **Managed Database** pour PostgreSQL,
**Object Storage** pour les fichiers, le tout décrit dans `infra/` avec Pulumi. Un seul stack
(`prod`), lancé depuis votre poste — il n'y a pas de CI.

## 1. Prérequis

- La CLI [Pulumi](https://www.pulumi.com/docs/install/) et un compte Pulumi (le backend gratuit
  suffit ; `pulumi login --local` fonctionne aussi).
- La CLI [scw](https://github.com/scaleway/scaleway-cli), configurée avec un profil.
- Docker en état de construire une image `linux/amd64`.

Les identifiants Scaleway viennent d'un profil `scw` — jamais de variables d'environnement.
La CLI en stocke autant que vous avez d'organisations, dans `~/.config/scw/config.yaml` :

```bash
scw init --profile mon-profil     # créer ; scw config profile list pour lister
```

Le stack désigne ensuite le profil à employer (étape suivante), et c'est ce profil-là qui fait
autorité — pas celui actif dans votre session. Avec plusieurs organisations sur la même
machine, il devient impossible de déployer dans la mauvaise : `pulumi up` et `pnpm deploy`
tirent leur identité du même endroit, et `pnpm deploy` efface les `SCW_*` traînant dans
l'environnement avant d'appeler Pulumi.

## 2. Créer le stack

```bash
cd infra
pnpm install
pulumi stack init prod

# Lie le stack à une organisation. Obligatoire : pnpm deploy s'arrête sans cette clé.
pulumi config set scaleway:profile mon-profil

# Autorise votre poste à joindre l'endpoint public de PostgreSQL (migrations, db:studio).
# Obligatoire : pnpm deploy applique les migrations depuis ce poste.
pulumi config set adminCidr "$(curl -4 -s https://ifconfig.me)/32"

# Facultatif — domaine custom et DNS, voir section 9.
pulumi config set appHostname app.mondomaine.fr
pulumi config set cloudflareZoneId 0123456789abcdef0123456789abcdef
pulumi config set --secret cloudflare:apiToken cf_xxxxxxxx
```

`pulumi config set --secret` chiffre la valeur, mais `Pulumi.prod.yaml` est ignoré par git :
il appartient à un projet, pas au template. Gardez-le hors du dépôt et recopiez-le dans
`infra/` après chaque clone — `Pulumi.prod.yaml.example` est le seul gabarit versionné.

## 3. Amorçage — en deux temps

Le registre doit exister avant le premier envoi d'image, et le conteneur ne peut pas démarrer
sans image. Le premier passage crée donc tout **sauf** le conteneur :

```bash
cd infra
pulumi preview     # vérifie la configuration sans rien créer
pulumi up
```

Puis le déploiement proprement dit, depuis la racine du dépôt :

```bash
pnpm deploy
```

`pnpm deploy` enchaîne : `docker login` sur le registre → `docker buildx build --push` avec les
build args → `pnpm db:migrate` → `pulumi config set imageTag <sha>` → `pulumi up`. Le conteneur
est créé à ce moment-là, et `pulumi stack output appUrl` donne l'URL.

Sans domaine custom, ce premier déploiement fait un second `pulumi up` : Better Auth doit
connaître l'URL publique (`BETTER_AUTH_URL`), et le conteneur n'apprend son endpoint Scaleway
qu'une fois créé. `pnpm deploy` le recopie dans `containerUrl`, puis repasse.

Le build passe par un builder `docker-container` dédié (`deploy-scaleway`), créé au premier
déploiement : l'image part au registre depuis BuildKit, le magasin d'images local n'est jamais
sollicité.

Les fois suivantes, `pnpm deploy` seul suffit.

## 4. Migrations

`pnpm deploy` les applique lui-même : une fois l'image poussée, avant que `pulumi up` ne la mette
en service. Elles partent de votre poste, par l'endpoint public protégé par `adminCidr` — d'où
l'arrêt immédiat du déploiement si ce bloc n'est pas configuré.

Le schéma migre donc pendant que la version précédente sert encore le trafic : **une migration
doit rester compatible avec le code déjà en ligne**. Renommer ou supprimer une colonne, la passer
en `NOT NULL` sans valeur par défaut — cela se fait en deux déploiements.

`SKIP_MIGRATIONS=1 pnpm deploy` ne publie que l'image, sans toucher au schéma.

Hors déploiement, à la main :

```bash
cd infra && pulumi stack output databaseUrl --show-secrets --stack prod
# puis, à la racine :
DATABASE_URL='<la valeur ci-dessus>' pnpm db:migrate
```

Elles ne sont pas appliquées au démarrage du conteneur : ce serait une course dès que plusieurs
instances démarrent en même temps. Pour les sortir du poste de développement, la bonne brique est
un **Serverless Job** dédié, déclenché avant la mise à jour du conteneur.

## 5. Le piège des variables NEXT_PUBLIC_*

Next.js **inline** les variables `NEXT_PUBLIC_*` dans le bundle **au moment du build**. Les
déclarer comme variables d'environnement du conteneur Scaleway n'a donc aucun effet : le build
passe, l'application se déploie, et le navigateur ne voit jamais la valeur.

Dans ce template elles sont des `ARG` du `Dockerfile`, passés par `scripts/deploy.mjs` depuis la
configuration Pulumi. Si vous ajoutez une variable publique, ajoutez-la aux trois endroits :
`Dockerfile` (ARG + ENV de l'étage `builder`), `scripts/deploy.mjs` (`--build-arg`) et
`turbo.json` (`globalEnv`).

Les secrets, eux, sont bien des variables d'exécution : ils arrivent par
`secretEnvironmentVariables` dans `infra/src/app.ts`.

## 6. Authentification

Better Auth tourne dans l'application, sur la base PostgreSQL : aucun service tiers, aucune clé
à fournir. `BETTER_AUTH_SECRET`, qui signe les cookies de session, est tiré au hasard par Pulumi
(`random.RandomPassword`) et injecté comme secret.

On ne se connecte que par **clé d'accès** (passkey). Une clé est liée au nom d'hôte de
`BETTER_AUTH_URL` : le domaine custom s'il est défini, sinon l'endpoint Scaleway. **Fixez le
domaine avant les premières inscriptions** : les clés créées sur l'endpoint Scaleway ne
fonctionneront plus une fois l'application passée sous `app.mondomaine.fr`, et il n'existe
aucun autre moyen de se connecter pour en créer de nouvelles.

## 7. Ce que Pulumi crée

| Ressource | Fichier | Remarque |
| --- | --- | --- |
| Réseau privé régional | `src/network.ts` | Le conteneur joint PostgreSQL sans passer par Internet |
| Instance PostgreSQL 17 | `src/database.ts` | `DB-DEV-S` par défaut, sauvegardes quotidiennes 7 jours |
| ACL de la base | `src/database.ts` | Créée uniquement si `adminCidr` est défini |
| Privilèges de l'utilisateur | `src/database.ts` | `all` sur la base : Scaleway n'accorde rien par défaut |
| Bucket privé versionné | `src/storage.ts` | CORS ouvert pour l'envoi direct navigateur → bucket |
| Application IAM + clé API | `src/storage.ts` | Portée limitée aux objets du projet |
| Namespace de registre | `src/registry.ts` | Privé |
| Namespace + conteneur | `src/app.ts` | `minScale: 1`, `maxScale: 3`, port 8080 |
| Secret Better Auth | `src/app.ts` | Tiré au hasard, le changer déconnecte tout le monde |
| CNAME + domaine du conteneur | `src/dns.ts` | Seulement si `appHostname` et `cloudflareZoneId` sont définis |

Sorties utiles : `appUrl`, `containerUrl`, `registryEndpoint`, `bucketName`, `databaseUrl`
(secrète). `appUrl` renvoie le domaine custom dès qu'il est câblé, sinon l'endpoint Scaleway.

## 8. Coût indicatif

Avec les valeurs par défaut, comptez de l'ordre de **20 à 30 € par mois** : l'essentiel vient de
l'instance PostgreSQL `DB-DEV-S` et de `minScale: 1` sur le conteneur. Deux leviers :

- `pulumi config set minScale 0` — le conteneur ne coûte plus qu'à l'usage, au prix d'un
  démarrage à froid de quelques secondes sur la première requête.
- Un nœud de base plus petit ou mutualisé si le projet est un prototype.

Vérifiez les tarifs à jour sur [scaleway.com/fr/tarifs](https://www.scaleway.com/fr/tarifs/) :
cet ordre de grandeur n'engage rien.

## 9. Nom de domaine

`infra/src/dns.ts` s'en charge, à condition que la zone soit chez **Cloudflare**. Le module est
inerte tant que `appHostname` et `cloudflareZoneId` ne sont pas configurés : un projet qui n'en
veut pas n'a rien à faire, et aucun jeton Cloudflare à fournir.

### Ce que Pulumi pose

1. Un CNAME `app.mondomaine.fr` → endpoint du conteneur.
2. Un `scaleway.containers.Domain`, qui attache le nom au conteneur et déclenche l'émission du
   certificat. `dependsOn` garantit l'ordre : Scaleway valide par un challenge HTTP-01 et le
   CNAME doit résoudre avant.

### Configuration

Le jeton Cloudflare se fabrique dans *My Profile → API Tokens*, à partir du gabarit
**« Edit zone DNS »** (`Zone:DNS:Edit` + `Zone:Read`), restreint à la seule zone concernée.
L'identifiant de zone se lit dans l'onglet *Overview* du domaine. Il passe par
`pulumi config set --secret cloudflare:apiToken`, jamais par une variable d'environnement — le
stack porte son identité, comme pour `scaleway:profile`.

`appHostname` devient aussi l'URL de Better Auth, donc l'identifiant des clés d'accès (voir
section 6).

### Si le domaine reste en erreur

Scaleway a **trois minutes** pour valider ; passé ce délai le domaine part en `error` et il faut
relancer `pulumi up`. Les causes habituelles :

- CNAME pas encore propagé, ou **cache DNS négatif** si le nom a été interrogé avant sa création ;
- un ancien enregistrement au TTL long ;
- un enregistrement **CAA** qui n'autorise pas `letsencrypt.org` ;
- le proxy Cloudflare (`cloudflareProxied`), qui met en cache `/.well-known/acme-challenge`.

`appHostname` doit être un sous-domaine : l'apex demanderait le CNAME flattening de Cloudflare,
hors périmètre de ce socle.

## 10. Détruire

```bash
cd infra && pulumi destroy --stack prod
```

Le bucket refuse d'être détruit s'il contient encore des objets : videz-le, ou passez
`forceDestroy: true` sur la ressource `object.Bucket`.

Les enregistrements Cloudflare partent avec le reste : le jeton doit être encore valide.
