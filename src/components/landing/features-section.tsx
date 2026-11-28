import {
  BarChart3,
  BookOpenCheck,
  FileUp,
  GraduationCap,
  Mic,
  Smartphone,
} from "lucide-react";

const FEATURES = [
  {
    title: "Biến giáo án thành bài học",
    description:
      "Hỗ trợ tải PDF, Word, PowerPoint để trích xuất từ vựng chuyên môn và mẫu câu sát với tiết dạy.",
    icon: FileUp,
  },
  {
    title: "Thân thiện với người mất gốc",
    description:
      "Có nghĩa tiếng Việt rõ ràng, phiên âm dễ nhìn, tốc độ đọc chậm và giải thích ngữ pháp ngắn gọn.",
    icon: BookOpenCheck,
  },
  {
    title: "Luyện nói không áp lực",
    description:
      "Thực hành nói từng câu ngắn theo tình huống lớp học, nhận gợi ý phát âm và cách ngắt nhịp tự nhiên.",
    icon: Mic,
  },
  {
    title: "English for Teaching",
    description:
      "Kho mẫu câu đứng lớp sẵn sàng áp dụng cho mở đầu tiết học, chia nhóm, giải thích bài và tổng kết.",
    icon: GraduationCap,
  },
  {
    title: "Tối ưu học trên điện thoại",
    description:
      "Thiết kế mobile-first gọn gàng giúp giáo viên tranh thủ ôn 5–10 phút giữa giờ nghỉ hoặc buổi tối.",
    icon: Smartphone,
  },
  {
    title: "Theo dõi tiến độ rõ ràng",
    description:
      "Ghi nhận số câu đã thuộc, chuỗi ngày học và tiến độ từng môn để duy trì động lực bền vững.",
    icon: BarChart3,
  },
];

export function FeaturesSection() {
  return (
    <section id="tinh-nang" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Tính năng nổi bật
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Trải nghiệm học ngôn ngữ hiện đại dành riêng cho giáo viên
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Tập trung vào tính ứng dụng thực tế trên lớp học và trong công việc chuyên môn hằng ngày.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 transition-colors hover:border-blue-200"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
