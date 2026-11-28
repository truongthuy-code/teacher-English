import type { SpeakingPrompt } from "@/types";

export const DEMO_SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: "speak-01",
    title: "Mở đầu bài học về vòng lặp Python",
    subjectId: "sub-informatics",
    subjectName: "Tin học",
    level: "CORE",
    scenario: "Bạn bước vào phòng máy và giới thiệu chủ đề tiết học cho học sinh lớp 10.",
    teacherCueVietnamese:
      "Chào lớp, hôm nay chúng ta sẽ học về vòng lặp trong Python. Các em hãy mở máy tính nhé.",
    sampleAnswerEnglish:
      "Good morning, class. Today we learn about loops in Python. Please turn on your computers.",
    phoneticGuide:
      "/ɡʊd ˈmɔːrnɪŋ klæs. təˈdeɪ wiː lɜːrn əˈbaʊt luːps ɪn ˈpaɪθɒn. pliːz tɜːrn ɒn jʊr kəmˈpjuːtərz/",
    keyTips: [
      "Đọc chậm, ngắt nhịp rõ sau mỗi dấu chấm.",
      "Chú ý âm cuối /s/ trong 'loops' và 'computers'.",
      "Nhấn nhẹ vào từ khóa 'loops' và 'Python'.",
    ],
    estimatedSeconds: 12,
  },
  {
    id: "speak-02",
    title: "Giải thích đỉnh Parabol trên bảng",
    subjectId: "sub-math",
    subjectName: "Toán",
    level: "EXPANSION_1",
    scenario: "Bạn vừa vẽ xong đồ thị hàm số bậc hai và chỉ vào điểm thấp nhất của đường cong.",
    teacherCueVietnamese:
      "Các em hãy nhìn lên bảng. Đường cong này là một parabol và đây là đỉnh của nó.",
    sampleAnswerEnglish:
      "Please look at the board. This curve is a parabola, and this point is its vertex.",
    phoneticGuide:
      "/pliːz lʊk æt ðə bɔːrd. ðɪs kɜːrv ɪz ə pəˈræbələ, ænd ðɪs pɔɪnt ɪz ɪts ˈvɜːrteks/",
    keyTips: [
      "Từ 'parabola' nhấn trọng âm vào âm tiết thứ hai: pa-RA-bo-la.",
      "Phát âm rõ 'vertex' (/ˈvɜːrteks/) ở cuối câu.",
    ],
    estimatedSeconds: 14,
  },
  {
    id: "speak-03",
    title: "Giải thích thí nghiệm lực và quán tính",
    subjectId: "sub-physics",
    subjectName: "Vật lí",
    level: "EXPANSION_2",
    scenario: "Bạn hướng dẫn học sinh quan sát xe trượt dừng lại do ma sát trên mặt bàn.",
    teacherCueVietnamese:
      "Khi không có lực đẩy nữa, vật chậm dần rồi dừng lại vì lực ma sát.",
    sampleAnswerEnglish:
      "When there is no more pushing force, the object slows down and stops because of friction.",
    phoneticGuide:
      "/wen ðer ɪz noʊ mɔːr ˈpʊʃɪŋ fɔːrs, ði ˈɒbdʒekt sloʊz daʊn ænd stɒps bɪˈkɒz əv ˈfrɪkʃən/",
    keyTips: [
      "Nối nhẹ 'slows down' và ngắt hơi trước 'because of friction'.",
      "Đọc rõ từ 'friction' (/ˈfrɪkʃən/ - ma sát).",
    ],
    estimatedSeconds: 16,
  },
  {
    id: "speak-04",
    title: "Trình bày tóm tắt tiết học chuyên đề",
    subjectId: "sub-informatics",
    subjectName: "Tin học",
    level: "EXPANSION_3",
    scenario: "Bạn phát biểu tổng kết một tiết dạy minh họa với đồng nghiệp quốc tế.",
    teacherCueVietnamese:
      "Qua bài tập thực hành hôm nay, học sinh hiểu cách chọn cấu trúc lặp phù hợp để mã nguồn rõ ràng hơn.",
    sampleAnswerEnglish:
      "Through today's hands-on practice, students understand how to choose an appropriate loop structure to keep their code clear and efficient.",
    phoneticGuide:
      "/θruː təˈdeɪz hændz ɒn ˈpræktɪs, ˈstuːdənts ˌʌndərˈstænd haʊ tuː tʃuːz ən əˈproʊpriət luːp ˈstrʌktʃər/",
    keyTips: [
      "Giữ tốc độ ổn định, nhấn vào 'hands-on practice' và 'clear and efficient'.",
      "Ngắt nhịp nhẹ sau dấu phẩy để lấy hơi tự nhiên.",
    ],
    estimatedSeconds: 20,
  },
];
