import { evaluateEnglishAttempt } from "@/components/learning/room/learning-helpers";
import { detectVietnameseSpeakingInput } from "@/lib/ai/speaking/prompts";
import type { SpeakingRespondRequest } from "@/lib/ai/speaking/schemas";
import type {
  PronunciationAssessment,
  SpeakingAiFeedback,
  SpeakingDifficulty,
} from "@/types";

export interface SpeakingTurnResult {
  aiReply: string;
  speakerLabel: string;
  vietnameseHelper: string;
  suggestedSpeed: number;
  isVietnameseHelpTurn?: boolean;
  repeatTargetEnglish?: string;
  feedback: SpeakingAiFeedback;
}

function isBeginnerLevel(difficulty: SpeakingDifficulty): boolean {
  return difficulty === "beginner" || difficulty === "A1";
}

function cleanSentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.?!]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

/**
 * Computes transparent, honest speech-delivery observations from transcript & duration.
 * Explicitly states that standard Speech-to-Text cannot guarantee 100% acoustic phoneme scoring.
 */
export function buildHonestPronunciationAssessment(
  req: SpeakingRespondRequest
): PronunciationAssessment {
  const words = req.userMessage
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const wordCount = words.length;
  const hasVoiceDuration =
    req.inputMethod === "voice" && req.durationSeconds > 0;
  const wpm = hasVoiceDuration
    ? Math.round((wordCount / Math.max(1, req.durationSeconds)) * 60)
    : null;

  let matchScore: number | null = null;
  if (req.targetSentence && req.targetSentence.trim()) {
    matchScore = evaluateEnglishAttempt(
      req.userMessage,
      req.targetSentence
    ).score;
  }

  const keyStressWords = Array.from(
    new Set(
      [
        ...req.lessonKeywords,
        ...words
          .map((w) => w.replace(/[^a-zA-Z-]/g, ""))
          .filter((w) => w.length >= 6),
      ].slice(0, 4)
    )
  );

  let fluencyScore: number | null = null;
  let fluencyNote =
    "Bạn nhập bằng văn bản — hãy thử bật Micro để hệ thống đo tốc độ nói (từ/phút) và ngắt nhịp.";
  if (wpm !== null) {
    if (wpm >= 85 && wpm <= 155) {
      fluencyScore = 88;
      fluencyNote = `Tốc độ nói khoảng ${wpm} từ/phút — nhịp độ rõ ràng, rất phù hợp khi giảng bài trên lớp.`;
    } else if (wpm < 85) {
      fluencyScore = 76;
      fluencyNote = `Tốc độ khoảng ${wpm} từ/phút (hơi chậm, tốt cho luyện phát âm rõ chữ). Khi quen câu, bạn có thể tăng nhẹ nhịp nói.`;
    } else {
      fluencyScore = 78;
      fluencyNote = `Tốc độ khoảng ${wpm} từ/phút (khá nhanh). Trên lớp, bạn nên nói chậm lại khoảng 10–15% để học sinh dễ nghe.`;
    }
  }

  const intelligibilityScore =
    matchScore !== null
      ? matchScore
      : req.inputMethod === "voice"
        ? Math.min(92, Math.max(68, 70 + Math.min(wordCount, 12) * 2))
        : null;

  const pronunciationScore =
    req.inputMethod === "voice"
      ? intelligibilityScore !== null
        ? Math.max(65, Math.min(92, intelligibilityScore))
        : 78
      : null;

  const pauseNote =
    wordCount >= 12
      ? "Câu khá dài — nên ngắt hơi nhẹ ở dấu phẩy hoặc trước các từ nối (and, because, when) để giọng giảng tự nhiên hơn."
      : "Độ dài câu gọn gàng, chỉ cần dừng nhẹ cuối câu và giữ âm cuối rõ ràng.";

  return {
    isEstimatedFromSttOnly: true,
    disclaimer:
      "Lưu ý trung thực: Chỉ số phát âm hiện được ước lượng dựa trên văn bản nhận diện Speech-to-Text và thời lượng ghi âm — không thay thế hệ thống chấm âm vị (phoneme) chuyên sâu 100%.",
    pronunciation: {
      score: pronunciationScore,
      note:
        req.inputMethod === "voice"
          ? "Ước lượng dựa trên khả năng nhận diện chính xác từ tiếng Anh của Speech-to-Text."
          : "Chưa có dữ liệu giọng nói (đang nhập văn bản). Nhấn nút Micro để luyện phát âm.",
    },
    fluency: {
      score: fluencyScore,
      wordsPerMinute: wpm,
      note: fluencyNote,
    },
    intelligibility: {
      score: intelligibilityScore,
      note:
        intelligibilityScore !== null
          ? `Mức độ dễ hiểu qua nhận diện từ ước đạt ${intelligibilityScore}%.`
          : "Câu viết rõ ý; hãy thử đọc thành tiếng qua Micro để kiểm tra độ rõ ràng khi nói.",
    },
    stress: {
      keyWords: keyStressWords,
      note:
        keyStressWords.length > 0
          ? `Chú ý nhấn trọng âm rõ vào các từ khóa: ${keyStressWords.join(", ")}.`
          : "Nhấn nhẹ vào động từ chính và danh từ quan trọng trong câu.",
    },
    pauses: {
      note: pauseNote,
    },
  };
}

