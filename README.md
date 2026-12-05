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
- **Phát âm trình duyệt (Audio Service):** Lớp trừu tượng `src/services/audio/` tách biệt provider TTS (mặc định Web Speech API), hỗ trợ Play, Pause, Replay, Nghe chậm (0.7x), Chuẩn (1.0x) và tùy chỉnh tốc độ 0.6x–1.15x.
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
3. Mở **SQL Editor** trên Supabase Dashboard và chạy lần lượt các tệp migration:
   - `supabase/migrations/202612040001_create_profiles.sql` — bảng `public.profiles` + trigger tạo hồ sơ & RLS `auth.uid() = id`.
   - `supabase/migrations/202612040002_create_curriculum.sql` — các bảng `subjects`, `courses`, `topics`, `lessons`, `lesson_documents` liên kết `user_id -> auth.users(id)` với RLS nghiêm ngặt.
   - `supabase/migrations/202612040003_create_documents_and_storage.sql` — bảng `public.documents` + bucket riêng tư `teacher-documents` (giới hạn 15 MB) + Storage Policies chỉ cho phép mỗi giáo viên truy cập thư mục `<auth.uid()>/` của chính mình.
   - `supabase/migrations/202612040004_create_ai_lesson_generator.sql` — các bảng `ai_generations`, `learning_items`, `vocabulary_items`, `sentence_patterns` liên kết `user_id`, `lesson_id`, `document_id` với RLS nghiêm ngặt.
   - `supabase/migrations/202612040005_create_learning_progress.sql` — bảng `public.sentence_progress` lưu trạng thái học từng câu (`new`, `learning`, `known`, `review_due`), số lần học, số lần trả lời đúng, thời gian học (giây), yêu thích và ghi chú cá nhân có RLS.
   - `supabase/migrations/202612040006_create_flashcards_quizzes_srs.sql` — 5 bảng `quiz_attempts`, `quiz_questions`, `quiz_answers`, `review_schedule`, `vocabulary_progress` phục vụ lưu lịch sử làm bài kiểm tra thật và lịch ôn Spaced Repetition SM-2 có RLS.
   - `supabase/migrations/202612040007_create_speaking_sessions.sql` — 2 bảng `speaking_sessions`, `speaking_messages` lưu lịch sử hội thoại luyện nói và phản hồi AI có RLS nghiêm ngặt.
   - `supabase/migrations/202612040008_create_teaching_scripts.sql` — bảng `public.teaching_scripts` lưu kịch bản giảng dạy 12 phần & Slide Mode của giáo viên có RLS.

### Cấu hình AI Lesson Generator (Server-side)

Thêm biến môi trường server-only vào `.env.local` (tuyệt đối không đặt tiền tố `NEXT_PUBLIC_`):

```env
# Nhà cung cấp AI: "gemini" (mặc định) hoặc "openai"
AI_PROVIDER=gemini
GEMINI_API_KEY=<your-gemini-api-key>
AI_MODEL=gemini-4-hydrogen
```

Khi chưa có API key, AI Lesson Generator tự động vận hành ở **Chế độ Demo minh họa** với thông báo rõ ràng (không giả vờ là AI thật).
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

### Giai đoạn 4 — Quản lý Môn học, Khóa học, Chủ đề & Bài học (Hoàn thành)

- [x] **My Subjects (`/subjects`):** Đầy đủ CRUD (Tạo / Sửa / Xóa / Mở môn học / Xem tiến độ) với card hiển thị tên, icon chọn trực quan, mô tả, cấp học, số khóa học, số bài học và ngày tạo.
- [x] **Subject Detail (`/subjects/[subjectId]`):** Hiển thị thông tin môn học, quản lý khóa học (tạo, sửa, xóa, sắp xếp thứ tự, đánh dấu khóa học đang học), cây nội dung theo chủ đề (thêm/sửa/xóa/sắp xếp, thu gọn/mở rộng), danh sách bài học hỗ trợ **drag-and-drop** + nút mũi tên, xem chi tiết bài học, tiến độ và tài liệu liên quan.
- [x] **Lesson Management:** Hỗ trợ thêm/sửa/xóa bài học thủ công đầy đủ thông tin (tên bài, mô tả, mục tiêu, nội dung, từ khóa, tài liệu liên quan, trạng thái học, thứ tự bài).
- [x] **Dữ liệu mẫu Tin học THPT (`Tin học 11 – Kết nối tri thức`):** Đầy đủ 5 chủ đề (*Hệ điều hành*, *Mạng máy tính*, *Internet*, *An toàn thông tin*, *Ứng dụng Tin học*) cùng bài học mẫu cho Tin học 10, Toán 10, Vật lí 10; dễ dàng tạo thêm môn học bất kỳ.
- [x] **Database & Service Layer:** Migration `supabase/migrations/202612040002_create_curriculum.sql` cho 5 bảng `subjects`, `courses`, `topics`, `lessons`, `lesson_documents` có RLS `auth.uid() = user_id`, API `/api/curriculum` và lớp service `curriculumService` tách biệt khỏi UI.

