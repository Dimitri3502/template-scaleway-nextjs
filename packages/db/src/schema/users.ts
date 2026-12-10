import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { auditColumns } from "./columns";

/**
 * Compte Better Auth, source de vérité de l'identité. Pas de mot de passe : on ne s'y
 * connecte que par clé d'accès (`passkeys`). `email` est exigé et unique par Better Auth ;
 * faute d'adresse réelle, il porte une valeur synthétique en `.invalid`, jamais affichée.
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().default(""),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  ...auditColumns(),
});

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
