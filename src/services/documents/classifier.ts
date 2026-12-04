import type { DocumentAiClassificationSuggestion } from "@/types";

interface SubjectRule {
  subjectId: string;
  subjectName: string;
  topicHint: string;
  terms: string[];
}

const SUBJECT_RULES: SubjectRule[] = [
  {
    subjectId: "sub-informatics",
    subjectName: "Tin học",
    topicHint: "Hệ điều hành / Mạng / Lập trình",
    terms: [
      "python",
      "thuật toán",
      "vòng lặp",
      "hệ điều hành",
      "operating system",
      "mạng máy tính",
      "router",
      "switch",
      "internet",
      "an toàn thông tin",
      "phishing",
      "mật khẩu",
      "database",
      "cơ sở dữ liệu",
      "lập trình",
      "code",
      "cpu",
      "ram",
      "lan",
      "dns",
    ],
  },
  {
    subjectId: "sub-math",
    subjectName: "Toán",
    topicHint: "Đại số & Đồ thị hàm số",
    terms: [
      "hàm số",
      "parabol",
      "parabola",
      "phương trình",
      "đồ thị",
      "vertex",
      "đạo hàm",
      "tích phân",
      "xác suất",
      "tam giác",
      "hình học",
      "vectơ",
      "quadratic",
    ],
  },
  {
    subjectId: "sub-physics",
    subjectName: "Vật lí",
    topicHint: "Cơ học & Điện học",
    terms: [
      "newton",
      "gia tốc",
      "quán tính",
      "hợp lực",
      "mạch điện",
      "ampe",
      "vôn kế",
      "điện trở",
      "vận tốc",
      "sóng cơ",
      "quang học",
      "force",
      "inertia",
    ],
  },
  {
    subjectId: "sub-chemistry",
    subjectName: "Hóa học",
    topicHint: "Phản ứng & Liên kết hóa học",
    terms: [
      "phản ứng",
      "nguyên tử",
      "phân tử",
      "axit",
      "bazơ",
      "dung dịch",
      "mol",
      "hóa trị",
      "bảng tuần hoàn",
    ],
  },
  {
    subjectId: "sub-biology",
    subjectName: "Sinh học",
    topicHint: "Tế bào & Di truyền học",
    terms: [
      "tế bào",
      "quang hợp",
      "di truyền",
      "adn",
      "dna",
      "nhiễm sắc thể",
      "hệ sinh thái",
      "protein",
    ],
  },
  {
    subjectId: "sub-literature",
    subjectName: "Ngữ văn",
    topicHint: "Đọc hiểu & Nghị luận",
    terms: [
      "tác phẩm",
      "nhân vật",
      "nghị luận",
      "văn học",
      "thơ",
      "truyện ngắn",
      "nghệ thuật",
    ],
  },
  {
    subjectId: "sub-history",
    subjectName: "Lịch sử",
    topicHint: "Lịch sử hiện đại & Tư liệu",
    terms: [
      "cách mạng",
      "chiến tranh",
      "triều đại",
      "lịch sử",
      "thế kỷ",
      "hiệp định",
    ],
  },
  {
    subjectId: "sub-geography",
    subjectName: "Địa lí",
    topicHint: "Khí hậu & Kinh tế xã hội",
    terms: [
      "khí hậu",
      "địa hình",
      "dân số",
      "biểu đồ",
      "đồng bằng",
      "biến đổi khí hậu",
    ],
  },
];

export function analyzeExtractedContent(
  fileName: string,
  extractedText: string
): {
  summary: string;
  detectedKeywords: string[];
  aiSuggestion: DocumentAiClassificationSuggestion;
} {
  const combined = `${fileName} ${extractedText}`.toLowerCase();

  let bestRule: SubjectRule | null = null;
  let bestScore = 0;
  const matchedKeywords = new Set<string>();

  for (const rule of SUBJECT_RULES) {
    let score = 0;
    for (const term of rule.terms) {
      if (combined.includes(term)) {
        score += 1;
        matchedKeywords.add(term);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  const cleanLines = extractedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 12 && !line.startsWith("--- Slide"));

  const firstHeading =
    cleanLines[0]?.replace(/^#+\s*/, "").slice(0, 90) ||
    fileName.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");

  const summary =
    cleanLines.length > 0
      ? cleanLines.slice(0, 2).join(" ").slice(0, 220) +
        (cleanLines.slice(0, 2).join(" ").length > 220 ? "..." : "")
      : `Đã tiếp nhận tài liệu "${fileName}". Sẵn sàng xem trước và tạo bài học tiếng Anh.`;

  const detectedKeywords = Array.from(matchedKeywords).slice(0, 6);

  return {
    summary,
    detectedKeywords,
    aiSuggestion: {
      suggestedSubjectId: bestRule?.subjectId,
      suggestedSubjectName: bestRule?.subjectName,
      suggestedTopicTitle: bestRule?.topicHint,
      suggestedLessonTitle: firstHeading,
      detectedKeywords,
      confidenceNote:
        bestScore >= 2
          ? `Đề xuất tự động dựa trên ${bestScore} từ khóa chuyên môn phát hiện trong nội dung.`
          : bestScore === 1
            ? "Phát hiện 1 từ khóa gợi ý; bạn có thể kiểm tra và điều chỉnh phân loại."
            : "Chưa đủ từ khóa đặc thù để tự phân loại — giữ nguyên phân loại giáo viên đã chọn.",
    },
  };
}
