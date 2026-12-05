-- Teacher English AI — Super Admin Subsystem (Step 1 Migration)
-- Backward-compatible governance columns on `public.profiles`, database-level
-- privilege-escalation & last-super-admin protection triggers, and 3 isolated
-- server-only admin tables (`admin_audit_logs`, `system_settings`, `ai_usage_logs`).
--
-- IMPORTANT:
-- - Does NOT modify any of the 20 existing teacher RLS policies or Storage policies.
-- - Does NOT alter `public.handle_new_user()` or existing teacher data.
-- - Fully idempotent (safe to re-run).

-- =============================================================================
-- 1. Extend `public.profiles` with backward-compatible RBAC & governance columns
-- =============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'teacher'
    CHECK (role IN ('teacher', 'admin', 'super_admin'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'disabled'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_protected_root BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS suspended_reason TEXT NOT NULL DEFAULT '';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS suspended_by UUID REFERENCES auth.users (id) ON DELETE SET NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS admin_notes TEXT NOT NULL DEFAULT '';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_profiles_role_status
  ON public.profiles (role, account_status);

CREATE INDEX IF NOT EXISTS idx_profiles_created_at
  ON public.profiles (created_at DESC);

COMMENT ON COLUMN public.profiles.role IS 'RBAC role: teacher (default), admin (reserved for future expansion), super_admin.';
COMMENT ON COLUMN public.profiles.account_status IS 'Account lifecycle status: active, suspended (reversible), disabled.';
COMMENT ON COLUMN public.profiles.is_protected_root IS 'When true, account cannot be demoted, suspended, or deleted via application APIs.';

-- =============================================================================
-- 2. Trigger: Block client self-escalation on `public.profiles`
--    Regular authenticated/anon users can NEVER set or change governance fields
--    even via direct Supabase PostgREST calls.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.protect_profile_admin_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_is_privileged BOOLEAN;
BEGIN
  v_is_privileged := (
    current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR COALESCE(current_setting('request.jwt.claim.role', true), '') = 'service_role'
  );

  IF NOT v_is_privileged THEN
    IF TG_OP = 'INSERT' THEN
      -- Always enforce safe defaults on self-registration / self-insert
      NEW.role := 'teacher';
      NEW.account_status := 'active';
      NEW.is_protected_root := FALSE;
      NEW.suspended_at := NULL;
      NEW.suspended_reason := '';
      NEW.suspended_by := NULL;
      NEW.admin_notes := '';
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.role IS DISTINCT FROM OLD.role
         OR NEW.account_status IS DISTINCT FROM OLD.account_status
         OR NEW.is_protected_root IS DISTINCT FROM OLD.is_protected_root
         OR NEW.suspended_at IS DISTINCT FROM OLD.suspended_at
         OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason
         OR NEW.suspended_by IS DISTINCT FROM OLD.suspended_by
         OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes
      THEN
        RAISE EXCEPTION 'Permission denied: cannot modify protected account governance fields.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_admin_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_admin_fields
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_admin_fields();

-- =============================================================================
-- 3. Trigger: Protect root Super Admin & prevent losing the last active super_admin
--    Also protects against cascading deletes from `auth.users`.
-- =============================================================================
CREATE OR REPLACE FUNCTION public.prevent_last_super_admin_loss()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_is_db_superuser BOOLEAN;
  v_other_active_super_admins INTEGER;
BEGIN
  v_is_db_superuser := current_user IN ('postgres', 'supabase_admin');

  -- Rule A: Protected root account cannot be demoted, suspended, unprotected, or deleted via API
  IF OLD.is_protected_root = TRUE AND NOT v_is_db_superuser THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Protected root super_admin account cannot be deleted via application API.'
        USING ERRCODE = '42501';
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.role <> 'super_admin'
         OR NEW.account_status <> 'active'
         OR NEW.is_protected_root = FALSE
      THEN
        RAISE EXCEPTION 'Protected root super_admin account cannot be demoted, suspended, or unprotected via application API.'
          USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  -- Rule B: Always keep at least one active super_admin in the system
  IF OLD.role = 'super_admin' AND OLD.account_status = 'active' THEN
    IF TG_OP = 'DELETE'
       OR (TG_OP = 'UPDATE' AND (NEW.role <> 'super_admin' OR NEW.account_status <> 'active'))
    THEN
      SELECT COUNT(*)
      INTO v_other_active_super_admins
      FROM public.profiles
      WHERE role = 'super_admin'
        AND account_status = 'active'
        AND id <> OLD.id;

      IF v_other_active_super_admins = 0 THEN
        RAISE EXCEPTION 'Cannot demote, suspend, or delete the last active super_admin account.'
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_last_super_admin_loss ON public.profiles;
CREATE TRIGGER trg_prevent_last_super_admin_loss
  BEFORE UPDATE OR DELETE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_last_super_admin_loss();

-- =============================================================================
-- 4. Table: `public.admin_audit_logs` (Append-only immutable audit trail)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  actor_role TEXT NOT NULL DEFAULT 'super_admin',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL
    CHECK (target_type IN ('user', 'document', 'ai', 'system', 'auth')),
  target_id TEXT,
  target_label TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor
  ON public.admin_audit_logs (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_target
  ON public.admin_audit_logs (target_type, target_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action
  ON public.admin_audit_logs (action, created_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF current_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Audit logs are append-only and cannot be modified or deleted.'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_audit_log_mutation ON public.admin_audit_logs;
CREATE TRIGGER trg_prevent_audit_log_mutation
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();

-- =============================================================================
-- 5. Table: `public.system_settings` (Centralized runtime governance settings)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT NOT NULL DEFAULT '',
  updated_by UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE OR REPLACE FUNCTION public.update_system_settings_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_system_settings_updated_at ON public.system_settings;
CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_system_settings_updated_at();

INSERT INTO public.system_settings (key, value, description)
VALUES
  ('registration_enabled', 'true'::jsonb, 'Cho phép giáo viên tự đăng ký tài khoản mới tại /register'),
  ('maintenance_mode', 'false'::jsonb, 'Bật chế độ bảo trì hệ thống (Super Admin vẫn truy cập được /admin)'),
  ('max_upload_mb', '15'::jsonb, 'Dung lượng tối đa cho mỗi tệp tài liệu tải lên (MB)'),
  ('ai_generate_rate_limit_10m', '15'::jsonb, 'Giới hạn lượt gọi AI Lesson Generator mỗi 10 phút / người dùng'),
  ('ai_speaking_rate_limit_10m', '25'::jsonb, 'Giới hạn lượt gọi AI Speaking mỗi 10 phút / người dùng'),
  ('announcement_banner', 'null'::jsonb, 'Thông báo toàn hệ thống hiển thị cho người dùng (null để ẩn)')
ON CONFLICT (key) DO NOTHING;

-- =============================================================================
-- 6. Table: `public.ai_usage_logs` (Centralized AI telemetry & error monitoring)
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  feature TEXT NOT NULL
    CHECK (feature IN ('lesson_generator', 'speaking', 'teaching_script', 'teaching_coach')),
  provider TEXT NOT NULL DEFAULT 'demo',
  model TEXT NOT NULL DEFAULT '',
  runtime_mode TEXT NOT NULL DEFAULT 'demo'
    CHECK (runtime_mode IN ('ai', 'demo')),
  status TEXT NOT NULL DEFAULT 'success'
    CHECK (status IN ('success', 'failed', 'rate_limited')),
  latency_ms INTEGER NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  input_chars INTEGER NOT NULL DEFAULT 0 CHECK (input_chars >= 0),
  output_items_count INTEGER NOT NULL DEFAULT 0 CHECK (output_items_count >= 0),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created_at
  ON public.ai_usage_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_user_created
  ON public.ai_usage_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_feature_status
  ON public.ai_usage_logs (feature, status, created_at DESC);

-- =============================================================================
-- 7. Strict Isolation on Admin Tables (Server-only via `service_role`)
--    Zero policies for `anon` / `authenticated` + explicit REVOKE privileges.
-- =============================================================================
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs FORCE ROW LEVEL SECURITY;

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_audit_logs FROM anon, authenticated;
REVOKE ALL ON TABLE public.system_settings FROM anon, authenticated;
REVOKE ALL ON TABLE public.ai_usage_logs FROM anon, authenticated;