### Giai đoạn 5 — Document Library, Upload & Trích xuất nội dung (Hoàn thành)

- [x] **Upload đa định dạng & kiểm tra an toàn:** Hỗ trợ `PDF`, `DOCX`, `PPTX`, `TXT`, `JPG`, `PNG`, `WEBP` (tối đa 15 MB) với kiểm tra phần mở rộng, MIME và magic bytes trên server (`src/services/documents/validation.ts`).
- [x] **Giao diện Upload chuyên nghiệp:** Drag-and-drop, chọn file từ máy, metadata liên kết (Môn học → Khóa học → Chủ đề → Bài học + tùy chọn AI tự đề xuất phân loại), thanh tiến độ tải lên thực (`XHR progress`), đầy đủ 4 trạng thái (`Uploaded`, `Processing`, `Completed`, `Failed`) và nút **Retry**.
- [x] **Trích xuất nội dung thực trên server (`DocumentProcessingService`):**
  - `PDF`: trích xuất văn bản từng trang bằng `unpdf`.
  - `DOCX`: đọc heading, đoạn văn và bảng cơ bản từ `word/document.xml` bằng `jszip`.
  - `PPTX`: trích xuất từng slide theo thứ tự bằng `jszip`.
  - `TXT`: đọc chuẩn UTF-8.
  - `JPG / PNG / WEBP`: kiểm tra ảnh và đi qua lớp trừu tượng `OcrProvider` sẵn sàng nối Vision/OCR API.
- [x] **Document Library (`/documents`) & Document Viewer:** Hiển thị tên, loại file, môn học, bài học, ngày tải lên, kích thước, trạng thái xử lý; lọc theo môn học, loại file và trạng thái; nút **Xem** (xem trước PDF/ảnh + văn bản trích xuất + sao chép), **Xóa** (có xác nhận) và **Tạo bài học AI**.
- [x] **Supabase Storage & RLS:** Migration `supabase/migrations/202612040003_create_documents_and_storage.sql`, API `/api/documents` và `/api/documents/preview` (cấp signed URL 60 giây chỉ cho chủ sở hữu tệp).

### Giai đoạn 6 — AI Lesson Generator (Hoàn thành)

- [x] **Nút "✨ Tạo bài học tiếng Anh bằng AI"** tích hợp trực tiếp tại từng tài liệu (`/documents`, Document Viewer) và từng bài học (`/subjects/[subjectId]`, Lesson Detail), mở trang `/ai-generator`.
- [x] **Thiết lập linh hoạt:** Chọn Môn học, Bài học, Tài liệu nguồn, Trình độ tiếng Anh, 5 mục tiêu (*Giao tiếp / Dạy học / Học thuật / Thuật ngữ / Thuyết trình*), bật/tắt từng cấp độ và chỉnh số câu (mặc định `CORE: 20`, `EXPANSION 1: 15`, `EXPANSION 2: 10`, `EXPANSION 3: 10`, có thể tạo từng cấp độ riêng để tiết kiệm chi phí).
- [x] **Kiến trúc Prompt tách file (`src/lib/ai/prompts/`):** 9 module prompt riêng (*document-analysis*, *lesson-extraction*, *core-generation*, *expansion-1*, *expansion-2*, *expansion-3*, *translation*, *grammar-analysis*, *quality-evaluation*).
- [x] **Server-side AI Service & Provider Abstraction (`src/lib/ai/`):** Hỗ trợ `@google/genai` (Gemini Interactions API Structured Output JSON Schema) và OpenAI-compatible API, API key chỉ ở server-side, xác thực `zod`, JSON repair + retry có giới hạn (tối đa 2 lần), kiểm soát chất lượng (loại trùng lặp, chấm `confidence` & `source_relevance`) và Chế độ Demo minh họa minh bạch khi chưa có API key.
- [x] **Màn hình tiến trình 5 bước (không loading vô hạn) & Review đầy đủ:** Chỉnh sửa câu tiếng Anh/dịch, xóa câu, thêm câu thủ công, đánh dấu yêu thích, chuyển cấp độ, tạo lại câu, tạo thêm câu và **Lưu bài học** đồng bộ trực tiếp sang `/learning` & PostgreSQL (`ai_generations`, `learning_items`, `vocabulary_items`, `sentence_patterns`).

