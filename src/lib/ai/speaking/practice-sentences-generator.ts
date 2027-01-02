import { z } from "zod";
import { getAiRuntimeConfig } from "@/lib/ai/config";
import { GeminiProviderAdapter } from "@/lib/ai/providers/gemini-provider";
import { OpenAiCompatibleProviderAdapter } from "@/lib/ai/providers/openai-provider";
import type { LearningLevel } from "@/types";

export const ALL_PRACTICE_LEVELS: LearningLevel[] = [
  "CORE",
  "EXPANSION_1",
  "EXPANSION_2",
  "EXPANSION_3",
];

export const practiceSentencesGenerateRequestSchema = z.object({
  subjectId: z.string().trim().max(120).optional().default("general"),
  subjectName: z.string().trim().min(1).max(80).default("Chuyên môn"),
  lessonTitle: z.string().trim().min(2).max(200),
  sourceFileName: z.string().trim().max(240).optional().default(""),
  sourceText: z
    .string()
    .trim()
    .min(30, "Nội dung giáo án/tài liệu cần tối thiểu 30 ký tự để AI phân tích.")
    .max(150_000)
    .transform((s) => s.slice(0, 20_000)),
  levels: z
    .array(z.enum(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]))
    .min(1)
    .max(4)
    .default(ALL_PRACTICE_LEVELS),
  countPerLevel: z.coerce.number().int().min(1).max(5).default(2),
});

export type PracticeSentencesGenerateRequest = z.infer<
  typeof practiceSentencesGenerateRequestSchema
>;

export const generatedPracticeSentenceItemSchema = z.object({
  title: z.string().trim().min(3).max(140),
  level: z.enum(["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"]),
  scenario: z.string().trim().min(5).max(260),
  teacherCueVietnamese: z.string().trim().min(5).max(500),
  sampleAnswerEnglish: z.string().trim().min(8).max(500),
  phoneticGuide: z.string().trim().max(500).default(""),
  keyTips: z.array(z.string().trim().min(2).max(200)).min(1).max(4),
  estimatedSeconds: z.coerce.number().int().min(5).max(60).default(14),
});

export const generatedPracticeSentencesOutputSchema = z.object({
  detectedLessonTitle: z.string().trim().max(200).optional(),
  detectedSubject: z.string().trim().max(80).optional(),
  sentences: z.array(generatedPracticeSentenceItemSchema).min(1).max(24),
});

export type GeneratedPracticeSentenceItem = z.infer<
  typeof generatedPracticeSentenceItemSchema
>;

export interface PracticeSentencesGenerationResult {
  runtimeMode: "ai" | "demo";
  provider: string;
  model: string;
  detectedLessonTitle: string;
  detectedSubject: string;
  sentences: GeneratedPracticeSentenceItem[];
  notice?: string;
}

export const PRACTICE_SENTENCES_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["detectedLessonTitle", "detectedSubject", "sentences"],
  properties: {
    detectedLessonTitle: {
      type: "string",
      description: "Clean Vietnamese lesson title identified from the material.",
    },
    detectedSubject: {
      type: "string",
      description: "Subject name in Vietnamese (e.g., Tin học, Toán, Vật lí).",
    },
    sentences: {
      type: "array",
      minItems: 1,
      maxItems: 24,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "title",
          "level",
          "scenario",
          "teacherCueVietnamese",
          "sampleAnswerEnglish",
          "phoneticGuide",
          "keyTips",
          "estimatedSeconds",
        ],
        properties: {
          title: {
            type: "string",
            description:
              "Concise Vietnamese title describing what this speaking sentence is used for (4-12 words).",
          },
          level: {
            type: "string",
            enum: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
          },
          scenario: {
            type: "string",
            description:
              "Brief classroom moment in Vietnamese explaining when the teacher says this sentence.",
          },
          teacherCueVietnamese: {
            type: "string",
            description: "Accurate, natural Vietnamese translation of the sentence.",
          },
          sampleAnswerEnglish: {
            type: "string",
            description:
              "Natural, speakable classroom English sentence strictly grounded in the uploaded lesson content.",
          },
          phoneticGuide: {
            type: "string",
            description: "IPA phonetic transcription wrapped in slashes /.../.",
          },
          keyTips: {
            type: "array",
            minItems: 2,
            maxItems: 3,
            items: { type: "string" },
            description:
              "2-3 concise Vietnamese tips for pronunciation, word stress, linking, or classroom intonation.",
          },
          estimatedSeconds: {
            type: "integer",
            minimum: 6,
            maximum: 45,
          },
        },
      },
    },
  },
};

