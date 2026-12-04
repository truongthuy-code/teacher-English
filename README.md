# Teacher English AI

> **Teach Your Subject. Learn English with AI.**

**Teacher English AI** là nền tảng web giúp giáo viên các môn học phổ thông (Tin học, Toán, Vật lí, Hóa học, Sinh học, Ngữ văn, Lịch sử, Địa lí, Tiếng Anh, Công nghệ, Giáo dục kinh tế và pháp luật, ...) học tiếng Anh trực tiếp từ chính giáo án và tài liệu giảng dạy của mình theo lộ trình 4 cấp độ:

1. **CORE** — Câu và từ vựng nền tảng thiết yếu, thân thiện với người mới bắt đầu / mất gốc.
2. **EXPANSION 1** — Câu mở rộng, giao tiếp lớp học và giải thích cơ bản.
3. **EXPANSION 2** — Câu chuyên môn, giải thích sâu kiến thức và ví dụ.
4. **EXPANSION 3** — Câu nâng cao, học thuật, thuyết trình và giao tiếp chuyên nghiệp.

---

## Công nghệ sử dụng

- **Framework:** Next.js 15 (App Router)
- **Ngôn ngữ:** TypeScript (`strict: true`)
- **Styling:** Tailwind CSS + CSS design tokens (tông xanh dương – trắng – nền sáng)
- **UI Components:** Kiến trúc shadcn/ui (Radix UI primitives + `class-variance-authority` + `lucide-react`)
- **Phát âm trình duyệt:** Web Speech API (`src/lib/speech.ts`) hỗ trợ nghe tốc độ chuẩn và tốc độ chậm
- **Sẵn sàng tích hợp (Giai đoạn tiếp theo):** Supabase (Auth, PostgreSQL, Storage), server-side AI API routes, triển khai Vercel

---

## Kiến trúc thư mục

```text
src/
├── app/
│   ├── layout.tsx               # Root layout (Font Be Vietnam Pro, metadata tiếng Việt)
│   ├── globals.css              # Design tokens & Tailwind base
│   ├── page.tsx                 # / — Landing page giới thiệu sản phẩm
│   ├── not-found.tsx            # Trang 404
│   ├── error.tsx                # Global error boundary
│   └── (app)/                   # Route group dùng chung AppShell responsive
│       ├── layout.tsx           # Sidebar thu gọn + Header + Mobile Bottom Nav
│       ├── dashboard/page.tsx   # /dashboard — Tổng quan giáo viên & AI Assistant
│       ├── subjects/page.tsx    # /subjects — Danh sách 12 môn học & chọn môn giảng dạy
│       ├── documents/page.tsx   # /documents — Kho giáo án & tải tệp (demo)
│       ├── learning/page.tsx    # /learning — Khu vực học 4 cấp độ (mobile-first)
│       ├── speaking/page.tsx    # /speaking — Luyện nói tình huống giảng dạy
│       ├── teaching/page.tsx    # /teaching — English for Teaching theo hoạt động tiết học
│       ├── quizzes/page.tsx     # /quizzes — Kiểm tra nhanh câu chuyên môn
│       ├── progress/page.tsx    # /progress — Thống kê tiến độ tuần, cấp độ & môn học
│       └── settings/page.tsx    # /settings — Hồ sơ & tùy chọn học tập
├── components/
│   ├── ui/                      # Button, Card, Badge, Input, Progress, Tabs, Switch, State banners
│   ├── layout/                  # BrandLogo, AppShell, Sidebar, Header, MobileNav, PageHeader
│   ├── landing/                 # Các section modular của Landing page
│   ├── dashboard/               # Các widget modular của Dashboard & AI Assistant demo
│   └── [feature]/               # Component tương tác tách riêng theo từng trang
├── config/
│   └── navigation.ts            # Cấu hình Sidebar & tiêu đề trang tập trung
├── data/                        # Dữ liệu demo có cấu trúc (teacher, subjects, documents, lessons, speaking, teaching, quizzes)
├── lib/                         # utils.ts, speech.ts
├── services/                    # Lớp abstraction sẵn sàng nối backend (ai/, documents/, learning/)
└── types/                       # TypeScript domain models tập trung
```

