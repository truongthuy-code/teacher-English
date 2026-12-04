"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Eye,
  FileText,
  FolderPlus,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import {
  useDemoStore,
  type CreateLessonInput,
} from "@/components/providers/demo-store-provider";
import {
  CourseFormModal,
  LessonDetailModal,
  LessonFormModal,
  TopicFormModal,
} from "@/components/subjects/detail/course-topic-modals";
import {
  ConfirmDeleteModal,
  SubjectFormModal,
  type SubjectFormValues,
} from "@/components/subjects/subject-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState, SuccessBanner } from "@/components/ui/state-banner";
import { getSubjectIcon } from "@/lib/subject-icons";
import { calculatePercent, cn, LEARNING_LEVELS } from "@/lib/utils";
import type { CourseItem, LessonItem, LessonStatus, TopicItem } from "@/types";

interface SubjectDetailViewProps {
  subjectId: string;
}

const LESSON_STATUS_CYCLE: Record<LessonStatus, LessonStatus> = {
  not_started: "in_progress",
  in_progress: "completed",
  completed: "not_started",
};

const LESSON_STATUS_META: Record<
  LessonStatus,
  { label: string; badgeVariant: "outline" | "default" | "success" }
> = {
  not_started: { label: "Chưa học", badgeVariant: "outline" },
  in_progress: { label: "Đang học", badgeVariant: "default" },
  completed: { label: "Đã hoàn thành", badgeVariant: "success" },
};

