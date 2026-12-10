import { passkeyClient } from "@better-auth/passkey/client";
import { createAuthClient } from "better-auth/react";

/** Même origine que l'application : aucune URL à configurer côté navigateur. */
export const authClient = createAuthClient({ plugins: [passkeyClient()] });
