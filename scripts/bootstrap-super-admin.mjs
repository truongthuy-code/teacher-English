#!/usr/bin/env node
/**
 * Teacher English AI — One-time Server-Side Super Admin Bootstrap Script
 *
 * SECURITY RULES:
 * - Never hardcodes passwords, emails, or API keys.
 * - Requires an already-registered Supabase Auth user (register via `/register`
 *   or Supabase Auth Dashboard first) so passwords never appear in CLI history.
 * - Refuses to run if an active `super_admin` already exists unless `--allow-additional`
 *   is explicitly passed.
 *
 * Usage:
 *   node scripts/bootstrap-super-admin.mjs --email=owner@domain.com
 *   node scripts/bootstrap-super-admin.mjs --email=owner@domain.com --dry-run
 *   SUPER_ADMIN_EMAIL=owner@domain.com node scripts/bootstrap-super-admin.mjs
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createClient } from "@supabase/supabase-js";

function loadDotEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function parseArgs(argv) {
  const result = {
    email: "",
    dryRun: false,
    allowAdditional: false,
    help: false,
  };

  for (const arg of argv) {
    if (arg === "--dry-run") result.dryRun = true;
    else if (arg === "--allow-additional") result.allowAdditional = true;
    else if (arg === "--help" || arg === "-h") result.help = true;
    else if (arg.startsWith("--email=")) {
      result.email = arg.slice("--email=".length).trim().toLowerCase();
    }
  }

  return result;
}

function printUsage() {
  console.log(`
Teacher English AI — Bootstrap Super Admin (Server-only CLI)

Cách dùng:
  node scripts/bootstrap-super-admin.mjs --email=<email-da-dang-ky> [--dry-run] [--allow-additional]

Biến môi trường yêu cầu (đọc từ shell hoặc .env.local):
  NEXT_PUBLIC_SUPABASE_URL   URL dự án Supabase
  SUPABASE_SERVICE_ROLE_KEY  Service Role Key (CHỈ dùng phía server, không commit lên Git)
  SUPER_ADMIN_EMAIL          (Tùy chọn nếu không truyền --email=...)
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    process.exit(0);
  }

  loadDotEnvLocal();

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const targetEmail = (
    args.email ||
    (process.env.SUPER_ADMIN_EMAIL ?? "").trim().toLowerCase()
  ).trim();

  if (!supabaseUrl || !supabaseUrl.startsWith("http")) {
    console.error("LỖI: Thiếu NEXT_PUBLIC_SUPABASE_URL hợp lệ.");
    process.exit(1);
  }
  if (!serviceRoleKey || serviceRoleKey.length <= 20) {
    console.error(
      "LỖI: Thiếu SUPABASE_SERVICE_ROLE_KEY (server-only). Tuyệt đối không đặt tiền tố NEXT_PUBLIC_."
    );
    process.exit(1);
  }
  if (!targetEmail || !targetEmail.includes("@")) {
    console.error(
      "LỖI: Thiếu email mục tiêu. Truyền --email=owner@domain.com hoặc đặt biến SUPER_ADMIN_EMAIL."
    );
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  // 1. Guard against unintentionally adding extra Super Admins
  const { count: existingCount, error: countErr } = await adminClient
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin")
    .eq("account_status", "active");

  if (countErr) {
    console.error(
      "LỖI: Không thể truy vấn public.profiles. Hãy chắc chắn bạn đã chạy migration 202612050009_add_super_admin.sql.",
      countErr.message
    );
    process.exit(1);
  }

  if ((existingCount ?? 0) > 0 && !args.allowAdditional) {
    console.error(
      `DỪNG AN TOÀN: Hệ thống đã có ${existingCount} tài khoản super_admin đang hoạt động.\n` +
        "Nếu bạn thực sự muốn cấp thêm Super Admin, hãy quản lý tại /admin/users hoặc truyền thêm cờ --allow-additional."
    );
    process.exit(1);
  }

  // 2. Locate registered account in `public.profiles`
  const { data: profile, error: findErr } = await adminClient
    .from("profiles")
    .select("id, email, display_name, role, account_status, is_protected_root")
    .ilike("email", targetEmail)
    .maybeSingle();

  if (findErr) {
    console.error("LỖI khi tìm hồ sơ người dùng:", findErr.message);
    process.exit(1);
  }

  if (!profile) {
    console.error(
      `KHÔNG TÌM THẤY tài khoản "${targetEmail}" trong public.profiles.\n` +
        "Vui lòng đăng ký tài khoản tại /register (hoặc tạo user trong Supabase Auth Dashboard) và xác thực email trước, sau đó chạy lại lệnh này."
    );
    process.exit(1);
  }

  const setAsRoot = (existingCount ?? 0) === 0;

  if (args.dryRun) {
    console.log("[DRY RUN] Hợp lệ. Thay đổi dự kiến:");
    console.log(`  - User ID:           ${profile.id}`);
    console.log(`  - Email:             ${profile.email}`);
    console.log(`  - Role:              ${profile.role} -> super_admin`);
    console.log(`  - Account Status:    ${profile.account_status} -> active`);
    console.log(`  - is_protected_root: ${Boolean(profile.is_protected_root)} -> ${setAsRoot}`);
    console.log("Không có dữ liệu nào bị thay đổi ở chế độ --dry-run.");
    process.exit(0);
  }

  // 3. Promote to Super Admin (and root if first Super Admin)
  const { error: updateErr } = await adminClient
    .from("profiles")
    .update({
      role: "super_admin",
      account_status: "active",
      is_protected_root: setAsRoot ? true : Boolean(profile.is_protected_root),
      onboarding_completed: true,
    })
    .eq("id", profile.id);

  if (updateErr) {
    console.error("LỖI khi nâng quyền Super Admin:", updateErr.message);
    process.exit(1);
  }

  // 4. Record immutable audit log
  const { error: auditErr } = await adminClient.from("admin_audit_logs").insert({
    actor_id: profile.id,
    actor_email: profile.email,
    actor_role: "super_admin",
    action: "system.bootstrap_super_admin",
    target_type: "auth",
    target_id: profile.id,
    target_label: profile.email,
    reason: setAsRoot
      ? "Khởi tạo tài khoản Super Admin gốc đầu tiên qua CLI bootstrap"
      : "Cấp thêm quyền Super Admin qua CLI bootstrap (--allow-additional)",
    metadata: {
      isProtectedRoot: setAsRoot,
      previousRole: profile.role,
    },
    ip_address: "cli-bootstrap",
  });

  if (auditErr) {
    console.warn("Cảnh báo: Đã nâng quyền thành công nhưng không ghi được audit log:", auditErr.message);
  }

  console.log("THÀNH CÔNG! Đã nâng quyền Super Admin:");
  console.log(`  - Email:             ${profile.email}`);
  console.log(`  - Role:              super_admin`);
  console.log(`  - is_protected_root: ${setAsRoot}`);
  console.log("Bạn có thể đăng nhập và truy cập /admin ngay bây giờ (khuyến nghị bật MFA TOTP trên Supabase Auth).");
}

main().catch((err) => {
  console.error("Lỗi không mong muốn:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
