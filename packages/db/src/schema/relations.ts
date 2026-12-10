import { relations } from "drizzle-orm";

import { attachments } from "./attachments";
import { passkeys, sessions } from "./auth";
import { notes } from "./notes";
import { users } from "./users";

export const usersRelations = relations(users, ({ many }) => ({
  notes: many(notes),
  sessions: many(sessions),
  passkeys: many(passkeys),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const passkeysRelations = relations(passkeys, ({ one }) => ({
  user: one(users, { fields: [passkeys.userId], references: [users.id] }),
}));

export const notesRelations = relations(notes, ({ many, one }) => ({
  owner: one(users, { fields: [notes.ownerId], references: [users.id] }),
  attachments: many(attachments),
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  note: one(notes, { fields: [attachments.noteId], references: [notes.id] }),
}));
