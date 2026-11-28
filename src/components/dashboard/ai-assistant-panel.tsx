"use client";

import { useState } from "react";
import { Bot, Send, Sparkles, Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { speakEnglishText } from "@/lib/speech";
import type { AiAssistantReply } from "@/services/ai/types";

interface ChatMessage {
  id: string;
  sender: "teacher" | "ai";
  text: string;
  structured?: AiAssistantReply;
}

const QUICK_PROMPTS = [
  "Nói thế nào để mời học sinh mở máy tính?",
  "Giải thích ngắn khái niệm vòng lặp (CORE)",
  "Khen học sinh trả lời đúng bằng tiếng Anh",
];

function buildDemoAiReply(prompt: string): AiAssistantReply {
  const normalized = prompt.toLowerCase();

  if (normalized.includes("máy tính") || normalized.includes("mở")) {
    return {
      answerVietnamese:
        "Bạn có thể dùng câu mệnh lệnh lịch sự rất ngắn gọn, dễ nhớ cho học sinh:",
      suggestedEnglish: "Please turn on your computers and open Python.",
      phoneticHint: "/pliːz tɜːrn ɒn jʊr kəmˈpjuːtərz ænd ˈoʊpən ˈpaɪθɒn/",
      level: "CORE",
    };
  }

  if (normalized.includes("vòng lặp") || normalized.includes("loop")) {
    return {
      answerVietnamese:
        "Ở mức CORE, hãy giải thích vòng lặp bằng một câu thật ngắn gọn trước khi đi vào cú pháp:",
      suggestedEnglish: "A loop repeats the same action several times.",
      phoneticHint: "/ə luːp rɪˈpiːts ðə seɪm ˈækʃən ˈsevrəl taɪmz/",
      level: "CORE",
    };
  }

  if (normalized.includes("khen") || normalized.includes("đúng")) {
    return {
      answerVietnamese:
        "Câu khen ngắn, tự nhiên giúp lớp học tích cực hơn:",
      suggestedEnglish: "Well done! That is a very clear answer.",
      phoneticHint: "/wel dʌn! ðæt ɪz ə ˈveri klɪr ˈænsər/",
      level: "EXPANSION_1",
    };
  }

  return {
    answerVietnamese:
      "Gợi ý mẫu câu ngắn gọn bạn có thể nói ngay trên lớp (Chế độ phản hồi mẫu Giai đoạn 1 — API AI server-side sẽ kết nối ở giai đoạn sau):",
    suggestedEnglish: "Let's look at this example together step by step.",
    phoneticHint: "/lets lʊk æt ðɪs ɪɡˈzæmpl təˈɡeðər step baɪ step/",
    level: "CORE",
  };
}

export function AiAssistantPanel() {
  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      sender: "ai",
      text: "Chào cô Minh Anh! Hãy hỏi bất kỳ câu tiếng Anh nào bạn muốn dùng trong tiết học sắp tới.",
      structured: {
        answerVietnamese: "Ví dụ câu mở đầu nhẹ nhàng cho tiết Tin học hôm nay:",
        suggestedEnglish: "Good morning, class. Today we learn about loops in Python.",
        phoneticHint: "/ɡʊd ˈmɔːrnɪŋ klæs. təˈdeɪ wiː lɜːrn əˈbaʊt luːps ɪn ˈpaɪθɒn/",
        level: "CORE",
      },
    },
  ]);

  const handleSend = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    const teacherMsg: ChatMessage = {
      id: `teacher-${Date.now()}`,
      sender: "teacher",
      text: trimmed,
    };
    const aiReply = buildDemoAiReply(trimmed);
    const aiMsg: ChatMessage = {
      id: `ai-${Date.now() + 1}`,
      sender: "ai",
      text: aiReply.answerVietnamese,
      structured: aiReply,
    };

    setMessages((prev) => [...prev, teacherMsg, aiMsg]);
    setInputValue("");
  };

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>Trợ lý AI giảng dạy</CardTitle>
              <CardDescription>Hỏi nhanh mẫu câu tiếng Anh theo tình huống lớp học</CardDescription>
            </div>
          </div>
          <Badge variant="default" className="gap-1">
            <Sparkles className="h-3 w-3" />
            AI Demo
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-slate-200/70 bg-slate-50/70 p-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={
                msg.sender === "teacher"
                  ? "ml-auto max-w-[85%] rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm text-white"
                  : "max-w-[95%] rounded-xl border border-slate-200/80 bg-white p-3.5 text-sm text-slate-700"
              }
            >
              <p className="leading-relaxed">{msg.text}</p>
              {msg.structured ? (
                <div className="mt-2.5 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="core">{msg.structured.level}</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-blue-700 hover:bg-blue-100"
                      onClick={() => speakEnglishText(msg.structured!.suggestedEnglish, { rate: 0.9 })}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Nghe
                    </Button>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900">
                    {msg.structured.suggestedEnglish}
                  </p>
                  <p className="mt-0.5 text-xs text-blue-700">
                    {msg.structured.phoneticHint}
                  </p>
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(inputValue);
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Nhập tình huống cần nói tiếng Anh trên lớp..."
            aria-label="Hỏi trợ lý AI"
          />
          <Button type="submit" size="icon" aria-label="Gửi câu hỏi">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