### Giai đoạn 7 — Learning Room (`/learning/[lessonId]`) (Hoàn thành)

- [x] **Phòng học chuyên biệt (`/learning/[lessonId]`):** Hiển thị đầy đủ Tên môn học, Tên bài, 4 cấp độ (`CORE` → `EXPANSION 3`), thanh tiến độ tổng, đếm trạng thái câu, đồng hồ ghi nhận thời gian học thực tế, câu hiện tại, điều hướng câu, khu vực nghe, nghĩa, phân tích câu, từ vựng và ghi chú cá nhân. Trang `/learning` đóng vai trò trung tâm chọn bài học và tự động chuyển hướng tương thích ngược cho các liên kết `/learning?lesson=...`.
- [x] **Sentence Card tối giản, không nhồi thông tin:** Mỗi câu đầy đủ câu tiếng Anh, nghĩa tiếng Việt, IPA, audio chuẩn/chậm, từ vựng (nhấn để nghe từng từ), giải thích ngữ pháp, cấu trúc mẫu câu (`sentence pattern`), ngữ cảnh sử dụng (`usage context`) và ghi chú. Mặc định **ẩn** các mục mở rộng và cho phép giáo viên bật/tắt độc lập *Nghĩa tiếng Việt*, *Phiên âm IPA*, *Từ vựng*, *Giải thích ngữ pháp* và *Ghi chú*.
- [x] **Audio Service tách biệt provider (`src/services/audio/`):** Lớp `AudioService` + `BrowserTtsProvider` hỗ trợ đầy đủ **Play**, **Pause/Resume**, **Replay**, **Nghe chậm (0.7x)**, **Chuẩn (1.0x)** và bộ chọn tốc độ (`0.6x`–`1.15x`), dễ dàng thay thế sang Cloud TTS / Gemini TTS sau này.
- [x] **5 chế độ học hoạt động thật:**
  - *Study mode*: đọc câu, nghe phát âm và bật/tắt giải thích theo nhu cầu.
  - *Listening mode*: ẩn câu tiếng Anh, nghe phát âm chuẩn/chậm, gõ câu nghe được để chấm độ khớp từng từ hoặc mở đáp án.
  - *Speaking mode*: nghe mẫu và đọc theo (hỗ trợ Web Speech Recognition nếu trình duyệt hỗ trợ kèm tự đánh giá trung thực).
  - *Vietnamese-to-English mode*: hiển thị nghĩa tiếng Việt trước, người học nói hoặc viết tiếng Anh để chấm điểm và xem đáp án mẫu.
  - *Review mode*: chỉ hiển thị câu chưa nhớ (`learning`) hoặc đến hạn ôn (`review_due`).
- [x] **Learning Controls & Desktop Keyboard Shortcuts:** Các nút bấm lớn tối ưu di động (*Tôi đã nhớ*, *Chưa nhớ*, *Ôn lại*, *Yêu thích*, *Câu trước*, *Bỏ qua*, *Câu tiếp*) và bộ phím tắt bàn phím (`Space`, `S`, `R`, `←/→`, `1`, `2`, `3`, `F`, `V`, `N`).
- [x] **Lưu trữ & khôi phục tiến độ khi reload:** Lưu chi tiết theo từng câu (`new`, `learning`, `known`, `review_due`, số lần học, số lần trả lời đúng, thời gian học tính theo giây và ghi chú cá nhân) qua `DemoStoreProvider` (`localStorage`) và sẵn sàng đồng bộ PostgreSQL qua `/api/learning/progress` + `supabase/migrations/202612040005_create_learning_progress.sql`.

### Giai đoạn 8 — Flashcards, Quizzes & Spaced Repetition (Hoàn thành)

