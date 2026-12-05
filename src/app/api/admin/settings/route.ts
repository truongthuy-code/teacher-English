import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAdminAuditLog } from "@/lib/admin/audit-log";
import {
  adminGuardErrorResponse,
  requireSuperAdmin,
} from "@/lib/admin/auth-guard";
import { DEMO_ADMIN_SETTINGS } from "@/lib/admin/demo-preview-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { SystemSettingsMap } from "@/types";

const DEFAULT_SETTINGS: SystemSettingsMap = { ...DEMO_ADMIN_SETTINGS };

const patchSettingsSchema = z.object({
  registration_enabled: z.boolean().optional(),
  maintenance_mode: z.boolean().optional(),
  max_upload_mb: z.number().int().min(1).max(50).optional(),
  ai_generate_rate_limit_10m: z.number().int().min(1).max(200).optional(),
  ai_speaking_rate_limit_10m: z.number().int().min(1).max(300).optional(),
  announcement_banner: z.string().trim().max(300).nullable().optional(),
  reason: z.string().trim().max(400).optional(),
});

const SETTING_DESCRIPTIONS: Record<keyof SystemSettingsMap, string> = {
  registration_enabled: "Cho phép giáo viên tự đăng ký tài khoản mới tại /register",
  maintenance_mode: "Bật chế độ bảo trì hệ thống (Super Admin vẫn truy cập được /admin)",
  max_upload_mb: "Dung lượng tối đa cho mỗi tệp tài liệu tải lên (MB)",
  ai_generate_rate_limit_10m: "Giới hạn lượt gọi AI Lesson Generator mỗi 10 phút / người dùng",
  ai_speaking_rate_limit_10m: "Giới hạn lượt gọi AI Speaking mỗi 10 phút / người dùng",
  announcement_banner: "Thông báo toàn hệ thống hiển thị cho người dùng (null để ẩn)",
};

export async function GET() {
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: true,
    rateLimitBucket: "admin-settings-read",
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  if (guard.mode === "demo") {
    return NextResponse.json({
      ok: true,
      mode: "demo",
      readOnly: true,
      settings: DEMO_ADMIN_SETTINGS,
    });
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const { data, error } = await adminClient
    .from("system_settings")
    .select("key, value, updated_at");

  if (error) {
    return NextResponse.json(
      { error: "Không thể tải cấu hình hệ thống." },
      { status: 500 }
    );
  }

  const settings: SystemSettingsMap = { ...DEFAULT_SETTINGS };
  for (const row of data ?? []) {
    const key = String(row.key);
    switch (key) {
      case "registration_enabled":
        if (typeof row.value === "boolean") settings.registration_enabled = row.value;
        break;
      case "maintenance_mode":
        if (typeof row.value === "boolean") settings.maintenance_mode = row.value;
        break;
      case "max_upload_mb":
        if (typeof row.value === "number") settings.max_upload_mb = row.value;
        break;
      case "ai_generate_rate_limit_10m":
        if (typeof row.value === "number") settings.ai_generate_rate_limit_10m = row.value;
        break;
      case "ai_speaking_rate_limit_10m":
        if (typeof row.value === "number") settings.ai_speaking_rate_limit_10m = row.value;
        break;
      case "announcement_banner":
        if (typeof row.value === "string" || row.value === null) {
          settings.announcement_banner = row.value;
        }
        break;
      default:
        break;
    }
  }

  return NextResponse.json({
    ok: true,
    mode: "supabase",
    readOnly: false,
    settings,
  });
}

export async function PATCH(request: Request) {
  const guard = await requireSuperAdmin({
    requireWritable: true,
    requireServiceRole: true,
    request,
    rateLimitBucket: "admin-settings-write",
    maxRequestsPer5Min: 20,
  });
  if (!guard.ok) {
    return adminGuardErrorResponse(guard);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON không hợp lệ." }, { status: 400 });
  }

  const parsed = patchSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dữ liệu cấu hình hệ thống không hợp lệ.",
        details: parsed.error.issues.map((i) => i.message),
      },
      { status: 400 }
    );
  }

  const { reason, ...updates } = parsed.data;
  const entries = Object.entries(updates).filter(([, v]) => v !== undefined);

  if (entries.length === 0) {
    return NextResponse.json(
      { error: "Không có thay đổi cấu hình nào được gửi lên." },
      { status: 400 }
    );
  }

  const adminClient = createSupabaseAdminClient();
  if (!adminClient) {
    return NextResponse.json(
      { error: "Supabase admin client unavailable." },
      { status: 503 }
    );
  }

  const rowsToUpsert = entries.map(([key, value]) => ({
    key,
    value: value === "" ? null : value,
    description: SETTING_DESCRIPTIONS[key as keyof SystemSettingsMap] ?? "",
    updated_by: guard.actor.id,
  }));

  const { error } = await adminClient
    .from("system_settings")
    .upsert(rowsToUpsert, { onConflict: "key" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await recordAdminAuditLog({
    actorId: guard.actor.id,
    actorEmail: guard.actor.email,
    actorRole: guard.actor.role,
    action: "settings.update",
    targetType: "system",
    targetId: entries.map(([k]) => k).join(","),
    targetLabel: entries.map(([k]) => k).join(", "),
    reason: reason || "Cập nhật cấu hình vận hành hệ thống",
    metadata: Object.fromEntries(entries),
    request,
  });

  return NextResponse.json({
    ok: true,
    updatedKeys: entries.map(([k]) => k),
  });
}
