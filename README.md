# Teacher English AI

> **Teach Your Subject. Learn English with AI.**

**Teacher English AI** là nền tảng web giúp giáo viên các môn học phổ thông (Tin học, Toán, Vật lí, Hóa học, Sinh học, Ngữ văn, Lịch sử, Địa lí, Tiếng Anh, Công nghệ, Giáo dục kinh tế và pháp luật, ...) học tiếng Anh trực tiếp từ chính giáo án và tài liệu giảng dạy của mình theo lộ trình 4 cấp độ:

1. **CORE** — Câu và từ vựng nền tảng thiết yếu, thân thiện với người mới bắt đầu / mất gốc.
2. **EXPANSION 1** — Câu mở rộng, giao tiếp lớp học và giải thích cơ bản.
3. **EXPANSION 2** — Câu chuyên môn, giải thích sâu kiến thức và ví dụ.
4. **EXPANSION 3** — Câu nâng cao, học thuật, thuyết trình và giao tiếp chuyên nghiệp.

---

## Công nghệ sử dụng

- **Framework:** Next.js 15 (App Router, `poweredByHeader: false`, HTTP security headers)
- **Ngôn ngữ:** TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS + kiến trúc shadcn/ui (Radix UI primitives + `class-variance-authority` + `lucide-react`)
- **Backend & Database:** Supabase Auth (`@supabase/ssr`), PostgreSQL với **Row Level Security (RLS)** bắt buộc (`ENABLE` + `FORCE`) trên toàn bộ **20 bảng** (`supabase/migrations/202612040001` → `0008`), và Supabase Storage riêng tư (`teacher-documents`)
- **Server-side AI Service (`src/lib/ai/`):** Lớp trừu tượng hỗ trợ `@google/genai` (Gemini Structured Output) và OpenAI-compatible API, tách riêng 9 prompt module, xác thực `zod`, JSON repair + retry tối đa 2 lần, timeout 45 giây và rate limit server-side
- **Xử lý tài liệu & Xuất tệp:** Trích xuất nội dung thực trên server (`unpdf` cho PDF, `jszip` cho DOCX & PPTX, UTF-8 cho TXT), kiểm tra MIME + magic bytes + giới hạn 15 MB, xuất kịch bản giảng dạy ra tệp Word `.docx` chuẩn OOXML thật (`JSZip`) và định dạng in PDF Unicode
- **Âm thanh & Giọng nói:** Lớp trừu tượng `AudioService` (`src/services/audio/`) cho Text-to-Speech (mặc định Web Speech API, điều chỉnh tốc độ `0.6x`–`1.15x`) và `VoiceRecorderService` (`MediaRecorder` + Web Speech-to-Text)
- **Triển khai:** Cấu hình sẵn `vercel.json` (tăng `maxDuration` 60s cho các route AI và 30s cho route xử lý tài liệu)

---

## Kiến trúc thư mục