- [x] **Hệ thống Flashcards (`/flashcards`) 5 chế độ:** *English → Vietnamese*, *Vietnamese → English*, *Vocabulary*, *Sentence*, *Listening flashcard* tạo trực tiếp từ câu tiếng Anh và từ vựng bài học. Mỗi thẻ có mặt trước/mặt sau, nút nghe chuẩn & chậm (0.7x), nút lật và 3 mức đánh giá SM-2 (*Chưa nhớ*, *Khó nhớ*, *Đã nhớ*).
- [x] **Quiz Generator (`/quizzes`) 6 dạng câu hỏi & cấu hình linh hoạt:** Chọn Môn học, Bài học, Cấp độ, Số câu hỏi và chọn nhiều trong 6 dạng (*Multiple Choice*, *Fill in the Blank*, *Sentence Ordering*, *Translation Việt → Anh*, *Listening*, *Vocabulary Matching*).
- [x] **Báo cáo kết quả thật & lịch sử bài làm:** Hiển thị Điểm số, Số câu đúng, Số câu sai, Thời gian làm bài, Danh sách câu chưa nhớ/sai, Giải thích chi tiết từng đáp án và Đề xuất ôn tập cá nhân hóa; tự động lưu lịch sử và đồng bộ câu sai vào lịch ôn SM-2.
- [x] **Thuật toán Spaced Repetition SM-2 (`src/services/srs/sm2.ts`):** Quản lý 4 trạng thái (`New`, `Learning`, `Review`, `Mastered`), tự động tăng tần suất khi chọn *Chưa nhớ* (+10 phút), ôn sớm khi chọn *Khó nhớ* (+12 giờ) và giãn khoảng cách khi chọn *Đã nhớ* (+1 → +3 → +7 ngày → Mastered).
- [x] **Daily Review trên Dashboard (`DailyReviewCard`):** Hiển thị trực tiếp số *Câu đến hạn ôn*, *Từ đến hạn ôn*, *Câu khó*, *Câu sai gần đây* cùng nút **"Ôn tập 5 phút"** mở phiên ôn tập ưu tiên có đồng hồ đếm ngược.
- [x] **Database & API:** Migration `supabase/migrations/202612040006_create_flashcards_quizzes_srs.sql` cho 5 bảng (`quiz_attempts`, `quiz_questions`, `quiz_answers`, `review_schedule`, `vocabulary_progress`) có RLS nghiêm ngặt, kèm API `/api/quizzes/attempts` và `/api/srs/review`.

### Giai đoạn 9 — AI Speaking & AI Teaching Practice (Hoàn thành)

- [x] **Speaking Dashboard 6 chế độ (`/speaking`):** *Practice Sentences*, *Everyday Conversation*, *Classroom English* (AI đóng vai học sinh hỏi đáp trực tiếp trên lớp), *Subject Conversation*, *Teaching Practice* (chọn Môn học, Bài học, Thời gian luyện, Cấp độ, Tình huống → AI giao nhiệm vụ tập giảng kèm đồng hồ) và *Free Conversation*.
- [x] **Voice Interface & Speech-to-Text (`src/services/speech/voice-recorder-service.ts`, `VoiceRecorderPanel`):** Nút microphone lớn, hiển thị trạng thái recording kèm bộ đếm thời gian, ghi âm thật bằng `MediaRecorder` để **Phát lại** giọng của chính giáo viên, Speech-to-Text chuyển lời nói thành **Transcript** theo thời gian thực, nút **Dừng**, **Trả lời lại** và xử lý rõ lỗi khi microphone bị từ chối quyền hoặc không có thiết bị.
- [x] **Hội thoại AI thích nghi trình độ & hành vi khuyến khích:** Với người mất gốc / A1, AI dùng câu ngắn, đọc chậm (`0.75x`), mỗi lần chỉ hỏi 1 câu, có nút nghe AI + giải thích tiếng Việt; lưu lịch sử hội thoại và tự động đọc phản hồi AI (bật/tắt).
- [x] **AI Feedback 5 tiêu chí + 3 cấp độ gợi ý + Đánh giá phát âm trung thực (`AiFeedbackPanel`):** Nhận xét *Grammar*, *Vocabulary*, *Naturalness*, *Clarity*, *Subject Accuracy*; viết lại câu gợi ý theo 3 mức *Simple*, *Natural*, *Professional* (có nút nghe chuẩn/chậm từng mức); ước lượng *Pronunciation*, *Fluency (từ/phút)*, *Intelligibility*, *Stress*, *Pauses* kèm thông báo trung thực khi chỉ dùng Speech-to-Text thông thường.
- [x] **API bảo mật & giới hạn sử dụng:** Xử lý server-side qua `/api/speaking/respond` (không lộ API key, có rate limit 25 lượt/10 phút, Chế độ Demo minh họa rõ ràng khi chưa có API key), `/api/speaking/sessions` và migration `supabase/migrations/202612040007_create_speaking_sessions.sql`.

### Giai đoạn 10 — AI English Teaching Script Generator (Hoàn thành)