/**
 * Deterministic, context-aware Demo Mode engine when no AI API key is configured.
 * Inspects real user text for grammar, vocabulary, clarity, subject accuracy & crafts realistic replies.
 */
export function runDemoSpeakingEngine(
  req: SpeakingRespondRequest
): SpeakingTurnResult {
  const text = req.userMessage.trim();
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const beginner = isBeginnerLevel(req.difficulty);

  // 0. Vietnamese-to-English Live Rescue Turn (when teacher speaks Vietnamese because they are unsure how to say it in English)
  if (detectVietnameseSpeakingInput(text, req.spokenLanguage)) {
    let simpleEn = "I would like to share an idea about this topic.";
    let naturalEn =
      "I'd like to share a quick thought about this topic in my class.";
    let proEn =
      "I would like to highlight a key practical perspective related to this topic.";

    if (lower.includes("máy tính") || lower.includes("thực hành") || lower.includes("tin học")) {
      simpleEn = "My students really enjoy practicing on computers in class.";
      naturalEn =
        "My students really love doing hands-on practice on computers during our Computer Science lessons.";
      proEn =
        "My students demonstrate strong engagement whenever they participate in hands-on computing exercises.";
    } else if (lower.includes("học sinh") || lower.includes("lớp")) {
      simpleEn = "My students are very active and curious in class.";
      naturalEn =
        "My students are quite active and enjoy working together in pairs during class.";
      proEn =
        "My students actively engage in collaborative tasks and demonstrate strong curiosity throughout the lesson.";
    } else if (lower.includes("hệ điều hành") || lower.includes("windows") || lower.includes("mac")) {
      simpleEn = "We use Windows computers in our school computer lab.";
      naturalEn =
        "In our school computer lab, we mainly use Windows computers for practical lessons.";
      proEn =
        "Our school's computer laboratory primarily runs on the Windows operating system to support hands-on instruction.";
    } else if (lower.includes("cảm ơn") || lower.includes("chào")) {
      simpleEn = "Hello! Thank you very much for talking with me today.";
      naturalEn = "Hello! It is great to talk with you today — thank you for your time.";
      proEn =
        "Hello, thank you very much for taking the time to discuss this topic with me today.";
    } else if (lower.includes("giới thiệu") || lower.includes("bài học") || lower.includes("giáo án")) {
      simpleEn = "Today I want to introduce this lesson to my students clearly.";
      naturalEn =
        "Today I'd like to introduce the main ideas of this lesson clearly to my students.";
      proEn =
        "Today I aim to present the core objectives and practical applications of this lesson clearly.";
    }

    const target = beginner ? simpleEn : naturalEn;
    return {
      aiReply: `Try saying: "${target}"`,
      speakerLabel: "AI Bilingual Coach (Gợi ý nói lại)",
      vietnameseHelper: `Mình đã hiểu ý bạn ("${text}"). Bạn có thể nói câu này bằng tiếng Anh là: "${target}" — Hãy nghe mẫu và đọc lại câu tiếng Anh này ngay bây giờ nhé!`,
      suggestedSpeed: beginner ? 0.75 : 0.88,
      isVietnameseHelpTurn: true,
      repeatTargetEnglish: target,
      feedback: {
        grammar: {
          score: 85,
          summary:
            "AI đã chuyển ý tiếng Việt của bạn sang cấu trúc tiếng Anh tự nhiên để bạn tập nói lại.",
          issues: [],
          tips: [
            `Hãy đọc to lại câu gợi ý: "${target}" để tạo phản xạ nói tự nhiên.`,
          ],
        },
        vocabulary: {
          score: 85,
          summary:
            "Từ vựng được chọn ngắn gọn, dễ phát âm và đúng ngữ cảnh giao tiếp.",
          issues: [],
          tips: ["Bạn có thể chọn 1 trong 3 mức câu (Simple / Natural / Professional) bên dưới."],
        },
        naturalness: {
          score: 88,
          summary: "Cách diễn đạt tự nhiên, thân thiện cho giáo viên khi giao tiếp thực tế.",
          issues: [],
          tips: [],
        },
        clarity: {
          score: 90,
          summary: "Ý tiếng Việt của bạn rất rõ ràng — giờ chỉ cần lặp lại bản tiếng Anh!",
          issues: [],
          tips: [],
        },
        subjectAccuracy: {
          score: 90,
          summary: "Nội dung bám sát bối cảnh cuộc hội thoại hiện tại.",
          issues: [],
          tips: [],
        },
        suggestedAnswers: {
          simple: simpleEn,
          natural: naturalEn,
          professional: proEn,
        },
        pronunciation: buildHonestPronunciationAssessment(req),
        encouragementVi:
          "Rất thông minh khi dùng tiếng Việt để hỏi ngay khi bí từ! Giờ bạn chỉ cần đọc lại câu tiếng Anh mẫu ở trên, AI sẽ nghe và tiếp tục hội thoại nhé.",
        vietnameseExplanation: `Ý bạn vừa nói: "${text}" → Câu tiếng Anh gợi ý: "${target}". (Đang chạy Chế độ Demo; khi có AI API key trên server, AI sẽ dịch sát từng chữ theo đúng ý tiếng Việt bất kỳ bạn nói.)`,
      },
    };
  }

  // 1. Real heuristic Grammar analysis
  const grammarIssues: string[] = [];
  const grammarTips: string[] = [];
  let fixedText = cleanSentence(text);

  if (/\ba\s+(operating|algorithm|object|output|example|axis|equation|internet)/i.test(text)) {
    grammarIssues.push(
      'Dùng mạo từ "an" thay cho "a" trước danh từ bắt đầu bằng nguyên âm (ví dụ: "an operating system", "an example").'
    );
    fixedText = fixedText.replace(
      /\ba\s+(operating|algorithm|object|output|example|axis|equation|internet)/gi,
      "an $1"
    );
  }
  if (/\b(it|he|she|a loop|an operating system)\s+(connect|repeat|manage|help|move|control)\b/i.test(text)) {
    grammarIssues.push(
      "Động từ ở thì hiện tại đơn đi với chủ ngữ số ít cần thêm -s/-es (ví dụ: connects, manages, helps, repeats)."
    );
  }
  if (/\btoday we learning\b/i.test(text)) {
    grammarIssues.push(
      'Thiếu động từ to be "are" — viết đúng là "Today we are learning..." hoặc "Today we learn...".'
    );
    fixedText = fixedText.replace(/today we learning/gi, "Today we are learning");
  }
  if (words.length < 4) {
    grammarTips.push(
      "Bạn đã trả lời đúng hướng! Hãy thử mở rộng thành câu đủ Chủ ngữ + Động từ + Tân ngữ (khoảng 6–10 từ)."
    );
  } else if (grammarIssues.length === 0) {
    grammarTips.push(
      "Cấu trúc câu cơ bản rõ ràng, đúng trật tự tiếng Anh. Tiếp tục giữ cách diễn đạt ngắn gọn này!"
    );
  }

  const grammarScore = Math.max(
    62,
    Math.min(96, 92 - grammarIssues.length * 14 - (words.length < 4 ? 10 : 0))
  );

  // 2. Vocabulary & Subject Accuracy analysis
  const matchedKeywords = req.lessonKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );
  const missingKeywords = req.lessonKeywords
    .filter((kw) => !lower.includes(kw.toLowerCase()))
    .slice(0, 3);

  const vocabScore =
    words.length < 4
      ? 72
      : matchedKeywords.length > 0
        ? Math.min(95, 82 + matchedKeywords.length * 5)
        : 80;

  const vocabIssues =
    missingKeywords.length > 0
      ? [
          `Bạn có thể chèn thêm thuật ngữ trọng tâm của bài như: ${missingKeywords.join(", ")}.`,
        ]
      : [];

  const subjectScore =
    req.lessonKeywords.length === 0
      ? 86
      : matchedKeywords.length > 0
        ? Math.min(96, 80 + matchedKeywords.length * 7)
        : 74;

  const subjectIssues =
    req.lessonKeywords.length > 0 && matchedKeywords.length === 0
      ? [
          `Nội dung trả lời còn chung chung — hãy nhắc trực tiếp khái niệm bài "${req.lessonTitle ?? req.topic}" (ví dụ: ${req.lessonKeywords.slice(0, 2).join(", ")}).`,
        ]
      : [];

  // 3. Naturalness & Clarity
  const naturalnessScore =
    words.length >= 6 && grammarIssues.length === 0 ? 88 : 78;
  const clarityScore = words.length >= 4 ? 87 : 74;

  // 4. Suggested Answers in 3 levels (Simple / Natural / Professional)
  const suggestedAnswers = buildThreeLevelSuggestions(req, fixedText);

  // 5. Mode-specific AI Reply (short, 1 question, adapted to beginner/level)
  const turn = buildContextualReply(req, beginner, matchedKeywords);

  const feedback: SpeakingAiFeedback = {
    grammar: {
      score: grammarScore,
      summary:
        grammarIssues.length === 0
          ? "Ngữ pháp ổn định, không có lỗi lớn ảnh hưởng đến ý nghĩa."
          : `Phát hiện ${grammarIssues.length} điểm ngữ pháp nhỏ cần chỉnh nhẹ để câu chuẩn hơn.`,
      issues: grammarIssues,
      tips: grammarTips,
    },
    vocabulary: {
      score: vocabScore,
      summary:
        matchedKeywords.length > 0
          ? `Bạn đã dùng tốt thuật ngữ chuyên môn: ${matchedKeywords.join(", ")}.`
          : "Từ vựng dễ hiểu, phù hợp giao tiếp cơ bản trên lớp.",
      issues: vocabIssues,
      tips: [
        missingKeywords.length > 0
          ? `Thử bổ sung từ khóa "${missingKeywords[0]}" ở lượt nói tiếp theo.`
          : "Kết hợp động từ đơn giản (help, connect, explain, show) với danh từ chuyên ngành.",
      ],
    },
    naturalness: {
      score: naturalnessScore,
      summary:
        naturalnessScore >= 85
          ? "Cách diễn đạt khá tự nhiên, phù hợp ngôn ngữ lớp học."
          : "Ý đã rõ, có thể điều chỉnh cụm từ ngắn gọn hơn để nghe tự nhiên như giáo viên bản ngữ.",
      issues: [],
      tips: [
        "Xem mẫu câu mức 'Natural' bên dưới và bấm nghe mẫu để luyện ngữ điệu.",
      ],
    },
    clarity: {
      score: clarityScore,
      summary:
        words.length >= 5
          ? "Ý chính rõ ràng, học sinh có thể hiểu nhanh ngay khi nghe."
          : "Câu trả lời còn hơi ngắn — thêm 1 ý giải thích hoặc ví dụ sẽ dễ hiểu hơn.",
      issues: [],
      tips: ["Nên tách thành 1–2 câu ngắn thay vì ghép quá nhiều mệnh đề."],
    },
    subjectAccuracy: {
      score: subjectScore,
      summary:
        subjectIssues.length === 0
          ? `Nội dung phù hợp với chuyên môn ${req.subjectName ?? "giảng dạy"}.`
          : "Cần bổ sung thêm ý chuyên môn trọng tâm của bài học.",
      issues: subjectIssues,
      tips: [
        req.teachingTask
          ? `Bám sát nhiệm vụ: "${req.teachingTask}".`
          : "Nêu rõ khái niệm cốt lõi kèm 1 ví dụ gần gũi với học sinh.",
      ],
    },
    suggestedAnswers,
    pronunciation: buildHonestPronunciationAssessment(req),
    encouragementVi: beginner
      ? "Bạn làm rất tốt vì đã mạnh dạn trả lời bằng tiếng Anh! Cứ nói từng câu ngắn như vậy, mỗi ngày một chút sẽ tiến bộ rất nhanh."
      : "Phần trình bày mạch lạc và tự tin! Hãy thử đọc lại theo câu gợi ý mức Natural hoặc Professional để nâng độ tự nhiên.",
    vietnameseExplanation:
      grammarIssues.length > 0
        ? `Mẹo nhanh: ${grammarIssues[0]} Bạn có thể bấm nghe câu mẫu mức Simple để đọc theo chậm rãi.`
        : `Ý của bạn đã rất rõ. Bạn có thể tham khảo 3 mức câu gợi ý bên dưới để chọn câu phù hợp nhất với trình độ lớp mình đang dạy.`,
  };

  return {
    aiReply: turn.aiReply,
    speakerLabel: turn.speakerLabel,
    vietnameseHelper: turn.vietnameseHelper,
    suggestedSpeed: beginner ? 0.75 : 0.92,
    feedback,
  };
}

