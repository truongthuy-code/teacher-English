"use client";

import type { AuthMode } from "@/types";

type CurriculumEntity = "subject" | "course" | "topic" | "lesson";

/**
 * Decoupled client service for curriculum persistence.
 * Syncs with `/api/curriculum` (Supabase PostgreSQL) when `authMode === "supabase"`,
 * while staying a clean no-op in Demo Mode where local state repository persists changes.
 */
export const curriculumService = {
  async create(
    authMode: AuthMode,
    entity: CurriculumEntity,
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; id?: string; error?: string }> {
    if (authMode !== "supabase") return { ok: true };
    const res = await fetch("/api/curriculum", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, payload }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error ?? "Không thể lưu lên cơ sở dữ liệu." };
    }
    const json = (await res.json()) as { data?: { id?: string } };
    return { ok: true, id: json.data?.id };
  },

  async update(
    authMode: AuthMode,
    entity: CurriculumEntity,
    id: string,
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; error?: string }> {
    if (authMode !== "supabase") return { ok: true };
    const res = await fetch("/api/curriculum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, action: "update", id, payload }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error ?? "Không thể cập nhật dữ liệu." };
    }
    return { ok: true };
  },

  async reorder(
    authMode: AuthMode,
    entity: "course" | "topic" | "lesson",
    orderedIds: string[]
  ): Promise<{ ok: boolean }> {
    if (authMode !== "supabase") return { ok: true };
    const res = await fetch("/api/curriculum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, action: "reorder", orderedIds }),
    });
    return { ok: res.ok };
  },

  async setActiveCourse(
    authMode: AuthMode,
    courseId: string,
    subjectId: string
  ): Promise<{ ok: boolean }> {
    if (authMode !== "supabase") return { ok: true };
    const res = await fetch("/api/curriculum", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "course",
        action: "set-active",
        id: courseId,
        payload: { subjectId },
      }),
    });
    return { ok: res.ok };
  },

  async remove(
    authMode: AuthMode,
    entity: CurriculumEntity,
    id: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (authMode !== "supabase") return { ok: true };
    const res = await fetch(
      `/api/curriculum?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error ?? "Không thể xóa mục này." };
    }
    return { ok: true };
  },
};