/**
 * Deterministic canonical hash for deduplicating shared practice sentences
 * (matches the SQL seed normalized_hash format).
 */
export function normalizePracticeSentenceHash(english: string): string {
  return english
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 240);
}

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function buildSystemPrompt(): string {
  return [
    "You are an expert CLIL/EMI English Speaking Coach for Vietnamese high school and secondary teachers.",
    "Your task is to analyze a teacher's uploaded lesson plan or teaching document and generate a structured set of spoken classroom English practice sentences.",
    "CRITICAL RULES:",
    "1. Ground EVERY sentence strictly in the actual lesson topic, activities, examples, and subject terminology present in the uploaded material. Never invent off-topic facts or wrong terminology.",
    "2. Respect the 4 difficulty tiers accurately:",
    "   - CORE: Short, essential classroom sentences (8-15 words), easy vocabulary, ideal for beginner teachers to greet, introduce the topic, or give simple directions right away.",
    "   - EXPANSION_1: Natural classroom explanations, Q&A prompts, and activity instructions (12-20 words).",
    "   - EXPANSION_2: Subject-specific terminology, explaining mechanisms, principles, or comparisons from the lesson (16-26 words).",
    "   - EXPANSION_3: Academic/professional summary, deep analysis, or seminar-style teaching statements (20-32 words).",
    "3. Every sentence must sound natural when spoken aloud in class — NOT robotic word-for-word translation.",
    "4. Provide accurate IPA in `phoneticGuide`, natural Vietnamese translation in `teacherCueVietnamese`, brief classroom situation in `scenario`, and 2-3 practical Vietnamese pronunciation/stress tips in `keyTips`.",
    "5. Do NOT create duplicate or near-duplicate English sentences.",
    "6. Output ONLY valid JSON matching the requested schema.",
  ].join("\n");
}

function buildUserPrompt(req: PracticeSentencesGenerateRequest): string {
  const uniqueLevels = Array.from(new Set(req.levels));
  const totalCount = uniqueLevels.length * req.countPerLevel;

  return [
    `Subject: ${req.subjectName}`,
    `Lesson title: ${req.lessonTitle}`,
    req.sourceFileName ? `Source file: ${req.sourceFileName}` : "",
    `Requested levels: ${uniqueLevels.join(", ")}`,
    `Exact count per level: ${req.countPerLevel} sentence(s) per level (Total: ${totalCount} distinct sentences).`,
    "",
    "--- UPLOADED LESSON PLAN / TEACHING MATERIAL ---",
    req.sourceText,
    "--- END OF MATERIAL ---",
    "",
    `Generate exactly ${req.countPerLevel} distinct practice sentence(s) for each level in [${uniqueLevels.join(", ")}].`,
  ]
    .filter(Boolean)
    .join("\n");
}

