import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AdminAuditTargetType } from "@/types";

const SENSITIVE_KEY_PATTERN = /(password|secret|token|apikey|api_key|service_role|authorization|cookie)/i;

function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!input || typeof input !== "object") {
    return {};
  }

  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      clean[key] = "[REDACTED]";
      continue;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      clean[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

export function extractClientIp(request?: Request): string {
  if (!request) return "";
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim().slice(0, 64) ?? "";
  }
  const realIp = request.headers.get("x-real-ip");
  return realIp ? realIp.trim().slice(0, 64) : "";
}

export interface RecordAuditLogInput {
  actorId: string | null;
  actorEmail: string;
  actorRole?: string;
  action: string;
  targetType: AdminAuditTargetType;
  targetId?: string | null;
  targetLabel?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
  request?: Request;
}

/**
 * Writes an immutable audit log entry to `public.admin_audit_logs` via server-only service_role.
 * Never throws secrets and reports cleanly whether persistence succeeded.
 */
export async function recordAdminAuditLog(
  input: RecordAuditLogInput
): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return { ok: false, error: "Supabase admin client unavailable" };
  }

  const { error } = await adminClient.from("admin_audit_logs").insert({
    actor_id: input.actorId,
    actor_email: input.actorEmail.slice(0, 200),
    actor_role: (input.actorRole ?? "super_admin").slice(0, 40),
    action: input.action.slice(0, 100),
    target_type: input.targetType,
    target_id: input.targetId ? input.targetId.slice(0, 120) : null,
    target_label: (input.targetLabel ?? "").slice(0, 200),
    reason: (input.reason ?? "").slice(0, 500),
    metadata: sanitizeAuditMetadata(input.metadata),
    ip_address: extractClientIp(input.request),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
