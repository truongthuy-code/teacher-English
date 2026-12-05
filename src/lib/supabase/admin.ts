import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";

/**
 * Server-only Supabase Admin Client backed by `SUPABASE_SERVICE_ROLE_KEY`.
 *
 * SECURITY INVARIANTS:
 * 1. NEVER import this module inside Client Components (`"use client"`).
 * 2. NEVER prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`.
 * 3. ONLY instantiate AFTER verifying `requireSuperAdmin()` on the server.
 */

export interface SupabaseAdminStatus {
  supabaseConfigured: boolean;
  serviceRoleConfigured: boolean;
}

export function getSupabaseAdminStatus(): SupabaseAdminStatus {
  if (typeof window !== "undefined") {
    throw new Error("getSupabaseAdminStatus() must only be called on the server.");
  }

  const { configured } = getSupabaseConfig();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  return {
    supabaseConfigured: configured,
    serviceRoleConfigured: configured && serviceRoleKey.length > 20,
  };
}

export function isSupabaseServiceRoleConfigured(): boolean {
  return getSupabaseAdminStatus().serviceRoleConfigured;
}

export function createSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY VIOLATION: createSupabaseAdminClient() cannot run in the browser."
    );
  }

  const { url, configured } = getSupabaseConfig();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!configured || serviceRoleKey.length <= 20) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