```text
src/
├── app/
│   ├── layout.tsx                      # Root layout (Font Be Vietnam Pro, metadata tiếng Việt)
│   ├── globals.css                     # Design tokens & Tailwind base
│   ├── page.tsx                        # / — Landing page giới thiệu sản phẩm
│   ├── login | register | forgot-password | reset-password | onboarding
│   ├── auth/callback/route.ts          # Callback xác thực email & khôi phục mật khẩu Supabase
│   ├── api/                            # 18 Server-side API Routes (Auth, Curriculum, Docs, AI, SRS, Speaking, Scripts, Analytics)
│   └── (app)/                          # Route group bảo vệ bởi middleware + AppShell responsive
│       ├── dashboard/page.tsx          # /dashboard — Tổng quan giáo viên, Daily Review 5 phút & AI Assistant
│       ├── subjects/                   # /subjects & /subjects/[subjectId] — Môn học, Khóa học, Chủ đề, Bài học
│       ├── documents/page.tsx          # /documents — Kho tài liệu, Upload 7 định dạng & Viewer
│       ├── ai-generator/page.tsx       # /ai-generator — AI Lesson Generator 4 cấp độ & Review Workspace
│       ├── learning/                   # /learning & /learning/[lessonId] — Phòng học 5 chế độ + TTS Audio
│       ├── flashcards/page.tsx         # /flashcards — 5 chế độ Flashcard + SM-2 Spaced Repetition
│       ├── quizzes/page.tsx            # /quizzes — Quiz Generator 6 dạng câu hỏi & lịch sử kết quả
│       ├── speaking/page.tsx           # /speaking — AI Speaking 6 chế độ & Teaching Practice
│       ├── teaching-assistant/page.tsx # /teaching-assistant — AI Teaching Script 12 phần, Slide Mode, DOCX/PDF, Coach
│       ├── teaching/page.tsx           # /teaching — Cụm câu giao tiếp lớp học theo hoạt động tiết học
│       ├── progress/page.tsx           # /progress — Learning Analytics 9 KPI, 6 biểu đồ, Adaptive Engine & Daily Plan
│       └── settings/page.tsx           # /settings — Hồ sơ giáo viên & cài đặt giọng đọc
├── components/                         # UI primitives, AppShell, NotificationBell và component theo từng tính năng
├── config/                             # Cấu hình Sidebar & tiêu đề trang tập trung
├── data/                               # Dữ liệu khởi tạo mẫu Tin học 11 – Kết nối tri thức & môn phổ thông
├── lib/
│   ├── ai/                             # Gemini/OpenAI providers (timeout 45s), 9 prompt modules, rate limiter
│   └── supabase/                       # Supabase browser/server/middleware clients & env guard
├── services/                           # Tách lớp nghiệp vụ: documents/, audio/, srs/, speech/, analytics/, curriculum/
└── types/                              # TypeScript domain models tập trung
supabase/
└── migrations/                         # 8 SQL migrations (20 bảng có RLS + Storage bucket `teacher-documents`)
vercel.json                             # Cấu hình timeout cho Serverless Functions trên Vercel
```

---

## Cài đặt và chạy cục bộ

### Yêu cầu môi trường

- Node.js `>= 20.x` (khuyến nghị Node.js `22 LTS` cho production theo khuyến cáo mới nhất của `@supabase/supabase-js`)
- npm `>= 10.x`

### Chạy nhanh ở Chế độ Demo an toàn (không cần API key)

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000). Khi chưa cấu hình `.env.local`, ứng dụng tự động vận hành ở **Chế độ Demo an toàn** (hiển thị thông báo minh bạch, lưu tiến độ cục bộ trên trình duyệt, không giả mạo kết nối máy chủ thật).

### Các lệnh kiểm tra chất lượng

```bash
# Kiểm tra kiểu TypeScript (strict)
npm run typecheck

# Kiểm tra ESLint
npm run lint

# Build production
npm run build

# Chạy bản production sau khi build
npm run start
```

---

## Hướng dẫn Deploy Production (Vercel + Supabase)

### Bước 1: Tạo Supabase Project

