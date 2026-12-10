import { closeDb, getDb } from "./client";
import { loadLocalEnv } from "./load-env";
import { notes } from "./schema/notes";
import { users } from "./schema/users";

loadLocalEnv();

/**
 * Jeu de démonstration minimal. L'utilisateur créé ici n'a aucune clé d'accès, on ne peut
 * donc pas s'y connecter : il sert à vérifier que les migrations sont appliquées et que les
 * requêtes fonctionnent. Les vrais comptes naissent à l'inscription.
 */
const DEMO_EMAIL = "demo-seed@users.invalid";
const SEED_AUTHOR = "seed";

const db = getDb();

const [owner] = await db
  .insert(users)
  .values({
    name: "Utilisateur démo",
    email: DEMO_EMAIL,
    createdBy: SEED_AUTHOR,
    updatedBy: SEED_AUTHOR,
  })
  .onConflictDoNothing({ target: users.email })
  .returning();

if (owner) {
  await db.insert(notes).values([
    {
      ownerId: owner.id,
      title: "Première note",
      body: "Cette note vient du seed. Supprimez-la quand la verticale de démonstration part.",
      createdBy: SEED_AUTHOR,
      updatedBy: SEED_AUTHOR,
    },
    {
      ownerId: owner.id,
      title: "Deuxième note",
      body: "",
      createdBy: SEED_AUTHOR,
      updatedBy: SEED_AUTHOR,
    },
  ]);
  console.warn("Seed applied.");
} else {
  console.warn("Seed skipped: demo user already exists.");
}

await closeDb();