---

## Cài đặt và chạy dự án

### Yêu cầu môi trường

- Node.js `>= 20.x`
- npm `>= 10.x`

### Các bước chạy cục bộ

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

### Các lệnh kiểm tra chất lượng

```bash
# Kiểm tra kiểu TypeScript
npm run typecheck

# Kiểm tra ESLint
npm run lint

# Build production
npm run build

# Chạy bản production sau khi build
npm run start
```

---

## Cấu hình Supabase (Authentication & Teacher Profile)

Ứng dụng hỗ trợ 2 chế độ tự động, minh bạch:

1. **Chế độ Supabase Auth (Khuyên dùng cho môi trường thật):** Khi có đầy đủ `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong `.env.local`, hệ thống bật xác thực email/mật khẩu thật, xác thực email, quên/khôi phục mật khẩu, phân quyền qua middleware và lưu hồ sơ vào bảng `public.profiles` có Row Level Security (RLS).
2. **Chế độ Demo an toàn:** Khi chưa cấu hình biến môi trường Supabase, ứng dụng hiển thị rõ trạng thái Demo (không giả vờ đã xác thực thật), bảo vệ các route cần đăng nhập bằng cookie demo riêng (`/api/auth/demo-session`, tự động tắt HTTP 403 khi có Supabase) và cho phép trải nghiệm đầy đủ quy trình Đăng ký → Onboarding 6 bước → Dashboard → Hồ sơ.

### Các bước cấu hình Supabase

1. Tạo dự án mới trên [Supabase](https://supabase.com/).
2. Sao chép tệp mẫu biến môi trường:
   ```bash
   cp .env.example .env.local
   ```
   Điền các giá trị từ **Project Settings → API**:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
3. Mở **SQL Editor** trên Supabase Dashboard và chạy tệp migration:
   - `supabase/migrations/202612040001_create_profiles.sql`
   Migration này tạo bảng `public.profiles` liên kết `id -> auth.users(id) on delete cascade`, trigger tự tạo hồ sơ khi user đăng ký (`handle_new_user`), trigger tự cập nhật `updated_at`, và bật **Row Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`)** với policy `auth.uid() = id` cho `SELECT`, `INSERT`, `UPDATE`.
4. Vào **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (hoặc domain Vercel của bạn)
   - **Redirect URLs:** thêm `http://localhost:3000/auth/callback`
5. *(Tùy chọn)* Vào **Authentication → Providers → Email**: bật hoặc tắt **Confirm email** tùy theo yêu cầu xác thực email khi đăng ký.

---

## Trạng thái các giai đoạn

### Giai đoạn 1 — Khởi tạo & Giao diện nền tảng (Hoàn thành)

- [x] Khởi tạo dự án Next.js App Router, TypeScript, Tailwind CSS và hệ thống UI component dùng chung.
- [x] Thiết kế AppShell responsive: Sidebar thu gọn trên desktop, Header, thông tin giáo viên, Drawer + Bottom Navigation tối ưu thao tác một tay trên mobile.
- [x] Hoàn thiện Landing Page (`/`) với logo, slogan *"Teach Your Subject. Learn English with AI."*, quy trình 4 bước, xem thử tương tác 4 cấp độ, danh sách môn học, nút Bắt đầu học & hộp thoại Đăng nhập demo.
- [x] Hoàn thiện Dashboard (`/dashboard`) với lời chào giáo viên, bài học hôm nay, nút tiếp tục học, thống kê câu/chuỗi ngày/thời gian, tiến độ môn học, tài liệu gần đây, gợi ý AI và khu vực AI Assistant tương tác mẫu.
- [x] Hoàn thiện đầy đủ các trang tương tác: `/subjects`, `/documents`, `/learning`, `/speaking`, `/teaching`, `/quizzes`, `/progress`, `/settings`.
- [x] Tách lớp dữ liệu demo (`src/data`) và hợp đồng service (`src/services`) sẵn sàng tích hợp Supabase & AI server-side ở các giai đoạn tiếp theo.