function extractKeyPhrasesFromSource(sourceText: string, lessonTitle: string): string[] {
  const lines = sourceText
    .split(/\r?\n/)
    .map((l) => l.replace(/^[#*\-•\d.)\s]+/, "").trim())
    .filter((l) => l.length >= 8 && l.length <= 120);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const line of [lessonTitle, ...lines]) {
    const clean = line.replace(/\s+/g, " ").trim();
    const key = clean.toLowerCase();
    if (clean.length >= 4 && !seen.has(key)) {
      seen.add(key);
      unique.push(clean);
    }
    if (unique.length >= 8) break;
  }
  return unique.length > 0 ? unique : [lessonTitle];
}

function runDemoPracticeSentenceGenerator(
  req: PracticeSentencesGenerateRequest
): PracticeSentencesGenerationResult {
  const phrases = extractKeyPhrasesFromSource(req.sourceText, req.lessonTitle);
  const mainTopic = req.lessonTitle.trim();
  const focusPoint = phrases[1] ?? mainTopic;
  const subPoint = phrases[2] ?? mainTopic;
  const uniqueLevels = Array.from(new Set(req.levels));

  const templatesByLevel: Record<LearningLevel, GeneratedPracticeSentenceItem[]> = {
    CORE: [
      {
        title: `Mở đầu bài học: ${mainTopic.slice(0, 55)}`,
        level: "CORE",
        scenario: `Bạn bắt đầu tiết dạy môn ${req.subjectName} và giới thiệu chủ đề "${mainTopic}" cho cả lớp.`,
        teacherCueVietnamese: `Chào cả lớp. Hôm nay chúng ta sẽ cùng học bài "${mainTopic}". Các em hãy mở vở ra nhé.`,
        sampleAnswerEnglish: `Good morning, class. Today we are going to learn about ${mainTopic}. Please open your notebooks.`,
        phoneticGuide:
          "/ɡʊd ˈmɔːrnɪŋ klæs. təˈdeɪ wiː ɑːr ˈɡoʊɪŋ tuː lɜːrn əˈbaʊt ðɪs ˈlesən. pliːz ˈoʊpən jʊr ˈnoʊtbʊks/",
        keyTips: [
          "Đọc chậm và rõ từng cụm từ, ngắt hơi nhẹ sau dấu chấm.",
          "Nhấn giọng vào tên chủ đề bài học để học sinh tập trung.",
        ],
        estimatedSeconds: 12,
      },
      {
        title: `Kiểm tra mức độ hiểu bài của học sinh`,
        level: "CORE",
        scenario: `Bạn vừa giới thiệu ý chính "${focusPoint.slice(0, 60)}" và hỏi xem học sinh có theo kịp không.`,
        teacherCueVietnamese: `Các em có hiểu điểm chính của bài "${mainTopic}" không? Hãy giơ tay nếu các em có câu hỏi nhé.`,
        sampleAnswerEnglish: `Do you understand the main idea of ${mainTopic}? Please raise your hand if you have a question.`,
        phoneticGuide:
          "/duː juː ˌʌndərˈstænd ðə meɪn aɪˈdiːə? pliːz reɪz jʊr hænd ɪf juː hæv ə ˈkwestʃən/",
        keyTips: [
          "Lên giọng nhẹ ở cuối câu hỏi Yes/No ('...idea?').",
          "Đọc rõ cụm 'raise your hand' và 'question'.",
        ],
        estimatedSeconds: 11,
      },
      {
        title: `Hướng dẫn làm việc nhóm theo tài liệu`,
        level: "CORE",
        scenario: `Bạn chia học sinh thành từng cặp để thảo luận nội dung bài "${mainTopic}".`,
        teacherCueVietnamese: `Bây giờ các em hãy làm việc theo cặp trong ba phút và thảo luận ví dụ đầu tiên trên bảng.`,
        sampleAnswerEnglish: `Now, please work in pairs for three minutes and discuss the first example on the board about ${mainTopic}.`,
        phoneticGuide:
          "/naʊ, pliːz wɜːrk ɪn perz fɔːr θriː ˈmɪnɪts ænd dɪˈskʌs ðə fɜːrst ɪɡˈzæmpəl ɒn ðə bɔːrd/",
        keyTips: [
          "Nhấn vào từ chỉ hành động 'work in pairs' và 'three minutes'.",
          "Giữ giọng thân thiện, rõ ràng để học sinh dễ làm theo.",
        ],
        estimatedSeconds: 12,
      },
    ],
    EXPANSION_1: [
      {
        title: `Giải thích trọng tâm: ${focusPoint.slice(0, 50)}`,
        level: "EXPANSION_1",
        scenario: `Bạn trình bày kiến thức trọng tâm của bài "${mainTopic}" trên bảng hoặc slide.`,
        teacherCueVietnamese: `Hãy cùng xem điểm quan trọng nhất trong bài "${mainTopic}": phần này giúp các em giải quyết bài tập thực tế dễ dàng hơn.`,
        sampleAnswerEnglish: `Let's look closely at the key concept of ${mainTopic}, because it helps you solve practical exercises more easily.`,
        phoneticGuide:
          "/lets lʊk ˈkloʊsli æt ðə kiː ˈkɒnsept, bɪˈkɒz ɪt helps juː sɒlv ˈpræktɪkəl ˈeksərsaɪzɪz mɔːr ˈiːzəli/",
        keyTips: [
          "Ngắt nhịp nhẹ trước từ 'because' để câu trôi chảy.",
          "Phát âm rõ 'concept' (/ˈkɒnsept/) và 'practical' (/ˈpræktɪkəl/).",
        ],
        estimatedSeconds: 15,
      },
      {
        title: `Đặt câu hỏi gợi mở cho học sinh`,
        level: "EXPANSION_1",
        scenario: `Bạn mời học sinh liên hệ kiến thức bài "${mainTopic}" với ví dụ trong đời sống.`,
        teacherCueVietnamese: `Bạn nào có thể đưa ra một ví dụ thực tế liên quan đến "${mainTopic}" trong cuộc sống hằng ngày không?`,
        sampleAnswerEnglish: `Can anyone give a real-life example related to ${mainTopic} that we see in everyday life?`,
        phoneticGuide:
          "/kæn ˈeniwʌn ɡɪv ə rɪəl laɪf ɪɡˈzæmpəl rɪˈleɪtɪd tuː ðɪs ˈtɒpɪk ðæt wiː siː ɪn ˈevrideɪ laɪf/",
        keyTips: [
          "Nhấn nhẹ vào 'real-life example' và 'everyday life'.",
          "Ngừng 1–2 giây sau câu hỏi để tạo không gian cho học sinh suy nghĩ.",
        ],
        estimatedSeconds: 14,
      },
      {
        title: `Hướng dẫn học sinh quan sát nội dung tài liệu`,
        level: "EXPANSION_1",
        scenario: `Bạn yêu cầu học sinh đọc mục "${subPoint.slice(0, 60)}" trong phiếu học tập hoặc sách giáo khoa.`,
        teacherCueVietnamese: `Các em hãy đọc kỹ đoạn tài liệu và gạch chân các từ khóa quan trọng của bài "${mainTopic}".`,
        sampleAnswerEnglish: `Please read the lesson handout carefully and underline the most important keywords about ${mainTopic}.`,
        phoneticGuide:
          "/pliːz riːd ðə ˈlesən ˈhændaʊt ˈkerfəli ænd ˌʌndərˈlaɪn ðə moʊst ɪmˈpɔːrtənt ˈkiːwɜːrdz/",
        keyTips: [
          "Chú ý trọng âm từ 'underline' (un-der-LINE) và 'important' (im-POR-tant).",
          "Đọc rõ âm cuối /z/ của 'keywords'.",
        ],
        estimatedSeconds: 14,
      },
    ],
    EXPANSION_2: [
      {
        title: `Phân tích nguyên lý chuyên môn của bài học`,
        level: "EXPANSION_2",
        scenario: `Bạn giải thích sâu hơn mối liên hệ giữa các khái niệm trong bài "${mainTopic}" môn ${req.subjectName}.`,
        teacherCueVietnamese: `Để hiểu rõ bản chất của "${mainTopic}", chúng ta cần phân tích cách các thành phần cốt lõi phối hợp và tác động lẫn nhau.`,
        sampleAnswerEnglish: `To understand the core principle of ${mainTopic}, we need to analyze how each component interacts and affects the overall result.`,
        phoneticGuide:
          "/tuː ˌʌndərˈstænd ðə kɔːr ˈprɪnsəpəl, wiː niːd tuː ˈænəlaɪz haʊ iːtʃ kəmˈpoʊnənt ˌɪntərˈækts/",
        keyTips: [
          "Nhấn rõ các động từ học thuật 'analyze' (/ˈænəlaɪz/) và 'interacts'.",
          "Chia câu làm 2 nhịp lấy hơi tại dấu phẩy để giữ hơi đều.",
        ],
        estimatedSeconds: 18,
      },
      {
        title: `So sánh và nhấn mạnh lỗi thường gặp`,
        level: "EXPANSION_2",
        scenario: `Bạn lưu ý học sinh tránh nhầm lẫn khi làm bài thực hành về "${mainTopic}".`,
        teacherCueVietnamese: `Một lỗi phổ biến khi áp dụng "${mainTopic}" là bỏ qua bước kiểm tra điều kiện ban đầu trước khi đưa ra kết luận.`,
        sampleAnswerEnglish: `A common mistake when applying ${mainTopic} is skipping the initial verification step before drawing a final conclusion.`,
        phoneticGuide:
          "/ə ˈkɒmən mɪˈsteɪk wen əˈplaɪɪŋ ðɪs ˈkɒnsept ɪz ˈskɪpɪŋ ði ɪˈnɪʃəl ˌverɪfɪˈkeɪʃən step/",
        keyTips: [
          "Đọc rõ 'verification' (ve-ri-fi-CA-tion) và 'conclusion' (con-CLU-sion).",
          "Giảm tốc độ nhẹ ở cụm 'before drawing a final conclusion'.",
        ],
        estimatedSeconds: 17,
      },
      {
        title: `Liên hệ thực tiễn ứng dụng chuyên ngành`,
        level: "EXPANSION_2",
        scenario: `Bạn giới thiệu ứng dụng thực tế của "${mainTopic}" trong học tập và công việc.`,
        teacherCueVietnamese: `Trong thực tế, kiến thức về "${mainTopic}" giúp giải quyết các bài toán phức tạp một cách chính xác và có hệ thống hơn.`,
        sampleAnswerEnglish: `In practice, mastering ${mainTopic} enables learners to approach complex problems accurately and systematically.`,
        phoneticGuide:
          "/ɪn ˈpræktɪs, ˈmæstərɪŋ ðɪs ˈtɒpɪk ɪˈneɪbəlz ˈlɜːrnərz tuː əˈproʊtʃ ˈkɒmpleks ˈprɒbləmz/",
        keyTips: [
          "Nhấn rõ trọng âm của 'accurately' và 'systematically'.",
          "Tách nhịp nhẹ sau 'In practice,' để tạo phong thái tự tin.",
        ],
        estimatedSeconds: 16,
      },
    ],
    EXPANSION_3: [
      {
        title: `Tổng kết tiết học theo chuẩn học thuật`,
        level: "EXPANSION_3",
        scenario: `Bạn tổng kết tiết học "${mainTopic}" hoặc chia sẻ mục tiêu năng lực với đồng nghiệp dự giờ.`,
        teacherCueVietnamese: `Thông qua các hoạt động phân tích và thực hành về "${mainTopic}", học sinh không chỉ nắm vững lý thuyết mà còn phát triển tư duy phản biện và khả năng vận dụng thực tiễn.`,
        sampleAnswerEnglish: `Through structured inquiry and hands-on activities on ${mainTopic}, students not only master the theoretical foundation but also strengthen critical thinking and real-world application.`,
        phoneticGuide:
          "/θruː ˈstrʌktʃərd ɪnˈkwaɪəri ænd hændz ɒn ækˈtɪvətiz, ˈstuːdənts nɒt ˈoʊnli ˈmæstər ðə ˌθɪəˈretɪkəl faʊnˈdeɪʃən/",
        keyTips: [
          "Giữ nhịp độ điềm tĩnh, nhấn cặp liên từ 'not only ... but also ...'.",
          "Ngắt hơi nhẹ sau dấu phẩy và trước 'but also' để diễn đạt mạch lạc.",
        ],
        estimatedSeconds: 22,
      },
      {
        title: `Đặt câu hỏi thảo luận chuyên sâu cuối giờ`,
        level: "EXPANSION_3",
        scenario: `Bạn tổ chức thảo luận mở rộng hoặc giao nhiệm vụ dự án nhỏ sau bài "${mainTopic}".`,
        teacherCueVietnamese: `Dựa trên các bằng chứng chúng ta vừa thảo luận về "${mainTopic}", các em sẽ đề xuất giải pháp nào để tối ưu hiệu quả trong bối cảnh thực tế?`,
        sampleAnswerEnglish: `Based on the evidence we have examined regarding ${mainTopic}, what improvements would you propose to optimize effectiveness in an authentic context?`,
        phoneticGuide:
          "/beɪst ɒn ði ˈevɪdəns wiː hæv ɪɡˈzæmɪnd, wɒt ɪmˈpruːvmənts wʊd juː prəˈpoʊz tuː ˈɒptɪmaɪz ɪˈfektɪvnəs/",
        keyTips: [
          "Phát âm rõ 'examined' (/ɪɡˈzæmɪnd/) và 'optimize' (/ˈɒptɪmaɪz/).",
          "Xuống giọng tự tin ở cuối câu hỏi Wh-question.",
        ],
        estimatedSeconds: 21,
      },
      {
        title: `Giao nhiệm vụ nghiên cứu mở rộng về nhà`,
        level: "EXPANSION_3",
        scenario: `Bạn kết thúc tiết học và hướng dẫn học sinh chuẩn bị bài trình bày cho tiết sau.`,
        teacherCueVietnamese: `Về nhà, mỗi nhóm hãy chuẩn bị một bài trình bày ngắn tổng hợp các phát hiện quan trọng nhất về "${mainTopic}" kèm ví dụ minh họa cụ thể.`,
        sampleAnswerEnglish: `For homework, each group should prepare a concise presentation synthesizing the key findings of ${mainTopic} supported by concrete illustrative examples.`,
        phoneticGuide:
          "/fɔːr ˈhoʊmwɜːrk, iːtʃ ɡruːp ʃʊd prɪˈper ə kənˈsaɪs ˌprezənˈteɪʃən ˈsɪnθəsaɪzɪŋ ðə kiː ˈfaɪndɪŋz/",
        keyTips: [
          "Đọc rõ 'concise' (/kənˈsaɪs/) và 'synthesizing' (/ˈsɪnθəsaɪzɪŋ/).",
          "Giữ nhịp chậm và rõ ràng khi giao bài tập về nhà.",
        ],
        estimatedSeconds: 20,
      },
    ],
  };

  const sentences: GeneratedPracticeSentenceItem[] = [];
  for (const lvl of uniqueLevels) {
    const pool = templatesByLevel[lvl];
    for (let i = 0; i < Math.min(req.countPerLevel, pool.length); i++) {
      sentences.push(pool[i]);
    }
  }

  return {
    runtimeMode: "demo",
    provider: "demo",
    model: "demo-practice-sentence-generator",
    detectedLessonTitle: mainTopic,
    detectedSubject: req.subjectName,
    sentences,
    notice:
      "Chưa cấu hình AI API key trên server — đang tạo bộ câu mẫu minh họa từ tiêu đề & nội dung tài liệu ở Chế độ Demo.",
  };
}

export async function generatePracticeSentencesFromMaterial(
  req: PracticeSentencesGenerateRequest
): Promise<PracticeSentencesGenerationResult> {
  const cfg = getAiRuntimeConfig();

  if (!cfg.configured) {
    return runDemoPracticeSentenceGenerator(req);
  }

  const adapter =
    cfg.provider === "openai"
      ? new OpenAiCompatibleProviderAdapter(
          cfg.apiKey,
          cfg.model,
          cfg.baseUrl ?? "https://api.openai.com/v1"
        )
      : new GeminiProviderAdapter(cfg.apiKey, cfg.model);

  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(req);

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const rawText = await adapter.generateStructuredJson({
        systemPrompt,
        userPrompt:
          attempt === 1
            ? userPrompt
            : `${userPrompt}\n\nIMPORTANT: Return ONLY valid JSON strictly matching the schema.`,
        jsonSchema: PRACTICE_SENTENCES_JSON_SCHEMA,
      });

      const parsedJson = JSON.parse(stripJsonFences(rawText)) as unknown;
      const validated =
        generatedPracticeSentencesOutputSchema.parse(parsedJson);

      // Deduplicate by normalized English text
      const seenHashes = new Set<string>();
      const uniqueSentences: GeneratedPracticeSentenceItem[] = [];
      for (const item of validated.sentences) {
        const hash = normalizePracticeSentenceHash(item.sampleAnswerEnglish);
        if (!hash || seenHashes.has(hash)) continue;
        seenHashes.add(hash);
        uniqueSentences.push(item);
      }

      if (uniqueSentences.length === 0) {
        throw new Error("AI không trả về câu mẫu hợp lệ nào.");
      }

      return {
        runtimeMode: "ai",
        provider: adapter.name,
        model: adapter.model,
        detectedLessonTitle:
          validated.detectedLessonTitle?.trim() || req.lessonTitle,
        detectedSubject: validated.detectedSubject?.trim() || req.subjectName,
        sentences: uniqueSentences,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Không thể tạo hệ thống câu mẫu từ tài liệu bằng AI.");
}