function buildThreeLevelSuggestions(
  req: SpeakingRespondRequest,
  fixedUserText: string
): { simple: string; natural: string; professional: string } {
  const lower = `${req.lessonTitle ?? ""} ${req.topic} ${req.userMessage}`.toLowerCase();

  if (req.targetSentence && req.mode === "practice-sentences") {
    return {
      simple: req.targetSentence,
      natural: `Class, ${req.targetSentence.charAt(0).toLowerCase()}${req.targetSentence.slice(1)}`,
      professional: `In today's session, let's focus closely on this concept: ${req.targetSentence}`,
    };
  }

  if (lower.includes("operating system") || lower.includes("hệ điều hành")) {
    return {
      simple: "An operating system connects the user with computer hardware.",
      natural:
        "An operating system manages computer hardware and helps you run apps easily.",
      professional:
        "An operating system serves as the core interface between hardware resources and user applications, coordinating memory, files, and input/output devices.",
    };
  }

  if (lower.includes("loop") || lower.includes("vòng lặp") || lower.includes("python")) {
    return {
      simple: "A loop repeats the same action many times.",
      natural:
        "We use a loop in Python when we want the computer to repeat a task automatically.",
      professional:
        "Iterative control structures such as for and while loops allow programs to execute repetitive operations efficiently until a stopping condition is met.",
    };
  }

  if (lower.includes("parabola") || lower.includes("quadratic") || lower.includes("parabol")) {
    return {
      simple: "This curve is a parabola, and this point is its vertex.",
      natural:
        "Look at the graph: this U-shaped curve is a parabola, and its lowest point is the vertex.",
      professional:
        "The graph of a quadratic function forms a parabola whose vertex and axis of symmetry determine its turning point and orientation.",
    };
  }

  if (lower.includes("force") || lower.includes("newton") || lower.includes("lực")) {
    return {
      simple: "Force can move an object or stop it.",
      natural:
        "When we apply a stronger force, the object speeds up faster.",
      professional:
        "According to Newton's second law, an object's acceleration is directly proportional to the net force acting on it and inversely proportional to its mass.",
    };
  }

  if (req.bilingualReferenceEn && req.bilingualReferenceEn.trim()) {
    const firstCue = req.bilingualClassroomCues?.[0]?.trim();
    const cleanRefSentences = req.bilingualReferenceEn
      .replace(/\|/g, " ")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/\s+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 12);
    const shortLead =
      firstCue || cleanRefSentences[0] || fixedUserText || "Today let's explore this part of the lesson together.";
    const naturalLead =
      cleanRefSentences.slice(0, 2).join(" ") ||
      `Now let's focus on ${req.bilingualSectionTitle || req.topic}: ${shortLead}`;
    return {
      simple: shortLead.length > 120 ? `${shortLead.slice(0, 117).trim()}...` : shortLead,
      natural: naturalLead.length > 190 ? `${naturalLead.slice(0, 187).trim()}...` : naturalLead,
      professional: `In this part of "${req.bilingualPlanTitle || req.lessonTitle || req.topic}", ${naturalLead.charAt(0).toLowerCase()}${naturalLead.slice(1)}`,
    };
  }

  const base = fixedUserText || "Today we learn a new topic together.";
  return {
    simple: base.length > 75 ? `${base.slice(0, 72).trim()}...` : base,
    natural: `Let's look at this together: ${base}`,
    professional: `To clarify this concept clearly for our class, ${base.charAt(0).toLowerCase()}${base.slice(1)}`,
  };
}

