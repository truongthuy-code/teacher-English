"use client";

import { useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  FolderOpen,
  Loader2,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_FILE_EXTENSIONS,
  MAX_DOCUMENT_SIZE_LABEL,
} from "@/services/documents/types";
import { uploadDocumentFile } from "@/services/documents/upload-client";
import { validateDocumentFile } from "@/services/documents/validation";
import type { DocumentItem, SubjectItem } from "@/types";

export type LiveScenarioDuration = 3 | 5 | 10;
export type LiveScenarioSourceType = "topic" | "upload";

export interface LiveScenarioPreset {
  id: string;
  title: string;
  aiRole: string;
  context: string;
  openingEn: string;
  openingEnBeginner: string;
  openingVi: string;
  starterEn: string;
}

export const LIVE_SCENARIO_PRESETS: LiveScenarioPreset[] = [
  {
    id: "intl-workshop",
    title: "Trao đổi với giáo viên quốc tế tại hội thảo",
    aiRole: "International Educator (Đồng nghiệp quốc tế)",
    context:
      "Bạn gặp một giáo viên nước ngoài tại hội thảo đổi mới phương pháp dạy học và cùng trao đổi về môn giảng dạy, lớp học và ứng dụng công nghệ.",
    openingEn:
      "Hi! It's wonderful to meet you at this education workshop. What subject do you teach, and what brings you here today?",
    openingEnBeginner:
      "Hello! Nice to meet you at this workshop. What subject do you teach?",
    openingVi:
      "Chào bạn! Rất vui được gặp bạn tại hội thảo giáo dục hôm nay. Bạn đang dạy môn gì và điều gì khiến bạn quan tâm nhất tại buổi hội thảo này?",
    starterEn:
      "Nice to meet you! I teach Computer Science at a high school in Vietnam.",
  },
  {
    id: "bilingual-class",
    title: "Giao tiếp & hướng dẫn học sinh trong tiết song ngữ",
    aiRole: "High-School Student (Học sinh lớp song ngữ)",
    context:
      "Bạn đang đứng lớp dạy một hoạt động bằng tiếng Anh và học sinh giơ tay hỏi về yêu cầu nhiệm vụ cũng như kiến thức bài học.",
    openingEn:
      "Good morning, teacher! We're ready for today's activity. Could you explain what we need to do first?",
    openingEnBeginner:
      "Good morning, teacher! What do we do first in this activity?",
    openingVi:
      "Em chào thầy/cô! Lớp em đã sẵn sàng cho hoạt động hôm nay rồi ạ. Thầy/cô có thể hướng dẫn bước đầu tiên chúng em cần làm không ạ?",
    starterEn:
      "Good morning, everyone! First, please work in pairs and read the instructions on the screen.",
  },
  {
    id: "parent-meeting",
    title: "Trao đổi với phụ huynh về tiến độ học tập",
    aiRole: "Parent (Phụ huynh học sinh)",
    context:
      "Một phụ huynh nói tiếng Anh gặp bạn sau giờ học để hỏi thăm tình hình học tập, điểm mạnh và cách giúp con tiến bộ hơn ở môn bạn dạy.",
    openingEn:
      "Hello teacher, thank you for making time to meet me today. How has my child been doing in your class recently?",
    openingEnBeginner:
      "Hello teacher! Thank you for meeting me. How is my child doing in your class?",
    openingVi:
      "Chào thầy/cô, cảm ơn thầy/cô đã dành thời gian gặp tôi hôm nay. Dạo này con tôi học tập trên lớp thế nào ạ?",
    starterEn:
      "Hello! Thank you for coming. Your child is very hardworking and participates actively in class.",
  },
  {
    id: "stem-collab",
    title: "Thảo luận hợp tác dự án STEM / Tin học liên trường",
    aiRole: "Partner School Coordinator (Điều phối viên trường đối tác)",
    context:
      "Bạn đang họp trực tuyến với điều phối viên trường đối tác để lên ý tưởng một dự án STEM / Tin học chung cho học sinh hai trường.",
    openingEn:
      "Thanks for joining our planning call! What kind of project topic do you think our students would enjoy working on together?",
    openingEnBeginner:
      "Hello! Thank you for joining our call. What project topic is good for our students?",
    openingVi:
      "Cảm ơn bạn đã tham gia cuộc họp kế hoạch! Bạn nghĩ chủ đề dự án nào học sinh hai trường sẽ hào hứng cùng thực hiện?",
    starterEn:
      "Thank you for having me! I think a project on digital safety or smart school apps would be very exciting.",
  },
  {
    id: "seminar-qa",
    title: "Thuyết trình & Hỏi đáp chuyên đề tổ chuyên môn",
    aiRole: "Academic Panelist (Thành viên ban chuyên môn)",
    context:
      "Bạn vừa chia sẻ một sáng kiến giảng dạy trước hội đồng và đang trả lời các câu hỏi giao lưu bằng tiếng Anh.",
    openingEn:
      "Thank you for your thoughtful presentation! What is the biggest positive change you noticed in your students after applying this method?",
    openingEnBeginner:
      "Great presentation! What good change did you see in your students?",
    openingVi:
      "Cảm ơn phần trình bày rất tâm huyết của bạn! Thay đổi tích cực lớn nhất bạn nhận thấy ở học sinh sau khi áp dụng phương pháp này là gì?",
    starterEn:
      "Thank you for your question! Students became much more confident and active during group discussions.",
  },
  {
    id: "travel-training",
    title: "Giao tiếp thực tế khi đi công tác / tập huấn nước ngoài",
    aiRole: "Local Host / Receptionist (Người bản xứ / Lễ tân)",
    context:
      "Bạn tham gia chương trình tập huấn giáo viên tại nước ngoài và giao tiếp thực tế khi nhận phòng, hỏi đường và trao đổi lịch trình.",
    openingEn:
      "Welcome! Is this your first time visiting our city for the teacher training program? How can I help you today?",
    openingEnBeginner:
      "Welcome! Is this your first time here? How can I help you today?",
    openingVi:
      "Chào mừng bạn! Đây có phải lần đầu bạn đến thành phố này tham dự chương trình tập huấn không? Tôi có thể hỗ trợ gì cho bạn hôm nay?",
    starterEn:
      "Yes, it is my first time here! Could you tell me where the main conference hall is?",
  },
];

