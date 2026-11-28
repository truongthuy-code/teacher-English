import { ArrowRight, BookOpen, Mic, Sparkles, Upload } from "lucide-react";

const WORKFLOW_STEPS = [
  {
    step: "01",
    englishTitle: "Upload lesson",
    vietnameseTitle: "Tải lên giáo án",
    description:
      "Tải file PDF, Word, PowerPoint hoặc nội dung bài giảng mà bạn đang sử dụng hằng ngày.",
    icon: Upload,
  },
  {
    step: "02",
    englishTitle: "AI analyzes",
    vietnameseTitle: "AI phân tích nội dung",
    description:
      "Hệ thống nhận diện khái niệm chuyên môn, thuật ngữ môn học và ngữ cảnh giảng dạy trên lớp.",
    icon: Sparkles,
  },
  {
    step: "03",
    englishTitle: "Learn English",
    vietnameseTitle: "Học theo 4 cấp độ",
    description:
      "Học từ câu ngắn CORE dễ nhớ, mở rộng dần sang EXPANSION 1, 2 và 3 theo nhịp độ cá nhân.",
    icon: BookOpen,
  },
  {
    step: "04",
    englishTitle: "Practice speaking",
    vietnameseTitle: "Luyện nói cùng AI",
    description:
      "Nghe phát âm rõ ràng, thực hành nói từng câu và tự tin áp dụng ngay vào tiết dạy thực tế.",
    icon: Mic,
  },
];

export function WorkflowSection() {
  return (
    <section id="quy-trinh" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Quy trình 4 bước đơn giản
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Từ giáo án tiếng Việt đến bài học tiếng Anh cá nhân hóa
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Không cần học những chủ đề xa rời công việc. Mọi bài học đều bắt nguồn từ chính tài liệu
          giảng dạy của bạn.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {WORKFLOW_STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="relative flex flex-col rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-slate-300">{item.step}</span>
              </div>

              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-blue-600">
                {item.englishTitle}
              </p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                {item.vietnameseTitle}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>

              {idx < WORKFLOW_STEPS.length - 1 ? (
                <ArrowRight className="pointer-events-none absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-0.5 text-blue-500 lg:block" />
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