1. Truy cập [Supabase Dashboard](https://supabase.com/dashboard) và tạo một Project mới (chọn Region gần Việt Nam như `Singapore (ap-southeast-1)` để tối ưu độ trễ).
2. Vào **Project Settings → API**, lưu lại:
   - `Project URL` → dùng cho `NEXT_PUBLIC_SUPABASE_URL`
   - `anon / public key` → dùng cho `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Bước 2: Chạy toàn bộ 9 Database Migrations & kiểm tra RLS

Mở **SQL Editor** trên Supabase Dashboard (hoặc dùng Supabase CLI `supabase db push`) và chạy lần lượt **đúng thứ tự** 9 tệp sau trong thư mục `supabase/migrations/`:

1. `202612040001_create_profiles.sql` — Bảng `profiles`, trigger tự tạo hồ sơ khi đăng ký, RLS `auth.uid() = id`.
2. `202612040002_create_curriculum.sql` — 5 bảng `subjects`, `courses`, `topics`, `lessons`, `lesson_documents` có RLS `auth.uid() = user_id`.
3. `202612040003_create_documents_and_storage.sql` — Bảng `documents`, private bucket `teacher-documents` (15 MB) và Storage RLS theo thư mục `<auth.uid()>/`.
4. `202612040004_create_ai_lesson_generator.sql` — 4 bảng `ai_generations`, `learning_items`, `vocabulary_items`, `sentence_patterns` có RLS.
5. `202612040005_create_learning_progress.sql` — Bảng `sentence_progress` lưu tiến độ chi tiết từng câu, thời gian học & ghi chú có RLS.
6. `202612040006_create_flashcards_quizzes_srs.sql` — 5 bảng `quiz_attempts`, `quiz_questions`, `quiz_answers`, `review_schedule`, `vocabulary_progress` cho Quiz thật và SM-2 Spaced Repetition.
7. `202612040007_create_speaking_sessions.sql` — 2 bảng `speaking_sessions`, `speaking_messages` có RLS.
8. `202612040008_create_teaching_scripts.sql` — Bảng `teaching_scripts` lưu kịch bản giảng dạy 12 phần & Slide Mode có RLS.
9. `202612050009_add_super_admin.sql` — Mở rộng tương thích ngược cho `profiles` (`role`, `account_status`, `is_protected_root`, ...), gắn trigger chặn tự nâng quyền & bảo vệ Super Admin cuối cùng, tạo 3 bảng quản trị (`admin_audit_logs` bất biến, `system_settings`, `ai_usage_logs`) khóa truy cập từ `anon`/`authenticated`.

> **Xác minh sau khi chạy:** Vào **Table Editor / Database → Tables** đảm bảo đủ **23 bảng** (20 bảng giáo viên + 3 bảng quản trị) đều hiển thị biểu tượng **RLS Enabled**.

### Bước 3: Kiểm tra Supabase Storage

1. Vào **Storage → Buckets**, xác nhận bucket `teacher-documents` đã được tạo ở trạng thái **Private (không Public)** với giới hạn dung lượng `15 MB`.
2. Vào **Storage → Policies**, xác nhận các policy `SELECT / INSERT / UPDATE / DELETE` chỉ cho phép người dùng đã đăng nhập thao tác trong đường dẫn `(storage.foldername(name))[1] = auth.uid()::text`.

### Bước 4: Cấu hình AI API (Server-side Only)

- **Lựa chọn A — Google Gemini (Mặc định):** Tạo API key tại [Google AI Studio](https://aistudio.google.com/apikey), thiết lập `AI_PROVIDER=gemini`, `GEMINI_API_KEY=<key>`, `AI_MODEL=gemini-4-hydrogen` (hoặc model Gemini phù hợp).
- **Lựa chọn B — OpenAI-compatible API:** Thiết lập `AI_PROVIDER=openai`, `AI_API_KEY=<key>`, `AI_MODEL=gpt-4o-mini` (và tùy chọn `AI_BASE_URL`).
- **Bảo mật:** Tuyệt đối **không** thêm tiền tố `NEXT_PUBLIC_` vào bất kỳ khóa API AI nào. Hệ thống tự động áp dụng timeout **45 giây** cho mỗi cuộc gọi AI và rate limit server-side (15 yêu cầu/10 phút cho AI Lesson Generator, 25 lượt/10 phút cho AI Speaking).

### Bước 5: Cấu hình Environment Variables

Sao chép `.env.example` thành `.env.local` (khi chạy cục bộ) hoặc nhập trực tiếp vào **Vercel Project → Settings → Environment Variables**:

```env
# Supabase (Bắt buộc cho Auth, PostgreSQL & Storage thật)
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# Server-only Super Admin (CHỈ dùng phía server, KHÔNG dùng tiền tố NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

# Server-only AI (KHÔNG dùng tiền tố NEXT_PUBLIC_)
AI_PROVIDER=gemini
GEMINI_API_KEY=<your-gemini-api-key>
AI_MODEL=gemini-4-hydrogen

# (Tùy chọn nếu dùng OpenAI)
# AI_PROVIDER=openai
# AI_API_KEY=<your-openai-api-key>
# AI_BASE_URL=https://api.openai.com/v1
```

### Bước 6: Deploy lên Vercel

1. Đẩy mã nguồn lên GitHub / GitLab / Bitbucket (kiểm tra chắc chắn `.env.local` đã nằm trong `.gitignore` và không có secret trong lịch sử Git).
2. Đăng nhập [Vercel](https://vercel.com/), chọn **Add New → Project** và import repository.
3. Giữ nguyên cấu hình Framework Preset **Next.js** (Vercel tự động nhận `vercel.json` để cấu hình `maxDuration: 60` cho `/api/ai/*`, `/api/speaking/*`, `/api/teaching-scripts/*` và `maxDuration: 30` cho `/api/documents/*`).
   > *Lưu ý gói Vercel Hobby:* Gói miễn phí của Vercel giới hạn tối đa Serverless Function timeout ở mức nền tảng cho phép (hiện hỗ trợ tới 60s trên Hobby với Fluid Compute / hoặc 10s–60s tùy cấu hình vùng); nên ưu tiên tạo bài học theo từng cấp độ để tránh timeout và tiết kiệm chi phí.
4. Nhấn **Deploy** và đợi quá trình build hoàn tất.

### Bước 7: Cấu hình Domain & Supabase Auth Redirect URLs

1. Gắn tên miền tùy chỉnh tại **Vercel → Project Settings → Domains** (tự động cấp HTTPS/SSL).
2. Cập nhật `NEXT_PUBLIC_SITE_URL=https://your-domain.com` trên Vercel và Redeploy.
3. Trên **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL:** `https://your-domain.com`
   - **Redirect URLs:** thêm đầy đủ:
     - `https://your-domain.com/auth/callback`
     - `https://your-domain.com/reset-password`
4. Vào **Authentication → Providers → Email** để cấu hình bật/tắt xác nhận email và SMTP gửi mail khôi phục mật khẩu (khuyên dùng SMTP riêng như Resend/Postmark thay vì SMTP mặc định giới hạn thấp của Supabase khi chạy thật).

### Bước 8: Kiểm tra Production sau Deploy

- [ ] Mở `https://your-domain.com` → xác nhận giao diện HTTPS, không lỗi console, kiểm tra response header có `X-Frame-Options: DENY` và `X-Content-Type-Options: nosniff`.
- [ ] Thử gọi `/api/auth/demo-session` → xác nhận trả về **HTTP 403** (Demo session bị vô hiệu hóa hoàn toàn khi đã bật Supabase).
- [ ] Đăng ký tài khoản thật → nhận email xác thực → hoàn tất Onboarding 6 bước → kiểm tra bản ghi mới xuất hiện trong `public.profiles`.
- [ ] Tạo 1 môn học, upload 1 file PDF/DOCX → xác nhận file vào đúng thư mục `<user_id>/` trong bucket `teacher-documents` và văn bản được trích xuất.
- [ ] Tạo bài học tiếng Anh bằng AI thật → kiểm tra bản ghi lưu trong `ai_generations` & `learning_items` → mở Learning Room, Flashcards, Quiz, Speaking, Teaching Script (xuất `.docx`) và Progress.
- [ ] Đăng nhập bằng tài khoản thứ 2 → xác nhận hoàn toàn không xem hoặc sửa được dữ liệu/tài liệu của tài khoản thứ 1 (RLS hoạt động đúng).
- [ ] Đăng nhập bằng tài khoản giáo viên thường (`role = 'teacher'`) và thử mở `/admin` hoặc gọi `/api/admin/overview` → xác nhận bị chặn (chuyển hướng `/dashboard` và API trả **HTTP 403**).
- [ ] Đăng nhập bằng tài khoản Super Admin gốc → mở `/admin`, `/admin/users`, `/admin/content`, `/admin/ai`, `/admin/settings`, `/admin/audit-logs` → thử tạm khóa 1 tài khoản test → xác nhận tài khoản test bị chuyển sang `/account-suspended`, sau đó mở khóa lại và xác nhận nhật ký xuất hiện trong `admin_audit_logs`.

---

## Phân hệ Super Admin & Tạo Tài khoản Super Admin đầu tiên

Phân hệ Super Admin được tách biệt hoàn toàn tại `src/app/(admin)/admin/**` với `AdminShell` độc lập và hệ thống API `/api/admin/**` (không làm thay đổi RLS 20 bảng giáo viên hay giao diện học tập của giáo viên).

### Tạo Super Admin đầu tiên (không hardcode mật khẩu)

1. Đăng ký tài khoản chủ hệ thống bình thường qua `/register` và xác thực email (hoặc tạo user trong **Supabase Auth → Users**).
2. Chọn **1 trong 2 cách** sau để nâng quyền tài khoản thành Super Admin gốc (`is_protected_root = true`):

**Cách 1 — Chạy 1 câu lệnh SQL trong Supabase SQL Editor (Khuyên dùng cho Production):**

```sql
UPDATE public.profiles
SET role = 'super_admin',
    account_status = 'active',
    is_protected_root = true,
    onboarding_completed = true
WHERE email = 'email-chu-du-an@domain.com';
```

**Cách 2 — Chạy script CLI server-only (`scripts/bootstrap-super-admin.mjs`):**

```bash
# Kiểm tra thử không ghi DB (--dry-run)
node scripts/bootstrap-super-admin.mjs --email=email-chu-du-an@domain.com --dry-run

# Thực thi nâng quyền Super Admin gốc đầu tiên
node scripts/bootstrap-super-admin.mjs --email=email-chu-du-an@domain.com
```

> **Bảo vệ tài khoản Super Admin:**
> - Tài khoản có `is_protected_root = true` không thể bị khóa, hạ quyền hoặc xóa từ API/UI (bảo vệ ở cả tầng API và trigger PostgreSQL `trg_prevent_last_super_admin_loss`).
> - Hệ thống chặn tự khóa/tự đổi vai trò chính mình và luôn giữ tối thiểu 1 `super_admin` hoạt động.
> - Khuyến nghị bật **MFA (TOTP Authenticator)** cho tài khoản Super Admin trên Supabase Auth và không chia sẻ `SUPABASE_SERVICE_ROLE_KEY`.

---

## Trạng thái hoàn thành các giai đoạn (1 – 12)

- [x] **Giai đoạn 1:** Khởi tạo kiến trúc Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, AppShell responsive & Landing Page.
- [x] **Giai đoạn 2:** Hoàn thiện Dashboard tương tác, Daily Learning, Learning Statistics, My Subjects, Recent Documents & `DemoStoreProvider`.
- [x] **Giai đoạn 3:** Supabase Auth (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`), Onboarding 6 bước, Hồ sơ giáo viên & RLS `profiles`.
- [x] **Giai đoạn 4:** Quản lý Môn học, Khóa học, Chủ đề, Bài học (CRUD, kéo thả thứ tự, dữ liệu mẫu *Tin học 11 – Kết nối tri thức* & các môn phổ thông).
- [x] **Giai đoạn 5:** Document Library, Upload 7 định dạng (15 MB, kiểm tra MIME + magic bytes), trích xuất thực PDF (`unpdf`), DOCX/PPTX (`jszip`), TXT, Viewer & Supabase Storage RLS.
- [x] **Giai đoạn 6:** AI Lesson Generator 4 cấp độ (`/ai-generator`), 9 prompt module tách riêng, Gemini/OpenAI server-side providers, JSON repair + retry, Review Workspace.
- [x] **Giai đoạn 7:** Learning Room (`/learning/[lessonId]`), Sentence Card tối giản bật/tắt chi tiết, `AudioService` TTS tốc độ chuẩn/chậm, 5 chế độ học, phím tắt & lưu tiến độ từng câu.
- [x] **Giai đoạn 8:** Flashcards 5 chế độ (`/flashcards`), Quiz Generator 6 dạng (`/quizzes`), thuật toán Spaced Repetition SM-2 & Daily Review 5 phút.
- [x] **Giai đoạn 9:** AI Speaking 6 chế độ & Teaching Practice (`/speaking`), ghi âm thật (`MediaRecorder`) + Speech-to-Text, AI Feedback 5 tiêu chí + 3 mức viết lại + lưu ý trung thực phát âm.
- [x] **Giai đoạn 10:** AI Teaching Script Generator (`/teaching-assistant`) 12 phần sư phạm, 4 cấp độ, Slide Mode, xuất `.docx` OOXML thật, xuất PDF in & AI Teaching Coach 6 tiêu chí.
- [x] **Giai đoạn 11:** Learning Analytics thực tế (`/progress`) với 9 KPI, 6 biểu đồ, AI Learning Profile, 5 quy tắc Adaptive Learning, Daily Learning Plan (5/10/15/20 phút) & In-App Notifications.
- [x] **Giai đoạn 12:** Final QA, rà soát bảo mật (HTTP security headers, chặn path traversal `..` trong tên file, rate limit cho `/api/ai/generate`, timeout 45s cho Gemini/OpenAI, giới hạn truy vấn `.limit(50)`, chống tràn ngang mobile `overflow-x-hidden`), cấu hình `vercel.json`, kiểm thử toàn diện & tài liệu triển khai.

---

## Những hạn chế hiện tại & Hạng mục cần tích hợp thêm cho quy mô lớn

Nhằm đảm bảo tính minh bạch kỹ thuật, các giới hạn sau cần được lưu ý trước khi triển khai đại trà:

1. **Chế độ Demo khi chưa có credentials:** Không có `.env.local` trong kho mã nguồn; các tính năng cần Cloud (Supabase Auth/DB/Storage, Gemini/OpenAI API) cần người vận hành cung cấp khóa thật khi deploy.
2. **OCR cho ảnh (`JPG`, `PNG`, `WEBP`):** Đã có kiểm tra định dạng/magic bytes và interface `OcrProvider`, nhưng cần nối thêm Vision/OCR API (như Google Cloud Vision hoặc Gemini Multimodal) để đọc chữ từ ảnh chụp sách giáo khoa.
3. **Đánh giá phát âm chuyên sâu & giọng đọc Neural:** Web Speech API (TTS/STT) phụ thuộc vào trình duyệt/hệ điều hành và chỉ đánh giá mức độ khớp từ; muốn chấm điểm âm vị (phoneme-level) cần tích hợp Azure Pronunciation Assessment hoặc API giọng nói chuyên dụng.
4. **Rate limiting phân tán:** Bộ đếm rate limit hiện tại chạy trong bộ nhớ tiến trình Node.js (phù hợp giai đoạn thử nghiệm); khi chạy nhiều instance serverless trên Vercel ở quy mô lớn cần chuyển sang Redis (như Upstash Redis).
5. **Email / Push Notification ngoài ứng dụng:** Hiện hỗ trợ đầy đủ thông báo trong ứng dụng (`NotificationBell`); gửi email nhắc học hằng ngày hoặc Web Push cần bổ sung nhà cung cấp ngoài (Resend / OneSignal) + Vercel Cron.
