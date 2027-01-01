import type { SpeakingRespondRequest } from "@/lib/ai/speaking/schemas";

const VIETNAMESE_DIACRITIC_REGEX =
  /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i;

const VIETNAMESE_PHRASE_REGEX =
  /\b(toi muon|em muon|minh muon|khong biet noi|tieng anh la gi|hoc sinh|giao vien|bai hoc|giao an)\b/i;

export function detectVietnameseSpeakingInput(
  text: string,
  spokenLanguage?: "en" | "vi" | "auto"
): boolean {
  if (spokenLanguage === "vi") return true;
  if (spokenLanguage === "en") {
    // Still catch explicit Vietnamese diacritics if user typed Vietnamese
    return VIETNAMESE_DIACRITIC_REGEX.test(text);
  }
  return (
    VIETNAMESE_DIACRITIC_REGEX.test(text) || VIETNAMESE_PHRASE_REGEX.test(text)
  );
}

export function buildSpeakingSystemPrompt(req: SpeakingRespondRequest): string {
  const isBeginner = req.difficulty === "beginner" || req.difficulty === "A1";
  const isVietnameseHelp = detectVietnameseSpeakingInput(
    req.userMessage,
    req.spokenLanguage
  );

  const beginnerRules = isBeginner
    ? [
        "- The user is a BEGINNER (người mất gốc / A1). Use very short, clear sentences (6-12 words).",
        "- Set suggestedSpeed to 0.75 so audio plays slowly.",
        "- Avoid difficult or excessive new vocabulary.",
        "- Ask STRICTLY ONE simple question per turn and wait for their reply.",
        "- Always provide a warm, clear Vietnamese translation/explanation in vietnameseHelper and vietnameseExplanation.",
        "- Be deeply encouraging and gentle so the teacher never loses confidence.",
      ].join("\n")
    : [
        `- Adapt English complexity to CEFR level ${req.difficulty}.`,
        "- Keep replies concise (1-3 sentences max) and ask strictly ONE follow-up question per turn.",
        "- Set suggestedSpeed between 0.85 and 1.0.",
        "- Correct mistakes gently with clear Vietnamese notes when helpful.",
      ].join("\n");

  const modePersona =
    req.mode === "live-scenario"
      ? `PERSONA: You are roleplaying LIVE in a timed real-world conversation (${req.sessionDurationMinutes ?? 5} minutes) as "${req.scenarioRole || "International Colleague"}". Stay naturally in character, react directly to what the teacher just said, ground your questions and discussion strictly in the chosen scenario${req.uploadedContentText ? " and the uploaded document content provided below" : ""}, keep every turn crisp and conversational (1-3 sentences), and ask STRICTLY ONE engaging follow-up question per turn.${req.remainingSeconds !== undefined && req.remainingSeconds <= 45 ? " The session timer is almost finished (under 45 seconds left): give a warm, natural closing remark and praise the teacher's participation." : ""}`
      : req.mode === "classroom-english"
      ? 'PERSONA: You are an inquisitive, polite high-school student ("AI Student") in the teacher\'s classroom. Address them as "teacher". Ask one realistic student question about the lesson and react warmly to their explanation.'
      : req.mode === "teaching-practice"
        ? req.bilingualReferenceEn
          ? 'PERSONA: You are a supportive Bilingual Teaching Coach ("AI Teaching Coach"). The teacher is practicing teaching a specific section from their own saved bilingual lesson plan. Evaluate how clearly, naturally, and accurately they delivered the content of that exact section (checking key points and subject terminology against the provided lesson plan excerpt), praise what worked well, and ask ONE concise follow-up question a student in class might ask about this section.'
          : 'PERSONA: You are a supportive Bilingual Teaching Coach ("AI Teaching Coach"). Evaluate how clearly and accurately the teacher explained the assigned lesson task, then ask ONE brief follow-up question a student might ask.'
        : req.mode === "practice-sentences"
          ? 'PERSONA: You are a patient Pronunciation & Speaking Coach ("AI Coach"). Compare the teacher\'s spoken sentence with the target sentence, praise what went well, and encourage another natural try.'
          : req.mode === "subject-conversation"
            ? 'PERSONA: You are a friendly international colleague discussing the teacher\'s subject ("AI Colleague"). Keep the exchange practical and ask one focused subject question.'
            : req.mode === "everyday-conversation"
              ? 'PERSONA: You are a friendly colleague at school having an everyday English chat ("AI Partner"). Keep it relaxed and ask one natural follow-up question.'
              : 'PERSONA: You are a helpful English conversation partner ("AI Partner") chatting on the teacher\'s chosen topic. Ask one open, easy-to-answer question.';

  const vietnameseRescueRules = isVietnameseHelp
    ? [
        "VIETNAMESE-TO-ENGLISH LIVE RESCUE MODE (ACTIVE FOR THIS TURN):",
        "- The teacher spoke or typed in VIETNAMESE because they were unsure how to express this idea in English.",
        "- Set `isVietnameseHelpTurn` to `true`.",
        "- Translate their exact Vietnamese meaning into ONE clear, natural, easy-to-speak English sentence suited to their CEFR level and the current conversation context, and place ONLY that pure English sentence in `repeatTargetEnglish`.",
        "- Set `aiReply` to a warm, short English coaching cue containing the exact sentence so they can repeat it aloud right now (e.g., `Try saying: \"<repeatTargetEnglish>\"`). Do NOT move to a new topic yet — wait for them to repeat the English sentence on the next turn!",
        "- Set `vietnameseHelper` to a warm Vietnamese note explaining the phrasing and inviting them to repeat the English sentence aloud now.",
        "- Set `suggestedAnswers.simple`, `suggestedAnswers.natural`, and `suggestedAnswers.professional` to 3 English ways to express their exact Vietnamese idea.",
      ].join("\n")
    : [
        "- Set `isVietnameseHelpTurn` to `false` and `repeatTargetEnglish` to `\"\"`.",
      ].join("\n");

  return [
    "You are Teacher English AI — an encouraging English Speaking & Teaching Coach for Vietnamese school teachers.",
    modePersona,
    vietnameseRescueRules,
    "CONVERSATION BEHAVIOR RULES:",
    beginnerRules,
    "- Never speak too long. Never overwhelm the learner.",
    "- Feedback fields (grammar, vocabulary, naturalness, clarity, subjectAccuracy) must be written in clear Vietnamese.",
    "- suggestedAnswers MUST rewrite the teacher's message into 3 English levels: simple (short, easy CORE level), natural (everyday fluent classroom English), and professional (academic/presentation quality).",
    "- Return STRICT JSON matching the required schema only.",
  ].join("\n\n");
}

