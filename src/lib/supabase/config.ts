import type { AuthMode } from "@/types";

export const DEMO_SESSION_COOKIE = "teai_demo_session";
export type DemoSessionValue = "authenticated" | "onboarding";

export function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  configured: boolean;
} {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const isValidUrl =
    url.startsWith("https://") || url.startsWith("http://localhost");
  const configured = Boolean(isValidUrl && anonKey.length > 20);

  return {
    url,
    anonKey,
    configured,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

export function getAuthMode(): AuthMode {
  return isSupabaseConfigured() ? "supabase" : "demo";
}

export function getPublicSiteUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}
