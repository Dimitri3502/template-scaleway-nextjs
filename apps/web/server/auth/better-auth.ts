import "server-only";

import { randomUUID } from "node:crypto";

import { accounts, getDb, passkeys, sessions, users, verifications } from "@acme/db";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";

import { getTranslations } from "../../i18n";
import { USER_NAME_MAX_LENGTH } from "../../lib/account-constraints";
import { recordAuditEvent } from "./audit";

/**
 * Better Auth exige une adresse unique. Le compte n'en a pas : `.invalid` est réservé
 * (RFC 2606) et ne sera jamais délivrable.
 */
function placeholderEmail(userId: string): string {
  return `${userId}@users.invalid`;
}

/** Le nom arrive du navigateur par le `context` de la cérémonie : on le borne ici. */
function parseUserName(context: string | null | undefined): string {
  const name = context?.trim() ?? "";
  if (name.length === 0 || name.length > USER_NAME_MAX_LENGTH) {
    throw new APIError("BAD_REQUEST", { message: "Invalid user name" });
  }
  return name;
}

function createAuth() {
  return betterAuth({
    appName: getTranslations()("app.name"),
    // `BETTER_AUTH_URL` et `BETTER_AUTH_SECRET` sont lus dans l'environnement.
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        passkey: passkeys,
      },
    }),
    advanced: { database: { generateId: "uuid" } },
    telemetry: { enabled: false },
    databaseHooks: {
      session: {
        create: {
          after: async (session) => recordAuditEvent("user.signed_in", { userId: session.userId }),
        },
      },
    },
    plugins: [
      passkey({
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
        registration: {
          // Inscription par la seule clé d'accès : le compte naît à la vérification.
          requireSession: false,
          resolveUser: ({ context }) => {
            const name = parseUserName(context);
            return { id: randomUUID(), name, displayName: name };
          },
          afterVerification: async ({ ctx, user }) => {
            // Avec une session, la clé s'ajoute à un compte existant : rien à créer.
            if (await ctx.context.internalAdapter.findUserById(user.id)) return;
            const created = await ctx.context.internalAdapter.createUser(
              {
                id: user.id,
                name: user.name,
                email: placeholderEmail(user.id),
              },
              { method: "passkey" },
            );
            recordAuditEvent("user.signed_up", { userId: created.id });
            return { userId: created.id };
          },
        },
      }),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & { appAuth?: Auth | undefined };

/** Paresseuse comme `getDb()` : `next build` importe ce module sans base ni secret. */
export function getAuth(): Auth {
  globalForAuth.appAuth ??= createAuth();
  return globalForAuth.appAuth;
}
