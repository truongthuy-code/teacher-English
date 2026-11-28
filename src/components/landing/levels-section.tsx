import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LEARNING_LEVELS, LEARNING_LEVEL_ORDER } from "@/lib/utils";

const LEVEL_EXAMPLES = {
  CORE: "Force can move an object or stop it.",
  EXPANSION_1: "If you push harder, the box moves faster.",
  EXPANSION_2:
    "Acceleration is directly proportional to the net force and inversely proportional to mass.",
  EXPANSION_3:
    "Demonstrating inertia through low-friction experiments connects theory with observable phenomena.",
};

export function LevelsSection() {
  return (
    <section
      id="bon-cap-do"
      className="border-y border-slate-200/80 bg-slate-50/70 py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Lộ trình 4 cấp độ khoa học
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Bắt đầu nhẹ nhàng từ CORE, tiến dần đến giảng dạy chuyên nghiệp
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Cùng một kiến thức bài học (ví dụ môn Vật lí), AI chia thành 4 mức độ từ cơ bản nhất đến
            học thuật để giáo viên không bao giờ bị quá tải.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {LEARNING_LEVEL_ORDER.map((levelId) => {
            const meta = LEARNING_LEVELS[levelId];
            return (
              <Card key={levelId} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                  </div>
                  <CardTitle className="pt-2 text-base">{meta.vietnameseTitle}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm leading-relaxed text-slate-600">
                    {meta.description}
                  </p>
                  <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">
                      Ví dụ môn Vật lí
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug text-slate-900">
                      “{LEVEL_EXAMPLES[levelId]}”
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