### Giai đoạn 2 — Hoàn thiện Dashboard, Điều hướng & Trạng thái tương tác (Hoàn thành)

- [x] **Welcome section:** Hiển thị tên giáo viên, ngày hiện tại theo định dạng tiếng Việt, lời chào theo buổi, mục tiêu học hôm nay, nút **Bắt đầu học hôm nay** và nhóm nút thao tác nhanh (`Tải lên`, `Luyện nói`, `Tiến độ`).
- [x] **Daily learning:** Card bài học hôm nay riêng biệt với môn học (kèm icon), tên bài, số câu cần học, cấp độ, tiến độ, câu đang dừng trước đó, thời gian dự kiến và nút **Continue Learning** mở đúng bài học & tiếp tục ngay vị trí trước đó.
- [x] **Learning statistics:** Đầy đủ 5 chỉ số thực tế (`Tổng số câu đã học`, `Số từ đã học`, `Số ngày học liên tục`, `Tổng thời gian học`, `Số bài đã hoàn thành`) tự động cập nhật theo tiến độ đánh dấu đã thuộc.
- [x] **My subjects:** Card môn học có icon riêng theo bộ môn, tên môn, số bài học, tiến độ, nút **Mở môn học** và hộp thoại **Thêm môn học** (chọn môn phổ thông hoặc tạo môn mới).
- [x] **Recent documents:** Hiển thị 5 tài liệu gần đây, hỗ trợ tải lên nhanh từ Dashboard hoặc Kho tài liệu và xóa tài liệu demo.
- [x] **AI suggestions:** Đầy đủ 4 nhóm đề xuất mẫu (*Học tiếp bài dang dở*, *Ôn lại câu chưa nhớ*, *Học bài sắp giảng*, *Gợi ý học 15 phút*) kèm liên kết trực tiếp tới bài học/bộ lọc tương ứng.
- [x] **Empty states chuẩn hóa có CTA** cho cả trạng thái chưa có môn học và chưa có tài liệu.
- [x] **Đồng bộ trạng thái demo toàn cục (`DemoStoreProvider` + `localStorage`)** và lưu trạng thái thu gọn Sidebar mà không gây lỗi hydration.

### Giai đoạn 3 — Authentication, Onboarding & Teacher Profile (Hoàn thành)

- [x] Tích hợp **Supabase Auth (`@supabase/supabase-js` + `@supabase/ssr`)**: đăng ký email, đăng nhập, đăng xuất, quên mật khẩu, khôi phục mật khẩu (`/reset-password`), callback xác thực email (`/auth/callback`) và bảo vệ route qua [src/middleware.ts](src/middleware.ts).
- [x] Xây dựng đầy đủ các trang xác thực: `/login`, `/register`, `/forgot-password`, `/reset-password` và **Chế độ Demo an toàn** minh bạch khi chưa có credentials Supabase.
- [x] Hoàn thiện quy trình **Onboarding giáo viên 6 bước (`/onboarding`)**: Thông tin giáo viên → Môn học (chọn nhiều) → Trình độ tiếng Anh (7 mức từ Beginner – Mất gốc đến C1 & chưa biết) → Mục tiêu (7 mục tiêu chọn nhiều) → Thời gian học (5/10/15/20/30 phút) → Hoàn tất & gợi ý bắt đầu.
- [x] Nâng cấp trang **Hồ sơ giáo viên & Cài đặt (`/settings`)** cho phép chỉnh sửa tên, môn học, cấp học, trường học, quốc gia, trình độ, mục tiêu, thời gian học, ngôn ngữ giao diện và giọng đọc mong muốn (có nghe thử).
- [x] Thiết kế Database migration & **Row Level Security (RLS)** tại `supabase/migrations/202612040001_create_profiles.sql` và API `/api/profile` đảm bảo mỗi người dùng chỉ truy cập được hồ sơ của chính mình.
