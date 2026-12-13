import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["es", "en"];

/** Redirige "/" y rutas sin idioma al idioma preferido del visitante. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) return NextResponse.next();

  const cookie = req.cookies.get("lang")?.value;
  const accept = req.headers.get("accept-language") || "";
  const locale =
    cookie && LOCALES.includes(cookie) ? cookie : /^\s*en\b/i.test(accept) ? "en" : "es";

  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|admin|_next|images|brand|favicon.ico|icon.svg|apple-icon.png|og|robots.txt|sitemap.xml).*)"],
};