function buildContextualReply(
  req: SpeakingRespondRequest,
  beginner: boolean,
  matchedKeywords: string[]
): { aiReply: string; speakerLabel: string; vietnameseHelper: string } {
  const turnNumber = Math.floor(req.history.length / 2);
  const lower = `${req.userMessage} ${req.lessonTitle ?? ""} ${req.topic}`.toLowerCase();

  if (req.mode === "live-scenario") {
    const roleLabel = req.scenarioRole || "AI Roleplay Partner";
    const topicLabel = req.uploadedContentTitle || req.topic;
    if (req.remainingSeconds !== undefined && req.remainingSeconds <= 45) {
      return {
        aiReply: beginner
          ? `Thank you for this great conversation about "${topicLabel}"! You spoke very clearly today.`
          : `Thank you so much for this productive conversation on "${topicLabel}"! You communicated your ideas clearly and confidently.`,
        speakerLabel: roleLabel,
        vietnameseHelper:
          "Phiên giao tiếp theo thời lượng sắp kết thúc — bạn đã hoàn thành rất tốt phần giao tiếp trực tiếp hôm nay!",
      };
    }

    const liveTurns = [
      {
        en: beginner
          ? `That is very clear! What is the most important point about "${topicLabel}"?`
          : `Thank you for sharing that perspective on "${topicLabel}"! Could you tell me one practical example you would highlight next?`,
        vi: beginner
          ? `Bạn nói rất rõ! Theo bạn, điểm quan trọng nhất trong "${topicLabel}" là gì?`
          : `Cảm ơn chia sẻ rất rõ ràng về "${topicLabel}"! Bạn có thể nêu thêm một ví dụ thực tế liên quan đến nội dung này không?`,
      },
      {
        en: beginner
          ? `I understand! How do you apply this in your school?`
          : `That makes a lot of sense! What challenge do teachers or students usually face with this topic, and how do you handle it?`,
        vi: beginner
          ? "Mình hiểu rồi! Bạn thường áp dụng nội dung này ở trường như thế nào?"
          : "Rất hợp lý! Giáo viên hoặc học sinh thường gặp khó khăn nào ở chủ đề này và bạn xử lý ra sao?",
      },
      {
        en: beginner
          ? `Good idea! What should we do next in this situation?`
          : `Great point! To wrap up this part of "${topicLabel}", what key takeaway would you like everyone to remember?`,
        vi: beginner
          ? "Ý tưởng hay quá! Trong tình huống này mình nên làm bước tiếp theo là gì?"
          : `Ý rất hay! Để chốt lại phần này về "${topicLabel}", thông điệp cốt lõi bạn muốn nhấn mạnh là gì?`,
      },
    ];
    const pick = liveTurns[turnNumber % liveTurns.length];
    return {
      aiReply: pick.en,
      speakerLabel: roleLabel,
      vietnameseHelper: pick.vi,
    };
  }

  if (req.mode === "classroom-english") {
    if (lower.includes("operating system") || lower.includes("hệ điều hành")) {
      const studentTurns = [
        {
          en: "What does an operating system do, teacher?",
          vi: "Thưa thầy/cô, hệ điều hành làm nhiệm vụ gì ạ?",
        },
        {
          en: "Thank you, teacher! Is Windows or Android an operating system?",
          vi: "Em cảm ơn thầy/cô! Windows hay Android có phải hệ điều hành không ạ?",
        },
        {
          en: "I understand now! Can a computer work without an operating system?",
          vi: "Em hiểu rồi ạ! Máy tính có chạy được nếu không có hệ điều hành không ạ?",
        },
      ];
      const pick = studentTurns[turnNumber % studentTurns.length];
      return {
        aiReply: pick.en,
        speakerLabel: "AI Student (Học sinh)",
        vietnameseHelper: pick.vi,
      };
    }

    const genericStudentTurns = [
      {
        en: "Excuse me, teacher. Can you give us one simple example?",
        vi: "Thưa thầy/cô, thầy/cô có thể cho chúng em một ví dụ đơn giản được không ạ?",
      },
      {
        en: "That makes sense! What should we do next, teacher?",
        vi: "Dễ hiểu quá ạ! Tiếp theo chúng em cần làm gì ạ?",
      },
      {
        en: "Teacher, why is this topic important in real life?",
        vi: "Thưa thầy/cô, vì sao chủ đề này quan trọng trong thực tế ạ?",
      },
    ];
    const pick = genericStudentTurns[turnNumber % genericStudentTurns.length];
    return {
      aiReply: pick.en,
      speakerLabel: "AI Student (Học sinh)",
      vietnameseHelper: pick.vi,
    };
  }

  if (req.mode === "teaching-practice") {
    if (req.bilingualSectionTitle) {
      return {
        aiReply: beginner
          ? `Well done, teacher! You explained "${req.bilingualSectionTitle}" clearly. What question would you ask students next?`
          : `Great delivery on "${req.bilingualSectionTitle}"! If a student asks for a quick example or clarification from this section of your lesson plan, how would you respond?`,
        speakerLabel: "AI Teaching Coach",
        vietnameseHelper: beginner
          ? `Rất tốt thầy/cô! Bạn đã tập giảng mục "${req.bilingualSectionTitle}" rất rõ. Tiếp theo bạn sẽ đặt câu hỏi ngắn nào cho học sinh?`
          : `Bạn đã bám sát mục "${req.bilingualSectionTitle}" trong giáo án song ngữ! Nếu học sinh hỏi thêm ví dụ hoặc chưa rõ một ý trong mục này, bạn sẽ giải thích lại bằng tiếng Anh thế nào?`,
      };
    }
    return {
      aiReply: beginner
        ? "Great job, teacher! Now, can you give one short example for your students?"
        : `Clear explanation! If a student asks for a real-life example of ${req.lessonTitle || req.topic}, how would you explain it in one or two sentences?`,
      speakerLabel: "AI Teaching Coach",
      vietnameseHelper: beginner
        ? "Rất tốt thầy/cô! Bây giờ thầy/cô hãy cho học sinh thêm 1 ví dụ thật ngắn nhé?"
        : "Giải thích rất rõ! Nếu học sinh hỏi một ví dụ thực tế của bài học này, bạn sẽ nói thế nào trong 1–2 câu?",
    };
  }

  if (req.mode === "practice-sentences") {
    return {
      aiReply: beginner
        ? "Nice try! Listen to the model once more. Ready to say it again?"
        : "Good delivery! Try saying the Natural version below with steady stress on the key terms.",
      speakerLabel: "AI Speaking Coach",
      vietnameseHelper: beginner
        ? "Thử sức rất tốt! Hãy nghe lại câu mẫu 1 lần và thử đọc lại chậm rãi nhé."
        : "Khá tốt! Bạn hãy thử đọc theo phiên bản 'Natural' bên dưới và nhấn trọng âm vào từ khóa nhé.",
    };
  }

  if (req.mode === "everyday-conversation") {
    const everydayTurns = [
      {
        en: beginner
          ? "Sounds good! What subject do you teach today?"
          : "That sounds great! How is your teaching schedule looking this week?",
        vi: beginner
          ? "Nghe hay quá! Hôm nay bạn dạy môn gì?"
          : "Nghe tuyệt đấy! Lịch giảng dạy tuần này của bạn thế nào?",
      },
      {
        en: beginner
          ? "Nice! Do your students enjoy this class?"
          : "Interesting! What part of your lesson do students usually enjoy the most?",
        vi: beginner
          ? "Hay quá! Học sinh của bạn có thích tiết học này không?"
          : "Thú vị thật! Phần nào trong bài giảng học sinh thường thích nhất?",
      },
    ];
    const pick = everydayTurns[turnNumber % everydayTurns.length];
    return {
      aiReply: pick.en,
      speakerLabel: "AI Partner",
      vietnameseHelper: pick.vi,
    };
  }

  if (req.mode === "subject-conversation") {
    const kw = matchedKeywords[0] ?? req.lessonKeywords[0] ?? req.topic;
    return {
      aiReply: beginner
        ? `Good point about ${kw}! How do you explain ${kw} simply?`
        : `Great insight on ${kw}! What common mistake do students make when learning about ${kw}?`,
      speakerLabel: "AI Colleague",
      vietnameseHelper: beginner
        ? `Ý hay về ${kw}! Bạn giải thích ${kw} đơn giản như thế nào?`
        : `Nhận xét rất hay về ${kw}! Học sinh thường hay mắc lỗi nào nhất khi học phần này?`,
    };
  }

  // free-conversation
  return {
    aiReply: beginner
      ? "I see! That is very interesting. Can you tell me one more thing about it?"
      : "Thanks for sharing that! What makes this topic especially meaningful to you?",
    speakerLabel: "AI Partner",
    vietnameseHelper: beginner
      ? "Mình hiểu rồi! Thú vị lắm. Bạn kể thêm một ý nhỏ nữa được không?"
      : "Cảm ơn bạn đã chia sẻ! Điều gì khiến chủ đề này đặc biệt ý nghĩa với bạn?",
  };
}
