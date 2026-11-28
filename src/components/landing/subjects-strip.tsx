import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { learningRepository } from "@/services/learning/demo-repository";

export function SubjectsStrip() {
  const subjects = learningRepository.getSubjects();

  return (
    <section
      id="mon-hoc"
      className="border-t border-slate-200/80 bg-slate-50/70 py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Đa dạng bộ môn
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Hỗ trợ giáo viên ở mọi môn học phổ thông
            </h2>
          </div>
          <Button asChild variant="outline">
            <Link href="/subjects">
              Khám phá danh sách môn học
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              className="rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 transition-colors hover:border-blue-200"
            >
              <p className="text-sm font-semibold text-slate-900">{subject.name}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {subject.englishName}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
