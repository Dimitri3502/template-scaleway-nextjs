import { getAuth } from "../../../../server/auth/better-auth";

/** Points d'entrée de Better Auth : cérémonies WebAuthn, session, déconnexion. */
export function GET(request: Request): Promise<Response> {
  return getAuth().handler(request);
}

export function POST(request: Request): Promise<Response> {
  return getAuth().handler(request);
}