const AI_ROLE_SUGGESTIONS = [
  "International Educator (Đồng nghiệp quốc tế)",
  "High-School Student (Học sinh THPT)",
  "Academic Panelist (Giám khảo / Tổ chuyên môn)",
  "Parent (Phụ huynh học sinh)",
  "English Conversation Coach (Chuyên gia giao tiếp)",
];

interface LiveScenarioPanelProps {
  durationMinutes: LiveScenarioDuration;
  onChangeDuration: (minutes: LiveScenarioDuration) => void;
  sourceType: LiveScenarioSourceType;
  onChangeSourceType: (src: LiveScenarioSourceType) => void;
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  customTopic: string;
  onChangeCustomTopic: (val: string) => void;
  aiRole: string;
  onChangeAiRole: (val: string) => void;
  uploadedTitle: string;
  uploadedText: string;
  onApplyUploadedContent: (title: string, text: string) => void;
  autoSendOnStop: boolean;
  onToggleAutoSend: (val: boolean) => void;
  documents: DocumentItem[];
  subjects: SubjectItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onApplyAndStart: () => void;
}

export function LiveScenarioPanel({
  durationMinutes,
  onChangeDuration,
  sourceType,
  onChangeSourceType,
  selectedPresetId,
  onSelectPreset,
  customTopic,
  onChangeCustomTopic,
  aiRole,
  onChangeAiRole,
  uploadedTitle,
  uploadedText,
  onApplyUploadedContent,
  autoSendOnStop,
  onToggleAutoSend,
  documents,
  subjects,
  onDocumentUploaded,
  onApplyAndStart,
}: LiveScenarioPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [selectedLibraryDocId, setSelectedLibraryDocId] = useState("");

  const handleFileSelected = async (file: File) => {
    setUploadError(null);
    setUploadSuccess(null);

    const validation = validateDocumentFile(file);
    if (!validation.valid) {
      setUploadError(validation.error ?? "Định dạng tệp không được hỗ trợ.");
      return;
    }

    setUploading(true);
    setUploadProgress(20);
    const defaultSubject = subjects[0];

    try {
      const response = await uploadDocumentFile(
        file,
        {
          subjectId: defaultSubject?.id ?? "sub-informatics",
          subjectName: defaultSubject?.name ?? "Chuyên môn",
          autoClassify: true,
        },
        {
          onUploadProgress: (pct) => setUploadProgress(pct),
        }
      );

      if (!response.ok || !response.document) {
        throw new Error(
          response.error ?? "Không thể tải và trích xuất nội dung tệp."
        );
      }

      const doc = response.document;
      onDocumentUploaded(doc);
      setSelectedLibraryDocId(doc.id);
      onApplyUploadedContent(doc.title || doc.fileName, doc.extractedText || "");
      setUploadSuccess(
        `Đã nạp "${doc.fileName}" (${doc.extractedText.length.toLocaleString(
          "vi-VN"
        )} ký tự). Bấm "Bắt đầu giao tiếp ngay" để trò chuyện với AI về nội dung này!`
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Lỗi tải lên và trích xuất tệp."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
      {/* Duration Selector: 3 / 5 / 10 minutes */}
      <div className="space-y-1.5">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-blue-800">
          <Clock className="h-3.5 w-3.5" />
          Thời lượng giao tiếp trực tiếp
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {([3, 5, 10] as LiveScenarioDuration[]).map((mins) => {
            const active = durationMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => onChangeDuration(mins)}
                className={cn(
                  "rounded-lg border px-2 py-2 text-center text-xs font-bold transition-all",
                  active
                    ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                )}
              >
                {mins} phút
              </button>
            );
          })}
        </div>
      </div>

      {/* Source Switcher: Choose Topic vs Upload Content */}
      <div className="space-y-2">
        <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Nguồn nội dung giao tiếp
        </span>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => onChangeSourceType("topic")}
            className={cn(
              "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors",
              sourceType === "topic"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            )}
          >
            <MessageSquare className="h-3 w-3 shrink-0" />
            Chọn chủ đề
          </button>
          <button
            type="button"
            onClick={() => onChangeSourceType("upload")}
            className={cn(
              "flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors",
              sourceType === "upload"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-slate-100"
            )}
          >
            <FileUp className="h-3 w-3 shrink-0" />
            Tải nội dung lên
          </button>
        </div>

        {sourceType === "topic" ? (
          <div className="space-y-2">
            <div className="space-y-1">
              <label
                htmlFor="live-scenario-preset"
                className="text-xs font-medium text-slate-700"
              >
                Tình huống mẫu cho giáo viên
              </label>
              <select
                id="live-scenario-preset"
                value={selectedPresetId}
                onChange={(e) => onSelectPreset(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
              >
                {LIVE_SCENARIO_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.title}
                  </option>
                ))}
                <option value="custom">✨ Tự nhập chủ đề tình huống riêng...</option>
              </select>
            </div>

            {selectedPresetId === "custom" ? (
              <div className="space-y-1">
                <label
                  htmlFor="live-custom-topic"
                  className="text-xs font-medium text-slate-700"
                >
                  Chủ đề / Tình huống bạn muốn giao tiếp
                </label>
                <Input
                  id="live-custom-topic"
                  value={customTopic}
                  onChange={(e) => onChangeCustomTopic(e.target.value)}
                  placeholder="VD: Giới thiệu trường THPT của tôi cho đoàn khách quốc tế..."
                  className="h-9 bg-white text-xs"
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Upload file directly */}
            <div className="rounded-lg border border-dashed border-blue-300 bg-white p-2.5 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILE_EXTENSIONS}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileSelected(file);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 w-full text-xs"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                ) : (
                  <FileUp className="h-3.5 w-3.5 text-blue-600" />
                )}
                {uploading
                  ? `Đang trích xuất (${uploadProgress}%)...`
                  : `Tải file DOCX / PDF / PPTX / TXT (≤ ${MAX_DOCUMENT_SIZE_LABEL})`}
              </Button>
              {uploading ? (
                <div className="mt-2">
                  <Progress value={uploadProgress} />
                </div>
              ) : null}
            </div>

            {uploadError ? (
              <p className="rounded-md bg-red-50 px-2 py-1.5 text-[11px] text-red-700">
                {uploadError}
              </p>
            ) : null}

            {uploadSuccess ? (
              <p className="flex items-start gap-1.5 rounded-md bg-emerald-50 px-2 py-1.5 text-[11px] text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{uploadSuccess}</span>
              </p>
            ) : null}

            {/* Or pick existing uploaded document */}
            {documents.length > 0 ? (
              <div className="space-y-1">
                <label
                  htmlFor="live-library-doc"
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-600"
                >
                  <FolderOpen className="h-3 w-3" />
                  Hoặc chọn tài liệu đã có trong kho
                </label>
                <select
                  id="live-library-doc"
                  value={selectedLibraryDocId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedLibraryDocId(id);
                    const doc = documents.find((d) => d.id === id);
                    if (doc) {
                      onApplyUploadedContent(
                        doc.title || doc.fileName,
                        doc.extractedText || ""
                      );
                      setUploadSuccess(
                        `Đã chọn "${doc.fileName}" (${doc.extractedText.length.toLocaleString(
                          "vi-VN"
                        )} ký tự).`
                      );
                    }
                  }}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900"
                >
                  <option value="">-- Chọn từ Kho tài liệu --</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      [{doc.fileType}] {doc.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* Or paste text / review extracted content */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="live-uploaded-text"
                  className="flex items-center gap-1 text-[11px] font-medium text-slate-600"
                >
                  <FileText className="h-3 w-3" />
                  Nội dung / Văn bản để AI trò chuyện cùng
                </label>
                <span className="text-[10px] text-slate-400">
                  {uploadedText.length.toLocaleString("vi-VN")} ký tự
                </span>
              </div>
              <Input
                value={uploadedTitle}
                onChange={(e) =>
                  onApplyUploadedContent(e.target.value, uploadedText)
                }
                placeholder="Tiêu đề nội dung / tài liệu..."
                className="h-8 bg-white text-xs"
              />
              <textarea
                id="live-uploaded-text"
                rows={3}
                value={uploadedText}
                onChange={(e) =>
                  onApplyUploadedContent(
                    uploadedTitle || "Nội dung giáo viên tải lên",
                    e.target.value
                  )
                }
                placeholder="Dán đoạn nội dung, giáo án, bài đọc hoặc tình huống bạn muốn trò chuyện bằng tiếng Anh với AI..."
                className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* AI Persona / Role */}
      <div className="space-y-1">
        <label
          htmlFor="live-ai-role"
          className="text-xs font-medium text-slate-700"
        >
          Vai diễn của AI trong tình huống
        </label>
        <Input
          id="live-ai-role"
          value={aiRole}
          onChange={(e) => onChangeAiRole(e.target.value)}
          placeholder="VD: Đồng nghiệp quốc tế, Phụ huynh, Học sinh..."
          className="h-8 bg-white text-xs"
        />
        <div className="flex flex-wrap gap-1 pt-0.5">
          {AI_ROLE_SUGGESTIONS.slice(0, 3).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => onChangeAiRole(role)}
              className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-600 hover:border-blue-300 hover:text-blue-700"
            >
              {role.split("(")[0].trim()}
            </button>
          ))}
        </div>
      </div>

      {/* Hands-Free Live Voice Call Toggle */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-100 bg-white px-2.5 py-2">
        <div>
          <p className="text-[11px] font-semibold text-slate-800">
            Gọi thoại rảnh tay (Liên tục)
          </p>
          <p className="text-[10px] text-slate-500">
            Nói chuyện trực tiếp không cần bấm Micro từng lượt
          </p>
        </div>
        <Switch checked={autoSendOnStop} onCheckedChange={onToggleAutoSend} />
      </div>

      <Button
        type="button"
        size="sm"
        className="w-full"
        onClick={onApplyAndStart}
        disabled={
          uploading ||
          (sourceType === "upload" && uploadedText.trim().length < 15)
        }
      >
        <Sparkles className="h-3.5 w-3.5" />
        {autoSendOnStop
          ? `Gọi thoại trực tiếp ngay (${durationMinutes} phút)`
          : `Bắt đầu phiên giao tiếp (${durationMinutes} phút)`}
      </Button>
    </div>
  );
}
