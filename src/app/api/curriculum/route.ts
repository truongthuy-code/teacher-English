import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type EntityType = "subject" | "course" | "topic" | "lesson";

function isValidEntity(value: unknown): value is EntityType {
  return (
    value === "subject" ||
    value === "course" ||
    value === "topic" ||
    value === "lesson"
  );
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "demo" }, { status: 200 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [subjectsRes, coursesRes, topicsRes, lessonsRes, lessonDocsRes] =
    await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("courses")
        .select("*")
        .eq("user_id", user.id)
        .order("order_index", { ascending: true }),
      supabase
        .from("topics")
        .select("*")
        .eq("user_id", user.id)
        .order("order_index", { ascending: true }),
      supabase
        .from("lessons")
        .select("*")
        .eq("user_id", user.id)
        .order("order_index", { ascending: true }),
      supabase.from("lesson_documents").select("*").eq("user_id", user.id),
    ]);

  return NextResponse.json({
    mode: "supabase",
    subjects: subjectsRes.data ?? [],
    courses: coursesRes.data ?? [],
    topics: topicsRes.data ?? [],
    lessons: lessonsRes.data ?? [],
    lessonDocuments: lessonDocsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "demo", ok: true }, { status: 200 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    entity?: unknown;
    payload?: Record<string, unknown>;
  };

  if (!isValidEntity(body.entity) || !body.payload) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const p = body.payload;

  if (body.entity === "subject") {
    const { data, error } = await supabase
      .from("subjects")
      .insert({
        user_id: user.id,
        slug: String(p.slug ?? ""),
        name: String(p.name ?? ""),
        english_name: String(p.englishName ?? ""),
        icon_key: String(p.iconKey ?? "book"),
        category: String(p.category ?? "khac"),
        education_level: String(p.educationLevel ?? "THPT"),
        description: String(p.description ?? ""),
        current_level: String(p.currentLevel ?? "CORE"),
        is_selected: Boolean(p.isSelected ?? true),
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ mode: "supabase", ok: true, data });
  }

  if (body.entity === "course") {
    if (Boolean(p.isActive) && p.subjectId) {
      await supabase
        .from("courses")
        .update({ is_active: false })
        .eq("user_id", user.id)
        .eq("subject_id", String(p.subjectId));
    }

    const { data, error } = await supabase
      .from("courses")
      .insert({
        user_id: user.id,
        subject_id: String(p.subjectId ?? ""),
        title: String(p.title ?? ""),
        description: String(p.description ?? ""),
        grade_level: String(p.gradeLevel ?? ""),
        order_index: Number(p.orderIndex ?? 0),
        is_active: Boolean(p.isActive ?? false),
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ mode: "supabase", ok: true, data });
  }

  if (body.entity === "topic") {
    const { data, error } = await supabase
      .from("topics")
      .insert({
        user_id: user.id,
        course_id: String(p.courseId ?? ""),
        subject_id: String(p.subjectId ?? ""),
        title: String(p.title ?? ""),
        description: String(p.description ?? ""),
        order_index: Number(p.orderIndex ?? 0),
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ mode: "supabase", ok: true, data });
  }

  // entity === "lesson"
  const { data: lessonData, error } = await supabase
    .from("lessons")
    .insert({
      user_id: user.id,
      subject_id: String(p.subjectId ?? ""),
      course_id: p.courseId ? String(p.courseId) : null,
      topic_id: p.topicId ? String(p.topicId) : null,
      title: String(p.title ?? ""),
      english_title: String(p.englishTitle ?? ""),
      description: String(p.description ?? ""),
      objectives: Array.isArray(p.objectives) ? p.objectives : [],
      content: String(p.content ?? ""),
      keywords: Array.isArray(p.keywords) ? p.keywords : [],
      status: String(p.status ?? "not_started"),
      recommended_level: String(p.recommendedLevel ?? "CORE"),
      estimated_minutes: Number(p.estimatedMinutes ?? 10),
      order_index: Number(p.orderIndex ?? 0),
    })
    .select("*")
    .single();

  if (error || !lessonData) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create lesson" },
      { status: 500 }
    );
  }

  const relatedDocIds = Array.isArray(p.relatedDocumentIds)
    ? p.relatedDocumentIds.filter((id): id is string => typeof id === "string")
    : [];

  if (relatedDocIds.length > 0) {
    await supabase.from("lesson_documents").insert(
      relatedDocIds.map((docId) => ({
        user_id: user.id,
        lesson_id: lessonData.id,
        document_id: docId,
      }))
    );
  }

  return NextResponse.json({ mode: "supabase", ok: true, data: lessonData });
}