export function SubjectDetailView({ subjectId }: SubjectDetailViewProps) {
  const {
    subjects,
    courses,
    topics,
    lessons,
    documents,
    updateSubject,
    createCourse,
    updateCourse,
    deleteCourse,
    reorderCourses,
    setActiveCourse,
    createTopic,
    updateTopic,
    deleteTopic,
    reorderTopics,
    createLesson,
    updateLesson,
    deleteLesson,
    reorderLessons,
    updateLessonStatus,
  } = useDemoStore();

  const subject = useMemo(
    () => subjects.find((s) => s.id === subjectId),
    [subjects, subjectId]
  );

  const subjectCourses = useMemo(
    () =>
      courses
        .filter((c) => c.subjectId === subjectId)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [courses, subjectId]
  );

  const defaultActiveCourse =
    subjectCourses.find((c) => c.isActive) ?? subjectCourses[0];

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    defaultActiveCourse?.id ?? ""
  );

  const activeCourse = useMemo(
    () =>
      subjectCourses.find((c) => c.id === selectedCourseId) ??
      defaultActiveCourse,
    [subjectCourses, selectedCourseId, defaultActiveCourse]
  );

  const courseTopics = useMemo(
    () =>
      activeCourse
        ? topics
            .filter((t) => t.courseId === activeCourse.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [topics, activeCourse]
  );

  const subjectLessons = useMemo(
    () => lessons.filter((l) => l.subjectId === subjectId),
    [lessons, subjectId]
  );

  const subjectDocuments = useMemo(
    () => documents.filter((d) => d.subjectId === subjectId),
    [documents, subjectId]
  );

  const [collapsedTopics, setCollapsedTopics] = useState<Record<string, boolean>>(
    {}
  );
  const [draggingLesson, setDraggingLesson] = useState<{
    lessonId: string;
    topicId: string;
  } | null>(null);
  const [dragOverLessonId, setDragOverLessonId] = useState<string | null>(null);

  // Modals state
  const [editSubjectOpen, setEditSubjectOpen] = useState(false);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicItem | null>(null);
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [lessonDefaultTopicId, setLessonDefaultTopicId] = useState("");
  const [editingLesson, setEditingLesson] = useState<LessonItem | null>(null);
  const [viewingLesson, setViewingLesson] = useState<LessonItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "course" | "topic" | "lesson";
    id: string;
    title: string;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!subject) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          title="Không tìm thấy môn học này"
          description="Môn học có thể đã bị xóa hoặc đường dẫn không hợp lệ."
          action={
            <Button asChild>
              <Link href="/subjects">
                <ArrowLeft className="h-4 w-4" />
                Quay về Môn học của tôi
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const SubjectIcon = getSubjectIcon(subject.iconKey || subject.slug);
  const completedLessonsCount = subjectLessons.filter(
    (l) => l.status === "completed"
  ).length;
  const inProgressLessonsCount = subjectLessons.filter(
    (l) => l.status === "in_progress"
  ).length;
  const notStartedLessonsCount = subjectLessons.filter(
    (l) => l.status === "not_started"
  ).length;
  const overallProgress = calculatePercent(
    completedLessonsCount,
    subjectLessons.length
  );

  const toggleTopicCollapse = (topicId: string) => {
    setCollapsedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  const handleMoveCourse = (courseId: string, direction: -1 | 1) => {
    const idx = subjectCourses.findIndex((c) => c.id === courseId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= subjectCourses.length) return;
    const nextOrder = subjectCourses.map((c) => c.id);
    [nextOrder[idx], nextOrder[targetIdx]] = [
      nextOrder[targetIdx],
      nextOrder[idx],
    ];
    reorderCourses(subject.id, nextOrder);
  };

  const handleMoveTopic = (topicId: string, direction: -1 | 1) => {
    if (!activeCourse) return;
    const idx = courseTopics.findIndex((t) => t.id === topicId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= courseTopics.length) return;
    const nextOrder = courseTopics.map((t) => t.id);
    [nextOrder[idx], nextOrder[targetIdx]] = [
      nextOrder[targetIdx],
      nextOrder[idx],
    ];
    reorderTopics(activeCourse.id, nextOrder);
  };

  const handleMoveLesson = (
    topicId: string,
    topicLessons: LessonItem[],
    lessonId: string,
    direction: -1 | 1
  ) => {
    const idx = topicLessons.findIndex((l) => l.id === lessonId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= topicLessons.length) return;
    const nextOrder = topicLessons.map((l) => l.id);
    [nextOrder[idx], nextOrder[targetIdx]] = [
      nextOrder[targetIdx],
      nextOrder[idx],
    ];
    reorderLessons(topicId, nextOrder);
  };

  const handleDropLesson = (
    topicId: string,
    topicLessons: LessonItem[],
    targetLessonId: string
  ) => {
    if (
      !draggingLesson ||
      draggingLesson.topicId !== topicId ||
      draggingLesson.lessonId === targetLessonId
    ) {
      setDraggingLesson(null);
      setDragOverLessonId(null);
      return;
    }

    const ids = topicLessons.map((l) => l.id);
    const fromIdx = ids.indexOf(draggingLesson.lessonId);
    const toIdx = ids.indexOf(targetLessonId);
    if (fromIdx < 0 || toIdx < 0) return;

    ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, draggingLesson.lessonId);
    reorderLessons(topicId, ids);
    setDraggingLesson(null);
    setDragOverLessonId(null);
    setNotice("Đã cập nhật thứ tự bài học.");
  };

  const handleCourseSubmit = (values: {
    title: string;
    gradeLevel: string;
    description: string;
    isActive: boolean;
  }) => {
    if (editingCourse) {
      updateCourse(editingCourse.id, values);
      setNotice(`Đã cập nhật khóa học "${values.title}".`);
    } else {
      const created = createCourse({ subjectId: subject.id, ...values });
      setSelectedCourseId(created.id);
      setNotice(`Đã tạo khóa học "${created.title}".`);
    }
  };

  const handleTopicSubmit = (values: { title: string; description: string }) => {
    if (!activeCourse) return;
    if (editingTopic) {
      updateTopic(editingTopic.id, values);
      setNotice(`Đã cập nhật chủ đề "${values.title}".`);
    } else {
      createTopic({
        courseId: activeCourse.id,
        subjectId: subject.id,
        ...values,
      });
      setNotice(`Đã thêm chủ đề "${values.title}" vào khóa học.`);
    }
  };

  const handleLessonSubmit = (values: CreateLessonInput) => {
    if (editingLesson) {
      updateLesson(editingLesson.id, values);
      setNotice(`Đã cập nhật bài học "${values.title}".`);
    } else {
      createLesson(values);
      setNotice(`Đã thêm bài học "${values.title}".`);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "course") {
      deleteCourse(deleteTarget.id);
      setNotice(`Đã xóa khóa học "${deleteTarget.title}".`);
    } else if (deleteTarget.type === "topic") {
      deleteTopic(deleteTarget.id);
      setNotice(`Đã xóa chủ đề "${deleteTarget.title}".`);
    } else {
      deleteLesson(deleteTarget.id);
      setNotice(`Đã xóa bài học "${deleteTarget.title}".`);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/subjects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Môn học của tôi
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditSubjectOpen(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Sửa môn học
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setEditingCourse(null);
              setCourseModalOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Tạo khóa học
          </Button>
        </div>
      </div>

      {notice ? (
        <SuccessBanner
          title={notice}
          action={
            <Button variant="ghost" size="sm" onClick={() => setNotice(null)}>
              Đóng
            </Button>
          }
        />
      ) : null}

      {/* Subject Info Header Card */}
      <Card className="border-blue-200/80 bg-gradient-to-br from-blue-50/60 via-white to-white">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
                <SubjectIcon className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    {subject.name}
                  </h2>
                  <Badge variant="outline">{subject.educationLevel}</Badge>
                  {activeCourse?.isActive ? (
                    <Badge variant="default">Đang học: {activeCourse.title}</Badge>
                  ) : null}
                </div>
                <p className="text-xs font-medium text-blue-700">
                  {subject.englishName}
                </p>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                  {subject.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 lg:w-72 lg:shrink-0">
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-center">
                <p className="text-lg font-bold text-slate-900">
                  {subjectCourses.length}
                </p>
                <p className="text-[11px] text-slate-500">Khóa học</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-center">
                <p className="text-lg font-bold text-slate-900">
                  {subjectLessons.length}
                </p>
                <p className="text-[11px] text-slate-500">Bài học</p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-center">
                <p className="text-lg font-bold text-blue-700">
                  {overallProgress}%
                </p>
                <p className="text-[11px] text-slate-500">Tiến độ</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Main: Course Management + Course Content Tree + Lesson List */}
        <div className="space-y-6 lg:col-span-8">
          {/* Course list / selector */}
          <Card>
            <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Các khóa học ({subjectCourses.length})</CardTitle>
                <CardDescription>
                  Quản lý bộ sách, sắp xếp thứ tự và đánh dấu khóa học đang giảng dạy
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingCourse(null);
                  setCourseModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm khóa học
              </Button>
            </CardHeader>

            <CardContent className="space-y-2.5">
              {subjectCourses.length === 0 ? (
                <EmptyState
                  title="Chưa có khóa học nào cho môn này"
                  description="Tạo khóa học đầu tiên (ví dụ: Tin học 11 – Kết nối tri thức) để bắt đầu sắp xếp chủ đề và bài học."
                  action={
                    <Button
                      type="button"
                      onClick={() => {
                        setEditingCourse(null);
                        setCourseModalOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4" />
                      Tạo khóa học đầu tiên
                    </Button>
                  }
                />
              ) : (
                subjectCourses.map((course, idx) => {
                  const isSelected = activeCourse?.id === course.id;
                  const cTopics = topics.filter((t) => t.courseId === course.id);
                  const cLessons = lessons.filter(
                    (l) => l.courseId === course.id
                  );

                  return (
                    <div
                      key={course.id}
                      onClick={() => setSelectedCourseId(course.id)}
                      className={cn(
                        "cursor-pointer rounded-xl border p-4 transition-all",
                        isSelected
                          ? "border-blue-600 bg-blue-50/50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-blue-200"
                      )}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              {course.title}
                            </h4>
                            <Badge variant="outline">{course.gradeLevel}</Badge>
                            {course.isActive ? (
                              <Badge variant="success" className="gap-1">
                                <Star className="h-3 w-3 fill-emerald-600" />
                                Đang học
                              </Badge>
                            ) : null}
                          </div>
                          {course.description ? (
                            <p className="text-xs leading-relaxed text-slate-600">
                              {course.description}
                            </p>
                          ) : null}
                          <p className="text-[11px] font-medium text-slate-500">
                            {cTopics.length} chủ đề • {cLessons.length} bài học
                          </p>
                        </div>

                        <div
                          className="flex shrink-0 flex-wrap items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {!course.isActive ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => {
                                setActiveCourse(subject.id, course.id);
                                setNotice(
                                  `Đã đánh dấu "${course.title}" là khóa học đang học.`
                                );
                              }}
                            >
                              Đánh dấu đang học
                            </Button>
                          ) : null}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={idx === 0}
                            onClick={() => handleMoveCourse(course.id, -1)}
                            aria-label="Đưa khóa học lên"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={idx === subjectCourses.length - 1}
                            onClick={() => handleMoveCourse(course.id, 1)}
                            aria-label="Đưa khóa học xuống"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-blue-600"
                            onClick={() => {
                              setEditingCourse(course);
                              setCourseModalOpen(true);
                            }}
                            aria-label="Sửa khóa học"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-500 hover:text-red-600"
                            onClick={() =>
                              setDeleteTarget({
                                type: "course",
                                id: course.id,
                                title: course.title,
                              })
                            }
                            aria-label="Xóa khóa học"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Course Content Tree (Topics & Draggable Lessons) */}
          {activeCourse ? (
            <Card>
              <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-blue-600" />
                    Cây nội dung: {activeCourse.title}
                  </CardTitle>
                  <CardDescription>
                    Kéo thả (drag-and-drop) hoặc dùng nút mũi tên để sắp xếp thứ tự bài học trong từng chủ đề
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingTopic(null);
                      setTopicModalOpen(true);
                    }}
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    Thêm chủ đề
                  </Button>
                  {courseTopics.length > 0 ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setEditingLesson(null);
                        setLessonDefaultTopicId(courseTopics[0].id);
                        setLessonModalOpen(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm bài học
                    </Button>
                  ) : null}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {courseTopics.length === 0 ? (
                  <EmptyState
                    title="Khóa học chưa có chủ đề nào"
                    description="Thêm các chủ đề chương trình học (ví dụ: Hệ điều hành, Mạng máy tính, Internet...) rồi thêm bài học vào từng chủ đề."
                    action={
                      <Button
                        type="button"
                        onClick={() => {
                          setEditingTopic(null);
                          setTopicModalOpen(true);
                        }}
                      >
                        <FolderPlus className="h-4 w-4" />
                        Thêm chủ đề đầu tiên
                      </Button>
                    }
                  />
                ) : (
                  courseTopics.map((topic, topicIdx) => {
                    const isCollapsed = Boolean(collapsedTopics[topic.id]);
                    const topicLessons = lessons
                      .filter((l) => l.topicId === topic.id)
                      .sort((a, b) => a.orderIndex - b.orderIndex);
                    const topicCompleted = topicLessons.filter(
                      (l) => l.status === "completed"
                    ).length;

                    return (
                      <div
                        key={topic.id}
                        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white"
                      >
                        {/* Topic header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleTopicCollapse(topic.id)}
                            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 shrink-0 text-blue-600" />
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-wide text-blue-600">
                                  Chủ đề {topicIdx + 1}
                                </span>
                                <h4 className="truncate text-sm font-bold text-slate-900">
                                  {topic.title}
                                </h4>
                                <Badge variant="secondary">
                                  {topicCompleted}/{topicLessons.length} bài
                                </Badge>
                              </div>
                              {topic.description ? (
                                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                  {topic.description}
                                </p>
                              ) : null}
                            </div>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs text-blue-600"
                              onClick={() => {
                                setEditingLesson(null);
                                setLessonDefaultTopicId(topic.id);
                                setLessonModalOpen(true);
                              }}
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Thêm bài
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              disabled={topicIdx === 0}
                              onClick={() => handleMoveTopic(topic.id, -1)}
                              aria-label="Đưa chủ đề lên"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              disabled={topicIdx === courseTopics.length - 1}
                              onClick={() => handleMoveTopic(topic.id, 1)}
                              aria-label="Đưa chủ đề xuống"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-400 hover:text-blue-600"
                              onClick={() => {
                                setEditingTopic(topic);
                                setTopicModalOpen(true);
                              }}
                              aria-label="Sửa chủ đề"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-400 hover:text-red-600"
                              onClick={() =>
                                setDeleteTarget({
                                  type: "topic",
                                  id: topic.id,
                                  title: topic.title,
                                })
                              }
                              aria-label="Xóa chủ đề"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        {/* Lesson List inside Topic */}
                        {!isCollapsed ? (
                          <div className="divide-y divide-slate-100 p-2">
                            {topicLessons.length === 0 ? (
                              <div className="flex flex-col items-center justify-between gap-2 px-3 py-5 text-center sm:flex-row sm:text-left">
                                <p className="text-xs text-slate-500">
                                  Chủ đề này chưa có bài học nào.
                                </p>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setEditingLesson(null);
                                    setLessonDefaultTopicId(topic.id);
                                    setLessonModalOpen(true);
                                  }}
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Thêm bài học thủ công
                                </Button>
                              </div>
                            ) : (
                              topicLessons.map((lesson, lessonIdx) => {
                                const statusMeta =
                                  LESSON_STATUS_META[lesson.status];
                                const isDragOver =
                                  dragOverLessonId === lesson.id;

                                return (
                                  <div
                                    key={lesson.id}
                                    draggable
                                    onDragStart={() =>
                                      setDraggingLesson({
                                        lessonId: lesson.id,
                                        topicId: topic.id,
                                      })
                                    }
                                    onDragOver={(e) => {
                                      e.preventDefault();
                                      if (
                                        draggingLesson?.topicId === topic.id
                                      ) {
                                        setDragOverLessonId(lesson.id);
                                      }
                                    }}
                                    onDragLeave={() => setDragOverLessonId(null)}
                                    onDrop={(e) => {
                                      e.preventDefault();
                                      handleDropLesson(
                                        topic.id,
                                        topicLessons,
                                        lesson.id
                                      );
                                    }}
                                    onDragEnd={() => {
                                      setDraggingLesson(null);
                                      setDragOverLessonId(null);
                                    }}
                                    className={cn(
                                      "flex flex-col gap-3 rounded-lg p-3 transition-colors sm:flex-row sm:items-center sm:justify-between",
                                      isDragOver
                                        ? "bg-blue-50 ring-2 ring-blue-400"
                                        : "hover:bg-slate-50/80"
                                    )}
                                  >
                                    <div className="flex min-w-0 items-start gap-2.5">
                                      <div
                                        title="Kéo để sắp xếp thứ tự bài học"
                                        className="mt-1 hidden cursor-grab text-slate-300 hover:text-slate-500 sm:block"
                                      >
                                        <GripVertical className="h-4 w-4" />
                                      </div>

                                      <button
                                        type="button"
                                        title="Nhấn để chuyển trạng thái học"
                                        onClick={() =>
                                          updateLessonStatus(
                                            lesson.id,
                                            LESSON_STATUS_CYCLE[lesson.status]
                                          )
                                        }
                                        className="mt-0.5 shrink-0"
                                        aria-label="Chuyển trạng thái bài học"
                                      >
                                        {lesson.status === "completed" ? (
                                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                        ) : lesson.status === "in_progress" ? (
                                          <Clock className="h-5 w-5 text-blue-600" />
                                        ) : (
                                          <Circle className="h-5 w-5 text-slate-300" />
                                        )}
                                      </button>

                                      <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="text-xs font-semibold text-slate-400">
                                            Bài {lessonIdx + 1}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setViewingLesson(lesson)
                                            }
                                            className="text-left text-sm font-semibold text-slate-900 hover:text-blue-700"
                                          >
                                            {lesson.title}
                                          </button>
                                          <Badge variant={statusMeta.badgeVariant}>
                                            {statusMeta.label}
                                          </Badge>
                                        </div>

                                        {lesson.description ? (
                                          <p className="line-clamp-1 text-xs text-slate-500">
                                            {lesson.description}
                                          </p>
                                        ) : null}

                                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                          <Badge
                                            variant={
                                              LEARNING_LEVELS[
                                                lesson.recommendedLevel
                                              ].badgeVariant
                                            }
                                          >
                                            {
                                              LEARNING_LEVELS[
                                                lesson.recommendedLevel
                                              ].shortLabel
                                            }
                                          </Badge>
                                          {lesson.keywords
                                            .slice(0, 3)
                                            .map((kw) => (
                                              <span
                                                key={kw}
                                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600"
                                              >
                                                #{kw}
                                              </span>
                                            ))}
                                          {lesson.relatedDocumentIds.length >
                                          0 ? (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700">
                                              <FileText className="h-3 w-3" />
                                              {lesson.relatedDocumentIds.length}{" "}
                                              tài liệu
                                            </span>
                                          ) : null}
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap items-center gap-1 self-end sm:self-center">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        disabled={lessonIdx === 0}
                                        onClick={() =>
                                          handleMoveLesson(
                                            topic.id,
                                            topicLessons,
                                            lesson.id,
                                            -1
                                          )
                                        }
                                        aria-label="Đưa bài lên"
                                      >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        disabled={
                                          lessonIdx === topicLessons.length - 1
                                        }
                                        onClick={() =>
                                          handleMoveLesson(
                                            topic.id,
                                            topicLessons,
                                            lesson.id,
                                            1
                                          )
                                        }
                                        aria-label="Đưa bài xuống"
                                      >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-slate-500 hover:text-blue-600"
                                        onClick={() => setViewingLesson(lesson)}
                                        aria-label="Xem chi tiết bài học"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-slate-500 hover:text-blue-600"
                                        onClick={() => {
                                          setEditingLesson(lesson);
                                          setLessonDefaultTopicId(topic.id);
                                          setLessonModalOpen(true);
                                        }}
                                        aria-label="Sửa bài học"
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-slate-500 hover:text-red-600"
                                        onClick={() =>
                                          setDeleteTarget({
                                            type: "lesson",
                                            id: lesson.id,
                                            title: lesson.title,
                                          })
                                        }
                                        aria-label="Xóa bài học"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        asChild
                                        variant="default"
                                        size="sm"
                                        className="h-8"
                                      >
                                        <Link
                                          href={`/ai-generator?lesson=${lesson.id}&subject=${subject.id}`}
                                        >
                                          <Sparkles className="h-3.5 w-3.5" />
                                          ✨ Tạo bài AI
                                        </Link>
                                      </Button>
                                      <Button asChild variant="secondary" size="sm" className="h-8">
                                        <Link href={`/learning?lesson=${lesson.id}`}>
                                          <BookOpen className="h-3.5 w-3.5" />
                                          Học
                                        </Link>
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Right Sidebar: Subject Progress & Related Documents */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Tiến độ môn {subject.name}</CardTitle>
              <CardDescription>
                Theo dõi số bài đã hoàn thành trong tất cả khóa học
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-600">Tổng tiến độ</span>
                  <span className="font-bold text-blue-700">
                    {overallProgress}%
                  </span>
                </div>
                <Progress value={overallProgress} />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-emerald-50/70 p-2.5">
                  <p className="text-base font-bold text-emerald-700">
                    {completedLessonsCount}
                  </p>
                  <p className="text-[11px] text-emerald-800">Hoàn thành</p>
                </div>
                <div className="rounded-xl bg-blue-50/70 p-2.5">
                  <p className="text-base font-bold text-blue-700">
                    {inProgressLessonsCount}
                  </p>
                  <p className="text-[11px] text-blue-800">Đang học</p>
                </div>
                <div className="rounded-xl bg-slate-100 p-2.5">
                  <p className="text-base font-bold text-slate-700">
                    {notStartedLessonsCount}
                  </p>
                  <p className="text-[11px] text-slate-600">Chưa học</p>
                </div>
              </div>

              <Button asChild className="w-full" variant="outline" size="sm">
                <Link href={`/learning?subject=${subject.id}`}>
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  Vào khu vực học môn {subject.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
              <div>
                <CardTitle>Tài liệu liên quan</CardTitle>
                <CardDescription>
                  Giáo án thuộc môn {subject.name}
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="text-blue-600">
                <Link href="/documents">
                  <Upload className="h-3.5 w-3.5" />
                  Tải thêm
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {subjectDocuments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center">
                  <p className="text-xs leading-relaxed text-slate-500">
                    Hãy tải giáo án hoặc tài liệu để AI tạo bài học tiếng Anh chuyên môn cho môn {subject.name}.
                  </p>
                  <Button asChild size="sm" variant="secondary" className="mt-3">
                    <Link href="/documents">Tải giáo án ngay</Link>
                  </Button>
                </div>
              ) : (
                subjectDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {doc.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {doc.fileType} • {doc.gradeLevel} •{" "}
                          {doc.extractedSentences} câu
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <SubjectFormModal
        open={editSubjectOpen}
        editingSubject={subject}
        onClose={() => setEditSubjectOpen(false)}
        onSubmit={(values: SubjectFormValues) => {
          updateSubject(subject.id, values);
          setNotice(`Đã cập nhật môn học "${values.name}".`);
        }}
      />

      <CourseFormModal
        open={courseModalOpen}
        editingCourse={editingCourse}
        onClose={() => setCourseModalOpen(false)}
        onSubmit={handleCourseSubmit}
      />

      <TopicFormModal
        open={topicModalOpen}
        editingTopic={editingTopic}
        onClose={() => setTopicModalOpen(false)}
        onSubmit={handleTopicSubmit}
      />

      {activeCourse ? (
        <LessonFormModal
          open={lessonModalOpen}
          subjectId={subject.id}
          courseId={activeCourse.id}
          defaultTopicId={lessonDefaultTopicId}
          topics={courseTopics}
          documents={documents}
          editingLesson={editingLesson}
          onClose={() => setLessonModalOpen(false)}
          onSubmit={handleLessonSubmit}
        />
      ) : null}

      <LessonDetailModal
        lesson={viewingLesson}
        documents={documents}
        onClose={() => setViewingLesson(null)}
        onEdit={(lesson) => {
          setEditingLesson(lesson);
          setLessonDefaultTopicId(lesson.topicId);
          setLessonModalOpen(true);
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title={`Xóa "${deleteTarget?.title ?? ""}"?`}
        description="Hành động này sẽ xóa mục đã chọn cùng các nội dung con liên quan."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
