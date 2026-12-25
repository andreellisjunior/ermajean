import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Public pages can run independently while account services are offline.
  if (process.env.NEXT_PUBLIC_KITCHEN_MODE === "guest") {
    const path = request.nextUrl.pathname;
    if (path === "/api/recipe-import") return supabaseResponse;
    if (path.startsWith("/api/"))
      return NextResponse.json(
        { error: "Account services are offline." },
        { status: 503 },
      );
    if (
      ![
        "/",
        "/try",
        "/free-ai-recipes",
        "/thank-you",
        "/tos",
        "/privacy-policy",
        "/24-free-ai-recipes.pdf",
        "/robots.txt",
        "/sitemap.xml",
        "/sitemap-0.xml",
      ].includes(path) &&
      !(
        process.env.NODE_ENV === "development" &&
        path.startsWith("/design-preview/")
      )
    )
      return NextResponse.redirect(new URL("/try", request.url));
    return supabaseResponse;
  }
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // refreshing the auth token
  await supabase.auth.getUser();

  return supabaseResponse;
}
