import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Exclude API routes (each Route Handler enforces its own Node.js auth),
    // Next.js internals, metadata files, and all static assets so Edge Middleware
    // only runs on actual HTML page navigations.
    "/((?!api/|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff|woff2|ttf|eot|txt|xml)$).*)",
  ],
};