- [x] **Trang tạo kịch bản giảng dạy (`/teaching-assistant`):** Cho phép chọn Môn học, Bài học, Giáo án/Tài liệu nguồn (kể cả PPTX), Trình độ tiếng Anh và **4 mức độ kịch bản** (*Level 1: Basic classroom English*, *Level 2: Natural teacher English*, *Level 3: Professional teaching English*, *Level 4: Full English lesson*).
- [x] **Cấu trúc kịch bản 12 phần chuẩn sư phạm:** Đầy đủ *Opening*, *Warm-up*, *Review*, *Introduction*, *Explanation*, *Instructions*, *Questions*, *Classroom interaction*, *Transition*, *Assessment*, *Summary*, *Homework*. Mỗi câu đều có câu tiếng Anh, dịch tiếng Việt, IPA, nút nghe chuẩn/chậm, ngữ cảnh giảng dạy, cách nói thay thế (`alternativeExpressions`), từ vựng và cấp độ.
- [x] **Biên tập, Nghe toàn bài & Xuất tệp thật:** Hỗ trợ chỉnh câu, xóa câu, thêm câu, di chuyển thứ tự, tạo lại từng phần (`/api/teaching-scripts/generate`), nghe từng câu & nghe liên tiếp toàn bộ script, **Xuất PDF** (định dạng in chuẩn Unicode tiếng Việt) và **Xuất DOCX thật** (tệp Word `.docx` chuẩn OOXML qua `/api/teaching-scripts/export` dùng `JSZip`).
- [x] **Slide Mode (`SlidePresentationPanel`):** Tự động tách hoặc ánh xạ kịch bản theo từng slide PowerPoint (Slide 1 → Slide 5) với giao diện trình chiếu & đọc lời giảng từng slide.
- [x] **AI Teaching Coach (`TeachingCoachPanel` & `/api/teaching-scripts/coach`):** Cho phép giáo viên thực hành đọc kịch bản hoặc giảng tự do bằng micro/văn bản và nhận phản hồi đủ 6 tiêu chí (*Nội dung*, *Ngôn ngữ*, *Phát âm* kèm lưu ý trung thực STT, *Tốc độ WPM*, *Mức độ dễ hiểu*, *Đề xuất cải thiện*).
- [x] **Lưu trữ tái sử dụng:** Lưu danh sách kịch bản qua `DemoStoreProvider` (`localStorage`), `/api/teaching-scripts` và migration `supabase/migrations/202612040008_create_teaching_scripts.sql` có RLS.

### Giai đoạn 11 — Learning Analytics & Personalized Learning (Hoàn thành)

- [x] **Progress Dashboard 9 chỉ số thực tế (`/progress`):** Tính 100% từ dữ liệu hoạt động thật (không dùng số liệu demo cố định): *Thời gian học*, *Số ngày học liên tục*, *Số câu đã học*, *Số từ vựng đã học*, *Số bài đã hoàn thành*, *Tỷ lệ ghi nhớ*, *Điểm kiểm tra*, *Khả năng giao tiếp*, *Tiến độ luyện giảng*.
- [x] **6 Biểu đồ tương tác (`AnalyticsCharts`):** *Thời gian học theo tuần*, *Số câu học theo ngày*, *Biểu đồ tròn Tỷ lệ ghi nhớ SM-2*, *Tiến độ 4 cấp độ*, *Tiến độ từng môn học*, *Biểu đồ kết quả Quiz thật*.
- [x] **AI Learning Profile & Personalized Recommendations (`LearningProfileCard`):** Phân tích *Câu thường quên*, *Từ vựng cần củng cố*, *Ngữ pháp thường mắc lỗi*, *Câu phát âm nên luyện chậm*, *Chủ đề chưa thành thạo*, *Mức độ tự tin* (tích cực, không gây áp lực) cùng 6 nhóm gợi ý cá nhân hóa.
- [x] **Adaptive Learning Engine (`src/services/analytics/learning-analytics.ts`):** Tự động kích hoạt 5 quy tắc thích nghi (*Sai nhiều → giảm độ khó*, *Nhớ tốt → tăng độ khó*, *Học lâu chưa tiến bộ → chia nhỏ bài*, *Ít luyện phát âm → đề xuất luyện nói*, *Sắp dạy bài mới → ưu tiên bài đó*).
- [x] **Daily Learning Plan (5 / 10 / 15 / 20 phút):** Kế hoạch học hằng ngày chi tiết theo quỹ thời gian (ví dụ 15 phút: *3p ôn tập + 5p học câu mới + 4p nghe nói + 3p hội thoại*), cho phép tick hoàn thành từng bước lưu theo ngày.
- [x] **In-App Notifications (`NotificationBell` trên Header & `/progress`) + API `/api/analytics`:** Thông báo *Đến giờ học*, *Câu cần ôn*, *Bài học mới*, *Mục tiêu tuần* ngay trong ứng dụng (không gửi email/push ngoài khi chưa cấu hình).
