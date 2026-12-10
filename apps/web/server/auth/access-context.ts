import "server-only";

import { UnauthenticatedError } from "@acme/shared";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { routes } from "../../routes";
import { getAuth } from "./better-auth";

export interface AppUser {
  readonly id: string;
  readonly name: string;
}

/**
 * La session Better Auth, vérifiée en base. Le proxy ne regarde que la présence du cookie :
 * c'est ici que l'identité est réellement établie.
 */
async function currentUser(): Promise<AppUser | null> {
  // `headers()` d'abord : il rend la page dynamique avant que la base ne soit sollicitée,
  // sans quoi `next build` tente un prérendu et réclame `DATABASE_URL`.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session ? { id: session.user.id, name: session.user.name } : null;
}

/** Contexte d'accès : tout service métier reçoit `user.id` comme prédicat d'appartenance. */
export async function requireUser(): Promise<AppUser> {
  const user = await currentUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}

/**
 * Variante des pages : une session expirée ou révoquée renvoie vers la connexion au lieu
 * d'afficher une erreur. Le cookie, encore présent, a laissé passer le proxy.
 */
export async function requirePageUser(): Promise<AppUser> {
  const user = await currentUser();
  if (!user) redirect(routes.signIn);
  return user;
}
