import { NextResponse } from "next/server";
import { auth } from "@/auth";

/**
 * Protection optimiste de l'espace gérant (/admin).
 * La vérification complète (session + rôle) est refaite dans chaque page et chaque action serveur.
 */
export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = Boolean(req.auth?.user);
  const isLoginPage = nextUrl.pathname === "/admin/login";

  if (isLoginPage) {
    if (isLoggedIn) return NextResponse.redirect(new URL("/admin", nextUrl));
    return NextResponse.next();
  }

  if (!isLoggedIn) {
    const login = new URL("/admin/login", nextUrl);
    if (nextUrl.pathname !== "/admin") {
      login.searchParams.set("callbackUrl", nextUrl.pathname + nextUrl.search);
    }
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