export async function PATCH(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "demo", ok: true }, { status: 200 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    entity?: unknown;
    action?: "update" | "reorder" | "set-active";
    id?: string;
    payload?: Record<string, unknown>;
    orderedIds?: string[];
  };

  if (!isValidEntity(body.entity)) {
    return NextResponse.json({ error: "Invalid entity" }, { status: 400 });
  }

  if (body.action === "reorder" && Array.isArray(body.orderedIds)) {
    const tableName =
      body.entity === "course"
        ? "courses"
        : body.entity === "topic"
          ? "topics"
          : "lessons";

    await Promise.all(
      body.orderedIds.map((itemId, index) =>
        supabase
          .from(tableName)
          .update({ order_index: index })
          .eq("id", itemId)
          .eq("user_id", user.id)
      )
    );
    return NextResponse.json({ mode: "supabase", ok: true });
  }

  if (body.action === "set-active" && body.entity === "course" && body.id) {
    const subjectId = String(body.payload?.subjectId ?? "");
    if (subjectId) {
      await supabase
        .from("courses")
        .update({ is_active: false })
        .eq("user_id", user.id)
        .eq("subject_id", subjectId);
    }
    await supabase
      .from("courses")
      .update({ is_active: true })
      .eq("id", body.id)
      .eq("user_id", user.id);

    return NextResponse.json({ mode: "supabase", ok: true });
  }

  if (!body.id || !body.payload) {
    return NextResponse.json({ error: "Missing id or payload" }, { status: 400 });
  }

  const p = body.payload;

  if (body.entity === "subject") {
    const { error } = await supabase
      .from("subjects")
      .update({
        name: p.name,
        english_name: p.englishName,
        icon_key: p.iconKey,
        category: p.category,
        education_level: p.educationLevel,
        description: p.description,
        is_selected: p.isSelected,
      })
      .eq("id", body.id)
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ mode: "supabase", ok: true });
  }

  if (body.entity === "course") {
    const { error } = await supabase
      .from("courses")
      .update({
        title: p.title,
        description: p.description,
        grade_level: p.gradeLevel,
        is_active: p.isActive,
      })
      .eq("id", body.id)
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ mode: "supabase", ok: true });
  }

  if (body.entity === "topic") {
    const { error } = await supabase
      .from("topics")
      .update({
        title: p.title,
        description: p.description,
      })
      .eq("id", body.id)
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ mode: "supabase", ok: true });
  }

  // lesson update
  const { error } = await supabase
    .from("lessons")
    .update({
      title: p.title,
      english_title: p.englishTitle,
      topic_id: p.topicId,
      description: p.description,
      objectives: p.objectives,
      content: p.content,
      keywords: p.keywords,
      status: p.status,
      recommended_level: p.recommendedLevel,
      estimated_minutes: p.estimatedMinutes,
    })
    .eq("id", body.id)
    .eq("user_id", user.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (Array.isArray(p.relatedDocumentIds)) {
    await supabase
      .from("lesson_documents")
      .delete()
      .eq("lesson_id", body.id)
      .eq("user_id", user.id);

    const docIds = p.relatedDocumentIds.filter(
      (d): d is string => typeof d === "string"
    );
    if (docIds.length > 0) {
      await supabase.from("lesson_documents").insert(
        docIds.map((docId) => ({
          user_id: user.id,
          lesson_id: body.id,
          document_id: docId,
        }))
      );
    }
  }

  return NextResponse.json({ mode: "supabase", ok: true });
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ mode: "demo", ok: true }, { status: 200 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase unavailable" }, { status: 503 });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity");
  const id = searchParams.get("id");

  if (!isValidEntity(entity) || !id) {
    return NextResponse.json({ error: "Missing entity or id" }, { status: 400 });
  }

  const tableMap: Record<EntityType, string> = {
    subject: "subjects",
    course: "courses",
    topic: "topics",
    lesson: "lessons",
  };

  const { error } = await supabase
    .from(tableMap[entity])
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ mode: "supabase", ok: true });
}
