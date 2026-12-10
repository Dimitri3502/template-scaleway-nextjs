import { getSessionCookie } from "better-auth/cookies";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { routes } from "./routes";

const PUBLIC_PATHS: readonly string[] = [routes.home, routes.signIn, routes.signUp];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname) || pathname.startsWith(routes.api.auth);
}

/**
 * Filtre optimiste : il ne vérifie que la présence du cookie de session, sans base. La session
 * elle-même est validée par `requireUser()` à chaque page, action et route d'API.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPublic(pathname) || getSessionCookie(request)) return NextResponse.next();

  if (pathname.startsWith(routes.api.root)) {
    return NextResponse.json({ error: "error.unauthenticated" }, { status: 401 });
  }
  return NextResponse.redirect(new URL(routes.signIn, request.url));
}

export const config = {
  matcher: [
    // Tout sauf les fichiers statiques et les internes Next (le service worker et le
    // manifeste doivent rester accessibles hors session).
    "/((?!_next|sw\\.js|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ico|ttf|woff2?|webmanifest)).*)",
    "/(api)(.*)",
  ],
};