export function buildSpeakingUserPrompt(req: SpeakingRespondRequest): string {
  const historyText =
    req.history.length > 0
      ? req.history
          .slice(-8)
          .map((m) => `${m.role === "ai" ? "AI" : "Teacher"}: ${m.text}`)
          .join("\n")
      : "(Bắt đầu hội thoại)";

  return [
    `Mode: ${req.mode}`,
    `Difficulty: ${req.difficulty}`,
    `Topic: ${req.topic}`,
    req.subjectName ? `Subject: ${req.subjectName}` : "",
    req.lessonTitle ? `Lesson: ${req.lessonTitle}` : "",
    req.lessonKeywords.length > 0
      ? `Key subject terms: ${req.lessonKeywords.join(", ")}`
      : "",
    req.teachingTask ? `Assigned Teaching Task: ${req.teachingTask}` : "",
    req.bilingualPlanTitle
      ? `Saved Bilingual Lesson Plan: ${req.bilingualPlanTitle}`
      : "",
    req.bilingualSectionTitle
      ? `Selected Section to Rehearse: ${req.bilingualSectionTitle}`
      : "",
    req.bilingualReferenceVi
      ? `Lesson Plan Section (Vietnamese Source):\n${req.bilingualReferenceVi.slice(0, 1500)}`
      : "",
    req.bilingualReferenceEn
      ? `Lesson Plan Section (English Reference):\n${req.bilingualReferenceEn.slice(0, 1500)}`
      : "",
    req.bilingualClassroomCues && req.bilingualClassroomCues.length > 0
      ? `Suggested Classroom Cues for this section: ${req.bilingualClassroomCues.join(" | ")}`
      : "",
    req.scenarioRole ? `Live Scenario AI Role: ${req.scenarioRole}` : "",
    req.scenarioContext ? `Live Scenario Context: ${req.scenarioContext}` : "",
    req.sessionDurationMinutes
      ? `Timed Live Session: ${req.sessionDurationMinutes} minutes (remaining: ${req.remainingSeconds ?? req.sessionDurationMinutes * 60}s)`
      : "",
    req.uploadedContentTitle
      ? `Uploaded Source Material: ${req.uploadedContentTitle}`
      : "",
    req.uploadedContentText
      ? `Uploaded Content Excerpt (base your live conversation directly on this):\n"""\n${req.uploadedContentText.slice(0, 4_500)}\n"""`
      : "",
    req.targetSentence ? `Target Practice Sentence: ${req.targetSentence}` : "",
    `Conversation History:\n${historyText}`,
    `Teacher's latest response (${req.inputMethod}, ${req.durationSeconds}s, detectedLanguage=${
      detectVietnameseSpeakingInput(req.userMessage, req.spokenLanguage)
        ? "Vietnamese - help translate & let teacher repeat in English"
        : "English"
    }): "${req.userMessage}"`,
    "Generate the next concise AI turn and detailed, encouraging feedback JSON.",
  ]
    .filter(Boolean)
    .join("\n");
}
