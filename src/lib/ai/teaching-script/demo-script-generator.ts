import { evaluateEnglishAttempt } from "@/components/learning/room/learning-helpers";
import type {
  GenerateScriptRequest,
  TeachingCoachRequest,
} from "@/lib/ai/teaching-script/schemas";
import type {
  TeachingCoachFeedback,
  TeachingScriptLevel,
  TeachingScriptLine,
  TeachingScriptSectionId,
  TeachingSlideBlock,
} from "@/types";

interface SubjectKnowledgePack {
  topicEn: string;
  topicVi: string;
  warmUpQ: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  reviewLine: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  explain1: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  explain2: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  activity: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  checkQ: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  summaryLine: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  homeworkLine: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }>;
  vocab: { word: string; phonetic: string; meaning: string; partOfSpeech: string }[];
}

function resolveKnowledgePack(req: GenerateScriptRequest): SubjectKnowledgePack {
  const combined =
    `${req.lessonTitle} ${req.lessonEnglishTitle ?? ""} ${req.sourceText} ${req.keywords.join(" ")}`.toLowerCase();

  if (combined.includes("operating system") || combined.includes("hệ điều hành")) {
    return {
      topicEn: "Operating Systems",
      topicVi: "Hệ điều hành máy tính và thiết bị di động",
      warmUpQ: {
        LEVEL_1: {
          en: "What device do you use every day? A phone or a computer?",
          vi: "Hằng ngày các em dùng thiết bị gì? Điện thoại hay máy tính?",
          ipa: "/wɒt dɪˈvaɪs duː juː juːz ˈevri deɪ? ə foʊn ɔːr ə kəmˈpjuːtər/",
        },
        LEVEL_2: {
          en: "Before we start, which system runs on your phone — Android or iOS?",
          vi: "Trước khi bắt đầu, điện thoại các em đang chạy hệ thống nào — Android hay iOS?",
          ipa: "/bɪˈfɔːr wiː stɑːrt, wɪtʃ ˈsɪstəm rʌnz ɒn jʊr foʊn/",
        },
        LEVEL_3: {
          en: "Have you ever wondered how your computer starts apps right after you press power?",
          vi: "Các em đã bao giờ thắc mắc làm sao máy tính mở được ứng dụng ngay sau khi bấm nút nguồn chưa?",
          ipa: "/hæv juː ˈevər ˈwʌndərd haʊ jʊr kəmˈpjuːtər stɑːrts æps/",
        },
        LEVEL_4: {
          en: "To kick off today's lesson, think about what bridges your screen touches and the hardware inside your smartphone.",
          vi: "Để khởi động bài hôm nay, hãy nghĩ xem điều gì làm cầu nối giữa thao tác chạm màn hình và phần cứng bên trong điện thoại.",
          ipa: "/tuː kɪk ɒf təˈdeɪz ˈlesən, θɪŋk əˈbaʊt wɒt ˈbrɪdʒɪz jʊr skriːn ˈtʌtʃɪz/",
        },
      },
      reviewLine: {
        LEVEL_1: {
          en: "Last week we learned about computer hardware.",
          vi: "Tuần trước chúng ta đã học về phần cứng máy tính.",
          ipa: "/læst wiːk wiː lɜːrnd əˈbaʊt kəmˈpjuːtər ˈhɑːrdwer/",
        },
        LEVEL_2: {
          en: "Let's quickly review: what are two main parts of computer hardware?",
          vi: "Chúng ta ôn nhanh nhé: hai bộ phận chính của phần cứng máy tính là gì?",
          ipa: "/lets ˈkwɪkli rɪˈvjuː wɒt ɑːr tuː meɪn pɑːrts əv kəmˈpjuːtər ˈhɑːrdwer/",
        },
        LEVEL_3: {
          en: "In our previous lesson, we identified how hardware components like CPU and memory process data.",
          vi: "Ở tiết trước, chúng ta đã xác định cách các thành phần phần cứng như CPU và bộ nhớ xử lí dữ liệu.",
          ipa: "/ɪn ˈaʊər ˈpriːviəs ˈlesən, wiː aɪˈdentɪfaɪd haʊ ˈhɑːrdwer kəmˈpoʊnənts ˈprɒses ˈdeɪtə/",
        },
        LEVEL_4: {
          en: "Building directly on last session's hardware architecture overview, today we examine the software layer that coordinates every hardware resource.",
          vi: "Tiếp nối trực tiếp tổng quan kiến trúc phần cứng tiết trước, hôm nay ta phân tích lớp phần mềm điều phối toàn bộ tài nguyên phần cứng.",
          ipa: "/ˈbɪldɪŋ daɪˈrektli ɒn læst ˈseʃənz ˈhɑːrdwer ˈɑːrkɪtektʃər/",
        },
      },
      explain1: {
        LEVEL_1: {
          en: "An operating system connects the user with computer hardware.",
          vi: "Hệ điều hành kết nối người dùng với phần cứng máy tính.",
          ipa: "/æn ˈɒpəreɪtɪŋ ˈsɪstəm kəˈnekts ðə ˈjuːzər wɪð kəmˈpjuːtər ˈhɑːrdwer/",
        },
        LEVEL_2: {
          en: "Think of an operating system as a manager that controls files, memory, and devices.",
          vi: "Hãy hình dung hệ điều hành như người quản lí điều khiển tệp, bộ nhớ và các thiết bị.",
          ipa: "/θɪŋk əv æn ˈɒpəreɪtɪŋ ˈsɪstəm æz ə ˈmænɪdʒər ðæt kənˈtroʊlz faɪlz/",
        },
        LEVEL_3: {
          en: "The operating system provides a user interface and manages hardware resources including memory, storage files, and peripheral devices.",
          vi: "Hệ điều hành cung cấp giao diện người dùng và quản lí tài nguyên phần cứng gồm bộ nhớ, tệp lưu trữ và thiết bị ngoại vi.",
          ipa: "/ði ˈɒpəreɪtɪŋ ˈsɪstəm prəˈvaɪdz ə ˈjuːzər ˈɪntərfeɪs ænd ˈmænɪdʒɪz ˈhɑːrdwer/",
        },
        LEVEL_4: {
          en: "Without an operating system acting as an abstraction layer, applications could not safely share CPU time, memory space, or file systems.",
          vi: "Nếu không có hệ điều hành đóng vai trò lớp trung gian trừu tượng, các ứng dụng không thể chia sẻ an toàn thời gian CPU, bộ nhớ hay hệ thống tệp.",
          ipa: "/wɪˈðaʊt æn ˈɒpəreɪtɪŋ ˈsɪstəm ˈæktɪŋ æz æn æbˈstrækʃən ˈleɪər/",
        },
      },
      explain2: {
        LEVEL_1: {
          en: "Windows and Linux are for computers. Android and iOS are for phones.",
          vi: "Windows và Linux dùng cho máy tính. Android và iOS dùng cho điện thoại.",
          ipa: "/ˈwɪndoʊz ænd ˈlɪnəks ɑːr fɔːr kəmˈpjuːtərz. ˈændrɔɪd ænd aɪ-oʊ-es ɑːr fɔːr foʊnz/",
        },
        LEVEL_2: {
          en: "Mobile operating systems like Android and iOS are optimized for touchscreens and battery life.",
          vi: "Hệ điều hành di động như Android và iOS được tối ưu cho màn hình cảm ứng và pin.",
          ipa: "/ˈmoʊbəl ˈɒpəreɪtɪŋ ˈsɪstəmz laɪk ˈændrɔɪd ænd aɪ-oʊ-es ɑːr ˈɒptɪmaɪzd fɔːr ˈtʌtʃskriːnz/",
        },
        LEVEL_3: {
          en: "While desktop operating systems emphasize multitasking and peripheral support, mobile systems prioritize touch interaction and power efficiency.",
          vi: "Trong khi hệ điều hành máy tính chú trọng đa nhiệm và thiết bị ngoại vi, hệ điều hành di động ưu tiên cảm ứng và tiết kiệm năng lượng.",
          ipa: "/waɪl ˈdesktɒp ˈɒpəreɪtɪŋ ˈsɪstəmz ˈemfəsaɪz ˌmʌltiˈtæskɪŋ/",
        },
        LEVEL_4: {
          en: "Comparing graphical user interfaces across desktop and mobile ecosystems helps us evaluate why each operating system fits distinct user workflows.",
          vi: "So sánh giao diện đồ họa giữa hệ sinh thái máy tính và di động giúp ta đánh giá vì sao mỗi hệ điều hành phù hợp với quy trình sử dụng riêng.",
          ipa: "/kəmˈperɪŋ ˈɡræfɪkəl ˈjuːzər ˈɪntərfeɪsɪz əˈkrɒs ˈdesktɒp ænd ˈmoʊbəl/",
        },
      },
      activity: {
        LEVEL_1: {
          en: "Work in pairs. List two examples of operating systems.",
          vi: "Các em làm việc theo cặp. Hãy liệt kê hai ví dụ về hệ điều hành.",
          ipa: "/wɜːrk ɪn perz. lɪst tuː ɪɡˈzæmpəlz əv ˈɒpəreɪtɪŋ ˈsɪstəmz/",
        },
        LEVEL_2: {
          en: "In groups of three, compare Windows and Android in two minutes.",
          vi: "Theo nhóm ba em, hãy so sánh Windows và Android trong hai phút.",
          ipa: "/ɪn ɡruːps əv θriː, kəmˈper ˈwɪndoʊz ænd ˈændrɔɪd ɪn tuː ˈmɪnɪts/",
        },
        LEVEL_3: {
          en: "Collaborate with your partner to classify these functions into file management, memory management, or device control.",
          vi: "Hãy phối hợp cùng bạn phân loại các chức năng này vào quản lí tệp, quản lí bộ nhớ hoặc điều khiển thiết bị.",
          ipa: "/kəˈlæbəreɪt wɪð jʊr ˈpɑːrtnər tuː ˈklæsɪfaɪ ðiːz ˈfʌŋkʃənz/",
        },
        LEVEL_4: {
          en: "Each group has three minutes to prepare a brief comparison chart contrasting desktop and mobile operating systems, then share one key insight.",
          vi: "Mỗi nhóm có ba phút lập bảng so sánh ngắn giữa hệ điều hành máy tính và di động, sau đó chia sẻ một điểm nổi bật.",
          ipa: "/iːtʃ ɡruːp hæz θriː ˈmɪnɪts tuː prɪˈper ə briːf kəmˈpærɪsən tʃɑːrt/",
        },
      },
      checkQ: {
        LEVEL_1: {
          en: "What does an operating system manage?",
          vi: "Hệ điều hành quản lí những gì?",
          ipa: "/wɒt dʌz æn ˈɒpəreɪtɪŋ ˈsɪstəm ˈmænɪdʒ/",
        },
        LEVEL_2: {
          en: "Can a computer run your apps without an operating system? Why?",
          vi: "Máy tính có thể chạy ứng dụng nếu không có hệ điều hành không? Vì sao?",
          ipa: "/kæn ə kəmˈpjuːtər rʌn jʊr æps wɪˈðaʊt æn ˈɒpəreɪtɪŋ ˈsɪstəm/",
        },
        LEVEL_3: {
          en: "How does a graphical user interface make an operating system easier to use than a command-line interface?",
          vi: "Giao diện đồ họa giúp hệ điều hành dễ sử dụng hơn giao diện dòng lệnh như thế nào?",
          ipa: "/haʊ dʌz ə ˈɡræfɪkəl ˈjuːzər ˈɪntərfeɪs meɪk æn ˈɒpəreɪtɪŋ ˈsɪstəm ˈiːziər/",
        },
        LEVEL_4: {
          en: "Which core responsibility of an operating system becomes most critical when multiple applications compete for limited RAM?",
          vi: "Chức năng cốt lõi nào của hệ điều hành trở nên quan trọng nhất khi nhiều ứng dụng cùng cần dùng bộ nhớ RAM hữu hạn?",
          ipa: "/wɪtʃ kɔːr rɪˌspɒnsəˈbɪləti əv æn ˈɒpəreɪtɪŋ ˈsɪstəm bɪˈkʌmz moʊst ˈkrɪtɪkəl/",
        },
      },
      summaryLine: {
        LEVEL_1: {
          en: "Remember: an operating system manages hardware and helps users run programs.",
          vi: "Hãy nhớ: hệ điều hành quản lí phần cứng và giúp người dùng chạy chương trình.",
          ipa: "/rɪˈmembər æn ˈɒpəreɪtɪŋ ˈsɪstəm ˈmænɪdʒɪz ˈhɑːrdwer/",
        },
        LEVEL_2: {
          en: "To wrap up, we learned the main role of operating systems and compared PC and mobile systems.",
          vi: "Tổng kết lại, hôm nay chúng ta đã học vai trò chính của hệ điều hành và so sánh hệ điều hành PC với di động.",
          ipa: "/tuː ræp ʌp, wiː lɜːrnd ðə meɪn roʊl əv ˈɒpəreɪtɪŋ ˈsɪstəmz/",
        },
        LEVEL_3: {
          en: "In summary, operating systems serve as the essential bridge between users, applications, and hardware across both desktop and mobile devices.",
          vi: "Tóm lại, hệ điều hành là cầu nối thiết yếu giữa người dùng, ứng dụng và phần cứng trên cả máy tính lẫn thiết bị di động.",
          ipa: "/ɪn ˈsʌməri, ˈɒpəreɪtɪŋ ˈsɪstəmz sɜːrv æz ði ɪˈsenʃəl brɪdʒ/",
        },
        LEVEL_4: {
          en: "Before we finish, remember our three key takeaways: resource management, user interface design, and platform-specific optimization for desktop versus mobile hardware.",
          vi: "Trước khi kết thúc, hãy ghi nhớ ba ý cốt lõi: quản lí tài nguyên, thiết kế giao diện người dùng và tối ưu theo từng nền tảng máy tính hay di động.",
          ipa: "/bɪˈfɔːr wiː ˈfɪnɪʃ, rɪˈmembər ˈaʊər θriː kiː ˈteɪkəweɪz/",
        },
      },
      homeworkLine: {
        LEVEL_1: {
          en: "For homework, write the operating system of your phone and computer.",
          vi: "Bài tập về nhà: các em ghi tên hệ điều hành trên điện thoại và máy tính của mình.",
          ipa: "/fɔːr ˈhoʊmwɜːrk, raɪt ði ˈɒpəreɪtɪŋ ˈsɪstəm əv jʊr foʊn/",
        },
        LEVEL_2: {
          en: "For homework, check your device settings and write three features of its operating system.",
          vi: "Về nhà, các em kiểm tra mục cài đặt thiết bị và viết ra ba đặc điểm của hệ điều hành đó.",
          ipa: "/fɔːr ˈhoʊmwɜːrk, tʃek jʊr dɪˈvaɪs ˈsetɪŋz/",
        },
        LEVEL_3: {
          en: "Please complete the comparison table in your workbook and prepare two questions about open-source software for our next class.",
          vi: "Các em hãy hoàn thành bảng so sánh trong vở bài tập và chuẩn bị hai câu hỏi về phần mềm nguồn mở cho tiết sau.",
          ipa: "/pliːz kəmˈpliːt ðə kəmˈpærɪsən ˈteɪbəl ɪn jʊr ˈwɜːrkbʊk/",
        },
        LEVEL_4: {
          en: "Your assignment is to inspect one desktop and one mobile operating system at home and write a short five-sentence reflection comparing their user interfaces.",
          vi: "Nhiệm vụ về nhà của các em là tìm hiểu một hệ điều hành máy tính và một hệ điều hành di động rồi viết đoạn nhận xét ngắn 5 câu so sánh giao diện của chúng.",
          ipa: "/jʊr əˈsaɪnmənt ɪz tuː ɪnˈspekt wʌn ˈdesktɒp ænd wʌn ˈmoʊbəl ˈɒpəreɪtɪŋ ˈsɪstəm/",
        },
      },
      vocab: [
        { word: "operating system", phonetic: "/ˈɒpəreɪtɪŋ ˈsɪstəm/", meaning: "hệ điều hành", partOfSpeech: "cụm danh từ" },
        { word: "hardware", phonetic: "/ˈhɑːrdwer/", meaning: "phần cứng", partOfSpeech: "danh từ" },
        { word: "user interface", phonetic: "/ˈjuːzər ˈɪntərfeɪs/", meaning: "giao diện người dùng", partOfSpeech: "cụm danh từ" },
        { word: "touchscreen", phonetic: "/ˈtʌtʃskriːn/", meaning: "màn hình cảm ứng", partOfSpeech: "danh từ" },
      ],
    };
  }

  if (combined.includes("parabola") || combined.includes("quadratic") || combined.includes("parabol")) {
    return {
      topicEn: "Quadratic Functions and Parabola Graphs",
      topicVi: "Hàm số bậc hai và Đồ thị Parabol",
      warmUpQ: {
        LEVEL_1: {
          en: "Have you seen a curved bridge or a water fountain arc?",
          vi: "Các em đã thấy nhịp cầu cong hay tia nước phun hình vòng cung chưa?",
          ipa: "/hæv juː siːn ə kɜːrvd brɪdʒ/",
        },
        LEVEL_2: {
          en: "Where in real life do you see a U-shaped curve like a parabola?",
          vi: "Trong đời sống, các em thấy đường cong hình chữ U giống parabol ở đâu?",
          ipa: "/wer ɪn riːəl laɪf duː juː siː ə juː-ʃeɪpt kɜːrv/",
        },
        LEVEL_3: {
          en: "Think about the path of a basketball shot — what geometric curve describes its trajectory?",
          vi: "Hãy nghĩ đến quỹ đạo quả bóng rổ khi ném vào rổ — đường cong hình học nào mô tả quỹ đạo đó?",
          ipa: "/θɪŋk əˈbaʊt ðə pæθ əv ə ˈbæskɪtbɔːl ʃɒt/",
        },
        LEVEL_4: {
          en: "Before examining algebraic formulas, let's connect real-world parabolic arcs—such as suspension bridges—to quadratic equations.",
          vi: "Trước khi xét công thức đại số, hãy liên hệ các đường parabol thực tế như cầu dây võng với phương trình bậc hai.",
          ipa: "/bɪˈfɔːr ɪɡˈzæmɪnɪŋ ˌældʒɪˈbreɪɪk ˈfɔːrmjələz/",
        },
      },
      reviewLine: {
        LEVEL_1: {
          en: "Last lesson we drew straight lines from linear functions.",
          vi: "Tiết trước chúng ta đã vẽ đường thẳng từ hàm số bậc nhất.",
          ipa: "/læst ˈlesən wiː druː streɪt laɪnz/",
        },
        LEVEL_2: {
          en: "Let's quickly recall: what is the general form of a linear function?",
          vi: "Cùng nhớ nhanh: dạng tổng quát của hàm số bậc nhất là gì?",
          ipa: "/lets ˈkwɪkli rɪˈkɔːl wɒt ɪz ðə ˈdʒenrəl fɔːrm/",
        },
        LEVEL_3: {
          en: "Earlier, we analyzed how the slope controls a linear graph; today we examine how coefficient 'a' shapes a quadratic curve.",
          vi: "Trước đó ta đã phân tích hệ số góc ảnh hưởng đồ thị bậc nhất; hôm nay ta xét hệ số a định hình đường cong bậc hai.",
          ipa: "/ˈɜːrliər, wiː ˈænəlaɪzd haʊ ðə sloʊp kənˈtroʊlz ə ˈlɪniər ɡræf/",
        },
        LEVEL_4: {
          en: "Transitioning from constant-rate linear models, we now investigate quadratic functions where the rate of change varies symmetrically around a vertex.",
          vi: "Chuyển từ mô hình bậc nhất có tốc độ biến thiên không đổi, hôm nay ta tìm hiểu hàm bậc hai biến thiên đối xứng quanh đỉnh.",
          ipa: "/trænˈzɪʃənɪŋ frɒm ˈkɒnstənt-reɪt ˈlɪniər ˈmɒdlz/",
        },
      },
      explain1: {
        LEVEL_1: {
          en: "This curve is a parabola, and this point is its vertex.",
          vi: "Đường cong này là một parabol, và điểm này là đỉnh của nó.",
          ipa: "/ðɪs kɜːrv ɪz ə pəˈræbələ, ænd ðɪs pɔɪnt ɪz ɪts ˈvɜːrteks/",
        },
        LEVEL_2: {
          en: "When the coefficient a is positive, the parabola opens upward.",
          vi: "Khi hệ số a dương, bề lõm của parabol hướng lên trên.",
          ipa: "/wen ðə ˌkoʊɪˈfɪʃənt eɪ ɪz ˈpɒzətɪv, ðə pəˈræbələ ˈoʊpənz ˈʌpwərd/",
        },
        LEVEL_3: {
          en: "For y = ax² + bx + c, the axis of symmetry passes vertically through the vertex at x = -b / 2a.",
          vi: "Với y = ax² + bx + c, trục đối xứng đi thẳng đứng qua đỉnh tại x = -b / 2a.",
          ipa: "/fɔːr waɪ ˈiːkwəlz eɪ eks skwerd, ði ˈæksɪs əv ˈsɪmətri ˈpæsɪz θruː ðə ˈvɜːrteks/",
        },
        LEVEL_4: {
          en: "Because every parabola is symmetric across x = -b / 2a, determining the vertex and leading coefficient immediately reveals its direction and turning point.",
          vi: "Vì mọi parabol đều đối xứng qua x = -b / 2a, việc xác định đỉnh và hệ số bậc cao nhất cho biết ngay chiều mở và điểm cực trị.",
          ipa: "/bɪˈkɒz ˈevri pəˈræbələ ɪz sɪˈmetrɪk əˈkrɒs/",
        },
      },
      explain2: {
        LEVEL_1: {
          en: "If a is negative, the parabola opens downward.",
          vi: "Nếu a âm, parabol hướng xuống dưới.",
          ipa: "/ɪf eɪ ɪz ˈneɡətɪv, ðə pəˈræbələ ˈoʊpənz ˈdaʊnwərd/",
        },
        LEVEL_2: {
          en: "Notice that both sides of the graph mirror each other across the axis of symmetry.",
          vi: "Các em để ý hai nhánh đồ thị đối xứng nhau qua trục đối xứng.",
          ipa: "/ˈnoʊtɪs ðæt boʊθ saɪdz əv ðə ɡræf ˈmɪrər iːtʃ ˈʌðər/",
        },
        LEVEL_3: {
          en: "Plotting two symmetric points on either side of the vertex gives an accurate sketch without extra calculations.",
          vi: "Lấy hai cặp điểm đối xứng hai bên đỉnh giúp vẽ phác chính xác mà không phải tính quá nhiều điểm.",
          ipa: "/ˈplɒtɪŋ tuː sɪˈmetrɪk pɔɪnts ɒn ˈiːðər saɪd əv ðə ˈvɜːrteks/",
        },
        LEVEL_4: {
          en: "By combining the vertex coordinates, axis of symmetry, and y-intercept, we can construct a precise quadratic graph systematically.",
          vi: "Khi kết hợp tọa độ đỉnh, trục đối xứng và giao điểm trục tung, ta có thể dựng chính xác đồ thị hàm bậc hai một cách hệ thống.",
          ipa: "/baɪ kəmˈbaɪnɪŋ ðə ˈvɜːrteks koʊˈɔːrdɪnəts/",
        },
      },
      activity: {
        LEVEL_1: {
          en: "Find the vertex of y = x² - 2x + 1 in your notebook.",
          vi: "Hãy tìm đỉnh của hàm số y = x² - 2x + 1 trong vở.",
          ipa: "/faɪnd ðə ˈvɜːrteks ɪn jʊr ˈnoʊtbʊk/",
        },
        LEVEL_2: {
          en: "Work with your desk partner to find the vertex and sketch the parabola on grid paper.",
          vi: "Làm việc cùng bạn cùng bàn để tìm đỉnh và vẽ đồ thị parabol trên giấy kẻ ô.",
          ipa: "/wɜːrk wɪð jʊr desk ˈpɑːrtnər tuː sketʃ ðə pəˈræbələ/",
        },
        LEVEL_3: {
          en: "In pairs, determine the axis of symmetry, vertex coordinates, and direction of opening for Exercise 2.",
          vi: "Theo cặp, hãy xác định trục đối xứng, tọa độ đỉnh và chiều bề lõm cho Bài tập 2.",
          ipa: "/ɪn perz, dɪˈtɜːrmɪn ði ˈæksɪs əv ˈsɪmətri/",
        },
        LEVEL_4: {
          en: "Take four minutes to complete the variation table and sketch the parabola accurately; be ready to justify your vertex calculation on the board.",
          vi: "Các em có bốn phút lập bảng biến thiên và vẽ chính xác parabol; chuẩn bị giải thích cách tính đỉnh trên bảng.",
          ipa: "/teɪk fɔːr ˈmɪnɪts tuː kəmˈpliːt ðə ˌveriˈeɪʃən ˈteɪbəl/",
        },
      },
      checkQ: {
        LEVEL_1: {
          en: "Does this parabola open upward or downward?",
          vi: "Parabol này hướng lên trên hay hướng xuống dưới?",
          ipa: "/dʌz ðɪs pəˈræbələ ˈoʊpən ˈʌpwərd ɔːr ˈdaʊnwərd/",
        },
        LEVEL_2: {
          en: "How can we tell the direction of the parabola just by looking at coefficient a?",
          vi: "Làm sao ta biết chiều mở của parabol chỉ bằng cách nhìn hệ số a?",
          ipa: "/haʊ kæn wiː tel ðə dəˈrekʃən əv ðə pəˈræbələ/",
        },
        LEVEL_3: {
          en: "What happens to the vertex if we change the sign of the leading coefficient?",
          vi: "Điều gì xảy ra với đỉnh nếu ta đổi dấu hệ số bậc cao nhất?",
          ipa: "/wɒt ˈhæpənz tuː ðə ˈvɜːrteks ɪf wiː tʃeɪndʒ ðə saɪn/",
        },
        LEVEL_4: {
          en: "Why does symmetry around x = -b / 2a allow us to predict the entire behavior of the quadratic function?",
          vi: "Tại sao tính đối xứng quanh x = -b / 2a cho phép ta dự đoán toàn bộ dáng điệu của hàm bậc hai?",
          ipa: "/waɪ dʌz ˈsɪmətri əˈraʊnd eks əˈlaʊ ʌs tuː prɪˈdɪkt/",
        },
      },
      summaryLine: {
        LEVEL_1: {
          en: "Today we learned how to find the vertex and draw a parabola.",
          vi: "Hôm nay chúng ta đã học cách tìm đỉnh và vẽ đường parabol.",
          ipa: "/təˈdeɪ wiː lɜːrnd haʊ tuː faɪnd ðə ˈvɜːrteks/",
        },
        LEVEL_2: {
          en: "Remember three steps: check coefficient a, find the vertex, and use the axis of symmetry.",
          vi: "Hãy nhớ ba bước: kiểm tra hệ số a, tìm đỉnh và dùng trục đối xứng.",
          ipa: "/rɪˈmembər θriː steps tʃek ˌkoʊɪˈfɪʃənt eɪ/",
        },
        LEVEL_3: {
          en: "To conclude, the leading coefficient, vertex, and axis of symmetry fully characterize any quadratic graph.",
          vi: "Tóm lại, hệ số bậc cao nhất, đỉnh và trục đối xứng đặc trưng đầy đủ cho mọi đồ thị hàm bậc hai.",
          ipa: "/tuː kənˈkluːd, ðə ˈliːdɪŋ ˌkoʊɪˈfɪʃənt ænd ˈvɜːrteks/",
        },
        LEVEL_4: {
          en: "As we wrap up, keep in mind that mastering parabolic symmetry turns complex quadratic graphing into a clear, structured three-step workflow.",
          vi: "Tổng kết lại, hãy nhớ nắm vững tính đối xứng của parabol sẽ biến việc vẽ đồ thị bậc hai thành quy trình ba bước rõ ràng.",
          ipa: "/æz wiː ræp ʌp, kiːp ɪn maɪnd ðæt ˈmæstərɪŋ ˌpærəˈbɒlɪk ˈsɪmətri/",
        },
      },
      homeworkLine: {
        LEVEL_1: {
          en: "For homework, draw two parabola graphs from page 45.",
          vi: "Về nhà các em vẽ hai đồ thị parabol ở trang 45.",
          ipa: "/fɔːr ˈhoʊmwɜːrk, drɔː tuː pəˈræbələ ɡræfs/",
        },
        LEVEL_2: {
          en: "Please complete Exercises 3 and 4 at home and label each vertex clearly.",
          vi: "Các em làm Bài tập 3 và 4 ở nhà và ghi rõ tọa độ từng đỉnh nhé.",
          ipa: "/pliːz kəmˈpliːt ˈeksərsaɪzɪz θriː ænd fɔːr/",
        },
        LEVEL_3: {
          en: "For homework, sketch both parabolas and write one sentence describing each graph's direction and vertex.",
          vi: "Về nhà, hãy vẽ cả hai parabol và viết một câu mô tả chiều mở cùng tọa độ đỉnh của mỗi đồ thị.",
          ipa: "/fɔːr ˈhoʊmwɜːrk, sketʃ boʊθ pəˈræbələz/",
        },
        LEVEL_4: {
          en: "Complete the problem set on quadratic modeling and bring one real-world photo showing a parabolic shape for next lesson's warm-up.",
          vi: "Hoàn thành phiếu bài tập mô hình hàm bậc hai và mang theo một ảnh thực tế có hình parabol cho phần khởi động tiết sau.",
          ipa: "/kəmˈpliːt ðə ˈprɒbləm set ɒn kwɒˈdrætɪk ˈmɒdəlɪŋ/",
        },
      },
      vocab: [
        { word: "parabola", phonetic: "/pəˈræbələ/", meaning: "đường parabol", partOfSpeech: "danh từ" },
        { word: "vertex", phonetic: "/ˈvɜːrteks/", meaning: "đỉnh parabol", partOfSpeech: "danh từ" },
        { word: "axis of symmetry", phonetic: "/ˈæksɪs əv ˈsɪmətri/", meaning: "trục đối xứng", partOfSpeech: "cụm danh từ" },
        { word: "leading coefficient", phonetic: "/ˈliːdɪŋ ˌkoʊɪˈfɪʃənt/", meaning: "hệ số bậc cao nhất", partOfSpeech: "cụm danh từ" },
      ],
    };
  }

  // Generic subject-grounded pack built dynamically from lesson title & keywords
  const topicEn = req.lessonEnglishTitle || req.lessonTitle;
  const topicVi = req.lessonTitle;
  const kw1 = req.keywords[0] || topicEn;
  const kw2 = req.keywords[1] || "key concept";

  return {
    topicEn,
    topicVi,
    warmUpQ: {
      LEVEL_1: {
        en: `Have you heard about ${kw1} before?`,
        vi: `Các em đã từng nghe về "${kw1}" trước đây chưa?`,
        ipa: "/hæv juː hɜːrd əˈbaʊt ðɪs bɪˈfɔːr/",
      },
      LEVEL_2: {
        en: `Before we start, what comes to mind when you hear "${kw1}"?`,
        vi: `Trước khi vào bài, các em nghĩ ngay đến điều gì khi nghe "${kw1}"?`,
        ipa: "/bɪˈfɔːr wiː stɑːrt, wɒt kʌmz tuː maɪnd/",
      },
      LEVEL_3: {
        en: `Let's begin with a quick question: where do we encounter ${kw1} in everyday life?`,
        vi: `Hãy mở đầu bằng một câu hỏi nhanh: ta gặp "${kw1}" ở đâu trong đời sống hằng ngày?`,
        ipa: "/lets bɪˈɡɪn wɪð ə kwɪk ˈkwestʃən/",
      },
      LEVEL_4: {
        en: `To activate our prior knowledge, let's brainstorm one practical example connected to ${topicEn}.`,
        vi: `Để kích hoạt kiến thức nền, hãy cùng nêu một ví dụ thực tiễn gắn với chủ đề ${topicVi}.`,
        ipa: "/tuː ˈæktɪveɪt ˈaʊər ˈpraɪər ˈnɒlɪdʒ/",
      },
    },
    reviewLine: {
      LEVEL_1: {
        en: `Last time we studied the basics of ${req.subjectName}.`,
        vi: `Tiết trước chúng ta đã học phần cơ bản của môn ${req.subjectName}.`,
        ipa: "/læst taɪm wiː ˈstʌdid ðə ˈbeɪsɪks/",
      },
      LEVEL_2: {
        en: "Let's spend one minute reviewing the key idea from our last lesson.",
        vi: "Chúng ta dành một phút ôn lại ý chính từ tiết học trước nhé.",
        ipa: "/lets spend wʌn ˈmɪnɪt rɪˈvjuːɪŋ ðə kiː aɪˈdiːə/",
      },
      LEVEL_3: {
        en: "Before introducing new concepts, who can summarize our main takeaway from the previous session?",
        vi: "Trước khi sang kiến thức mới, bạn nào có thể tóm tắt điểm chính của tiết trước?",
        ipa: "/bɪˈfɔːr ˌɪntrəˈduːsɪŋ njuː ˈkɒnsepts/",
      },
      LEVEL_4: {
        en: `Connecting directly to our previous ${req.subjectName} topic, today we expand those foundations into ${topicEn}.`,
        vi: `Kết nối trực tiếp với nội dung ${req.subjectName} tiết trước, hôm nay ta mở rộng nền tảng đó sang "${topicVi}".`,
        ipa: "/kəˈnektɪŋ daɪˈrektli tuː ˈaʊər ˈpriːviəs ˈtɒpɪk/",
      },
    },
    explain1: {
      LEVEL_1: {
        en: `Today we focus on ${kw1} and ${kw2}.`,
        vi: `Hôm nay chúng ta tập trung vào ${kw1} và ${kw2}.`,
        ipa: "/təˈdeɪ wiː ˈfoʊkəs ɒn ðə kiː aɪˈdiːə/",
      },
      LEVEL_2: {
        en: `Let's look closely at how ${kw1} works in this example.`,
        vi: `Hãy quan sát kỹ cách ${kw1} hoạt động trong ví dụ này.`,
        ipa: "/lets lʊk ˈkloʊsli æt haʊ ɪt wɜːrks/",
      },
      LEVEL_3: {
        en: `The core principle of ${topicEn} relies on understanding the relationship between ${kw1} and ${kw2}.`,
        vi: `Nguyên lí cốt lõi của bài "${topicVi}" dựa trên việc hiểu rõ mối liên hệ giữa ${kw1} và ${kw2}.`,
        ipa: "/ðə kɔːr ˈprɪnsəpəl rɪˈlaɪz ɒn ˌʌndərˈstændɪŋ/",
      },
      LEVEL_4: {
        en: `As outlined in today's lesson plan, analyzing ${kw1} systematically enables students to apply ${kw2} accurately in problem-solving.`,
        vi: `Như trong giáo án hôm nay, phân tích ${kw1} một cách hệ thống giúp học sinh vận dụng chính xác ${kw2} khi giải quyết vấn đề.`,
        ipa: "/æz ˈaʊtlaɪnd ɪn təˈdeɪz ˈlesən plæn/",
      },
    },
    explain2: {
      LEVEL_1: {
        en: "Please look at this simple step-by-step example.",
        vi: "Các em hãy nhìn vào ví dụ từng bước đơn giản này.",
        ipa: "/pliːz lʊk æt ðɪs ˈsɪmpəl ɪɡˈzæmpəl/",
      },
      LEVEL_2: {
        en: `Notice how changing one condition affects the result of ${kw1}.`,
        vi: `Hãy chú ý khi thay đổi một điều kiện thì kết quả của ${kw1} thay đổi ra sao.`,
        ipa: "/ˈnoʊtɪs haʊ ˈtʃeɪndʒɪŋ wʌn kənˈdɪʃən əˈfekts ðə rɪˈzʌlt/",
      },
      LEVEL_3: {
        en: `Let's trace each step carefully so you can see why ${kw1} produces this exact outcome.`,
        vi: `Cùng theo dõi cẩn thận từng bước để các em thấy vì sao ${kw1} tạo ra đúng kết quả này.`,
        ipa: "/lets treɪs iːtʃ step ˈkerfəli/",
      },
      LEVEL_4: {
        en: `Pay close attention to the underlying mechanism here—recognizing this pattern prevents the most common mistakes in ${req.subjectName}.`,
        vi: `Hãy chú ý kỹ cơ chế cốt lõi ở đây — nhận diện đúng quy luật này giúp tránh các lỗi thường gặp nhất trong môn ${req.subjectName}.`,
        ipa: "/peɪ kloʊs əˈtenʃən tuː ði ˌʌndərˈlaɪɪŋ ˈmekənɪzəm/",
      },
    },
    activity: {
      LEVEL_1: {
        en: "Work in pairs and practice this task for three minutes.",
        vi: "Các em làm việc theo cặp và thực hành nhiệm vụ này trong ba phút.",
        ipa: "/wɜːrk ɪn perz ænd ˈpræktɪs ðɪs tæsk/",
      },
      LEVEL_2: {
        en: `In small groups, apply ${kw1} to solve Exercise 1 on your worksheet.`,
        vi: `Theo nhóm nhỏ, hãy vận dụng ${kw1} để giải Bài tập 1 trên phiếu học tập.`,
        ipa: "/ɪn smɔːl ɡruːps, əˈplaɪ tuː sɒlv ˈeksərsaɪz wʌn/",
      },
      LEVEL_3: {
        en: `Collaborate with your partner to test ${kw1} and record your observations clearly.`,
        vi: `Hãy hợp tác cùng bạn để kiểm chứng ${kw1} và ghi lại nhận xét rõ ràng.`,
        ipa: "/kəˈlæbəreɪt wɪð jʊr ˈpɑːrtnər tuː test/",
      },
      LEVEL_4: {
        en: `Each group has four minutes to work through the guided problem on ${topicEn} and prepare a concise two-sentence explanation for the class.`,
        vi: `Mỗi nhóm có bốn phút hoàn thành bài toán hướng dẫn về "${topicVi}" và chuẩn bị phần giải thích ngắn hai câu trước lớp.`,
        ipa: "/iːtʃ ɡruːp hæz fɔːr ˈmɪnɪts tuː wɜːrk θruː ðə ˈɡaɪdɪd ˈprɒbləm/",
      },
    },
    checkQ: {
      LEVEL_1: {
        en: `Can you explain ${kw1} in your own words?`,
        vi: `Em có thể giải thích ${kw1} theo cách hiểu của mình không?`,
        ipa: "/kæn juː ɪkˈspleɪn ɪn jʊr oʊn wɜːrdz/",
      },
      LEVEL_2: {
        en: `Why do we need ${kw1} in this situation?`,
        vi: `Vì sao ta cần dùng ${kw1} trong tình huống này?`,
        ipa: "/waɪ duː wiː niːd ðɪs ɪn ðɪs ˌsɪtʃuˈeɪʃən/",
      },
      LEVEL_3: {
        en: `What would happen if we omitted ${kw2} from this step?`,
        vi: `Điều gì sẽ xảy ra nếu ta bỏ qua ${kw2} ở bước này?`,
        ipa: "/wɒt wʊd ˈhæpən ɪf wiː oʊˈmɪtɪd ðɪs step/",
      },
      LEVEL_4: {
        en: `How would you justify your choice of method using the key principles of ${topicEn}?`,
        vi: `Em sẽ lí giải cách chọn phương pháp của mình như thế nào dựa trên các nguyên lí chính của bài "${topicVi}"?`,
        ipa: "/haʊ wʊd juː ˈdʒʌstɪfaɪ jʊr tʃɔɪs əv ˈmeθəd/",
      },
    },
    summaryLine: {
      LEVEL_1: {
        en: `Today we learned the main idea of ${topicEn}.`,
        vi: `Hôm nay chúng ta đã học ý chính của bài "${topicVi}".`,
        ipa: "/təˈdeɪ wiː lɜːrnd ðə meɪn aɪˈdiːə/",
      },
      LEVEL_2: {
        en: `Let's wrap up by reviewing the two key terms: ${kw1} and ${kw2}.`,
        vi: `Hãy tổng kết bằng cách nhắc lại hai từ khóa chính: ${kw1} và ${kw2}.`,
        ipa: "/lets ræp ʌp baɪ rɪˈvjuːɪŋ ðə tuː kiː tɜːrmz/",
      },
      LEVEL_3: {
        en: `In summary, mastering ${kw1} and ${kw2} gives you a strong foundation for upcoming lessons.`,
        vi: `Tóm lại, nắm vững ${kw1} và ${kw2} giúp các em có nền tảng vững chắc cho các tiết học tiếp theo.`,
        ipa: "/ɪn ˈsʌməri, ˈmæstərɪŋ ɡɪvz juː ə strɒŋ faʊnˈdeɪʃən/",
      },
      LEVEL_4: {
        en: `Before concluding, recall how ${topicEn} connects theoretical concepts with hands-on applications you practiced today.`,
        vi: `Trước khi kết thúc, hãy nhớ lại cách "${topicVi}" kết nối kiến thức lí thuyết với ứng dụng thực hành các em vừa làm hôm nay.`,
        ipa: "/bɪˈfɔːr kənˈkluːdɪŋ, rɪˈkɔːl haʊ ɪt kəˈnekts/",
      },
    },
    homeworkLine: {
      LEVEL_1: {
        en: "For homework, review your notes and finish Exercise 1.",
        vi: "Bài tập về nhà: các em xem lại vở ghi và hoàn thành Bài tập 1.",
        ipa: "/fɔːr ˈhoʊmwɜːrk, rɪˈvjuː jʊr noʊts/",
      },
      LEVEL_2: {
        en: `Please complete the practice worksheet on ${topicEn} before our next class.`,
        vi: `Các em hãy hoàn thành phiếu bài tập thực hành bài "${topicVi}" trước tiết sau nhé.`,
        ipa: "/pliːz kəmˈpliːt ðə ˈpræktɪs ˈwɜːrkʃiːt/",
      },
      LEVEL_3: {
        en: `For homework, write a short example demonstrating ${kw1} and prepare one question to ask next lesson.`,
        vi: `Về nhà, hãy viết một ví dụ ngắn minh họa ${kw1} và chuẩn bị một câu hỏi cho tiết học tới.`,
        ipa: "/fɔːr ˈhoʊmwɜːrk, raɪt ə ʃɔːrt ɪɡˈzæmpəl/",
      },
      LEVEL_4: {
        en: `Your homework is to complete the applied exercises on ${topicEn} and note one real-world application to share during next session's warm-up.`,
        vi: `Nhiệm vụ về nhà là hoàn thành bài tập vận dụng bài "${topicVi}" và ghi lại một ứng dụng thực tế để chia sẻ ở phần khởi động tiết sau.`,
        ipa: "/jʊr ˈhoʊmwɜːrk ɪz tuː kəmˈpliːt ði əˈplaɪd ˈeksərsaɪzɪz/",
      },
    },
    vocab: [
      { word: kw1, phonetic: "", meaning: "thuật ngữ trọng tâm bài học", partOfSpeech: "thuật ngữ" },
      { word: kw2, phonetic: "", meaning: "khái niệm chuyên môn liên quan", partOfSpeech: "thuật ngữ" },
    ],
  };
}

/**
 * Extracts explicit slides from PPTX extracted text (e.g. "--- Slide 1 ---" or "Slide 1: ...")
 * or builds the standard 5-slide teaching flow when Slide Mode is enabled.
 */
export function extractSlideBlocks(
  req: GenerateScriptRequest
): TeachingSlideBlock[] {
  const regex = /(?:---\s*)?Slide\s+(\d+)\s*(?:---|:)?\s*([^\n]*)/gi;
  const matches: { num: number; title: string; index: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(req.sourceText)) !== null) {
    matches.push({
      num: Number(m[1]),
      title: (m[2] ?? "").trim(),
      index: m.index,
    });
  }

  const defaultSectionsByIdx: TeachingScriptSectionId[][] = [
    ["opening", "warm_up", "introduction"],
    ["review", "explanation"],
    ["questions", "classroom_interaction"],
    ["transition", "instructions", "assessment"],
    ["summary", "homework"],
  ];

  if (matches.length >= 2) {
    return matches.slice(0, 8).map((item, idx) => {
      const nextIdx = matches[idx + 1]?.index ?? req.sourceText.length;
      const snippet = req.sourceText
        .slice(item.index, Math.min(nextIdx, item.index + 240))
        .replace(/\s+/g, " ")
        .trim();
      return {
        slideNumber: item.num || idx + 1,
        slideTitle: item.title || `Slide ${idx + 1}: ${req.lessonTitle}`,
        sourceSlideSummary: snippet,
        sections:
          defaultSectionsByIdx[
            Math.min(idx, defaultSectionsByIdx.length - 1)
          ],
      };
    });
  }

  // Standard 5-slide classroom presentation mapping
  return [
    {
      slideNumber: 1,
      slideTitle: `Slide 1: Opening & Introduction — ${req.lessonTitle}`,
      sourceSlideSummary: `Chào lớp, khởi động và giới thiệu mục tiêu bài "${req.lessonTitle}".`,
      sections: ["opening", "warm_up", "introduction"],
    },
    {
      slideNumber: 2,
      slideTitle: "Slide 2: Explain the Concept",
      sourceSlideSummary: `Ôn ngắn bài cũ và giải thích kiến thức trọng tâm môn ${req.subjectName}.`,
      sections: ["review", "explanation"],
    },
    {
      slideNumber: 3,
      slideTitle: "Slide 3: Ask Students & Classroom Interaction",
      sourceSlideSummary: "Đặt câu hỏi kiểm tra hiểu bài và phản hồi khích lệ học sinh.",
      sections: ["questions", "classroom_interaction"],
    },
    {
      slideNumber: 4,
      slideTitle: "Slide 4: Group Activity & Assessment",
      sourceSlideSummary: "Chuyển sang hoạt động nhóm/thực hành và kiểm tra nhanh kiến thức.",
      sections: ["transition", "instructions", "assessment"],
    },
    {
      slideNumber: 5,
      slideTitle: "Slide 5: Summary & Homework",
      sourceSlideSummary: "Tổng kết kiến thức cốt lõi và giao nhiệm vụ về nhà.",
      sections: ["summary", "homework"],
    },
  ];
}

export function generateDemoTeachingScript(req: GenerateScriptRequest): {
  lines: TeachingScriptLine[];
  slides: TeachingSlideBlock[];
} {
  const pack = resolveKnowledgePack(req);
  const lvl = req.scriptLevel;
  const uid = Date.now();

  const openingMap: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }> = {
    LEVEL_1: {
      en: "Good morning, class! Please sit down and get ready.",
      vi: "Chào buổi sáng cả lớp! Các em ngồi xuống và chuẩn bị nhé.",
      ipa: "/ɡʊd ˈmɔːrnɪŋ klæs! pliːz sɪt daʊn ænd ɡet ˈredi/",
    },
    LEVEL_2: {
      en: "Good morning, everyone! Let's settle down and get ready for today's lesson.",
      vi: "Chào buổi sáng cả lớp! Chúng ta ổn định chỗ ngồi để bắt đầu tiết học nhé.",
      ipa: "/ɡʊd ˈmɔːrnɪŋ ˈevriwʌn! lets ˈsetəl daʊn ænd ɡet ˈredi/",
    },
    LEVEL_3: {
      en: "Good morning, class. Thank you for being on time—let's open our notebooks and begin.",
      vi: "Chào cả lớp. Cảm ơn các em đã vào lớp đúng giờ — hãy mở vở để chúng ta bắt đầu.",
      ipa: "/ɡʊd ˈmɔːrnɪŋ klæs. θæŋk juː fɔːr ˈbiːɪŋ ɒn taɪm/",
    },
    LEVEL_4: {
      en: "Good morning, everyone! I hope you're having a great day. Let's focus up front so we can make the most of today's session.",
      vi: "Chào buổi sáng cả lớp! Chúc các em một ngày thật vui. Hãy tập trung lên phía trước để tận dụng tốt nhất tiết học hôm nay.",
      ipa: "/ɡʊd ˈmɔːrnɪŋ ˈevriwʌn! aɪ hoʊp jʊr ˈhævɪŋ ə ɡreɪt deɪ/",
    },
  };

  const introMap: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }> = {
    LEVEL_1: {
      en: `Today we learn about ${pack.topicEn}.`,
      vi: `Hôm nay chúng ta học về ${pack.topicVi}.`,
      ipa: "/təˈdeɪ wiː lɜːrn əˈbaʊt təˈdeɪz ˈtɒpɪk/",
    },
    LEVEL_2: {
      en: `Today we are going to explore "${pack.topicEn}" and practice key examples together.`,
      vi: `Hôm nay chúng ta sẽ cùng tìm hiểu "${pack.topicVi}" và thực hành các ví dụ chính.`,
      ipa: "/təˈdeɪ wiː ɑːr ˈɡoʊɪŋ tuː ɪkˈsplɔːr təˈdeɪz ˈlesən/",
    },
    LEVEL_3: {
      en: `Our topic today is "${pack.topicEn}". By the end of this lesson, you will be able to explain its core concepts clearly.`,
      vi: `Chủ đề hôm nay là "${pack.topicVi}". Sau tiết học, các em sẽ giải thích rõ được các khái niệm cốt lõi.`,
      ipa: "/ˈaʊər ˈtɒpɪk təˈdeɪ ɪz... baɪ ði end əv ðɪs ˈlesən/",
    },
    LEVEL_4: {
      en: `Welcome to today's lesson on "${pack.topicEn}". We have three clear goals: understand the core concept, apply it in a hands-on activity, and summarize key takeaways.`,
      vi: `Chào mừng đến với bài học "${pack.topicVi}". Ta có ba mục tiêu rõ ràng: hiểu khái niệm cốt lõi, vận dụng trong hoạt động thực hành và tổng kết trọng tâm.`,
      ipa: "/ˈwelkəm tuː təˈdeɪz ˈlesən... wiː hæv θriː klɪr ɡoʊlz/",
    },
  };

  const interactionMap: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }> = {
    LEVEL_1: {
      en: "Very good! Thank you for your answer.",
      vi: "Rất tốt! Cảm ơn câu trả lời của em.",
      ipa: "/ˈveri ɡʊd! θæŋk juː fɔːr jʊr ˈænsər/",
    },
    LEVEL_2: {
      en: "Great idea! You're on the right track—can anyone add one more detail?",
      vi: "Ý tưởng rất hay! Em đi đúng hướng rồi — có bạn nào bổ sung thêm một chi tiết nữa không?",
      ipa: "/ɡreɪt aɪˈdiːə! jʊr ɒn ðə raɪt træk/",
    },
    LEVEL_3: {
      en: "That's a thoughtful response! Let's build on your point and refine the terminology together.",
      vi: "Một câu trả lời rất sâu sắc! Hãy phát triển thêm từ ý của em và chuẩn hóa lại thuật ngữ nhé.",
      ipa: "/ðæts ə ˈθɔːtfəl rɪˈspɒns! lets bɪld ɒn jʊr pɔɪnt/",
    },
    LEVEL_4: {
      en: "Excellent observation! Notice how your answer directly connects our classroom concept to a real-world example—well done.",
      vi: "Nhận xét xuất sắc! Hãy để ý cách câu trả lời của em kết nối trực tiếp khái niệm bài học với ví dụ thực tế — làm tốt lắm.",
      ipa: "/ˈeksələnt ˌɒbzərˈveɪʃən! ˈnoʊtɪs haʊ jʊr ˈænsər kəˈnekts/",
    },
  };

  const transitionMap: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }> = {
    LEVEL_1: {
      en: "Now, let's move to the next activity.",
      vi: "Bây giờ, chúng ta chuyển sang hoạt động tiếp theo nhé.",
      ipa: "/naʊ, lets muːv tuː ðə nekst ækˈtɪvəti/",
    },
    LEVEL_2: {
      en: "Alright everyone, now that we understand the idea, let's try a short practice activity.",
      vi: "Được rồi cả lớp, sau khi đã hiểu khái niệm, hãy chuyển sang một hoạt động thực hành ngắn nhé.",
      ipa: "/ɔːlˈraɪt ˈevriwʌn, naʊ ðæt wiː ˌʌndərˈstænd ði aɪˈdiːə/",
    },
    LEVEL_3: {
      en: "Let's transition from theory to practice so you can apply what we just discussed.",
      vi: "Chúng ta chuyển từ lí thuyết sang thực hành để các em vận dụng ngay nội dung vừa trao đổi.",
      ipa: "/lets trænˈzɪʃən frɒm ˈθɪəri tuː ˈpræktɪs/",
    },
    LEVEL_4: {
      en: "Having established the core concepts, let's shift smoothly into our collaborative practice phase to put these principles into action.",
      vi: "Sau khi đã nắm vững khái niệm nền tảng, hãy chuyển mượt mà sang phần thực hành hợp tác để đưa các nguyên lí này vào thực tế.",
      ipa: "/ˈhævɪŋ ɪˈstæblɪʃt ðə kɔːr ˈkɒnsepts, lets ʃɪft ˈsmuːðli/",
    },
  };

  const assessmentMap: Record<TeachingScriptLevel, { en: string; vi: string; ipa: string }> = {
    LEVEL_1: {
      en: "Raise your hand if you understand. Let's check one quick question.",
      vi: "Giơ tay lên nếu các em đã hiểu. Cùng kiểm tra nhanh một câu hỏi nhé.",
      ipa: "/reɪz jʊr hænd ɪf juː ˌʌndərˈstænd/",
    },
    LEVEL_2: {
      en: "Let's do a quick 30-second check: true or false for this statement?",
      vi: "Cùng kiểm tra nhanh trong 30 giây: nhận định này đúng hay sai?",
      ipa: "/lets duː ə kwɪk ˈθɜːrti-ˈsekənd tʃek/",
    },
    LEVEL_3: {
      en: "Before wrapping up, let's check our understanding with two quick multiple-choice questions on the screen.",
      vi: "Trước khi tổng kết, hãy kiểm tra mức độ hiểu bài qua hai câu trắc nghiệm nhanh trên màn hình.",
      ipa: "/bɪˈfɔːr ˈræpɪŋ ʌp, lets tʃek ˈaʊər ˌʌndərˈstændɪŋ/",
    },
    LEVEL_4: {
      en: "To verify mastery before we close, take one minute to complete this quick exit check independently without looking at your notes.",
      vi: "Để kiểm chứng mức độ nắm bài trước khi kết thúc, hãy dành một phút hoàn thành câu kiểm tra nhanh này độc lập không xem vở.",
      ipa: "/tuː ˈverɪfaɪ ˈmæstəri bɪˈfɔːr wiː kloʊz/",
    },
  };

  const allLines: TeachingScriptLine[] = [
    {
      id: `line-${uid}-01`,
      section: "opening",
      english: openingMap[lvl].en,
      vietnamese: openingMap[lvl].vi,
      ipa: openingMap[lvl].ipa,
      teachingContext: "Dùng ngay phút đầu khi bước vào lớp để chào hỏi và ổn định trật tự.",
      alternativeExpressions: [
        "Hello everyone! Are you ready to start?",
        "Good afternoon, class. Let's begin our lesson.",
      ],
      vocabulary: [
        { word: "settle down", phonetic: "/ˈsetəl daʊn/", meaning: "ổn định chỗ ngồi", partOfSpeech: "cụm động từ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-02`,
      section: "warm_up",
      english: pack.warmUpQ[lvl].en,
      vietnamese: pack.warmUpQ[lvl].vi,
      ipa: pack.warmUpQ[lvl].ipa,
      teachingContext: "Đặt câu hỏi khởi động gần gũi để học sinh hào hứng mở lời trước khi vào kiến thức mới.",
      alternativeExpressions: [
        "Let's start with an easy warm-up question.",
        "Who would like to share a quick thought?",
      ],
      vocabulary: pack.vocab.slice(0, 1),
      level: lvl,
    },
    {
      id: `line-${uid}-03`,
      section: "review",
      english: pack.reviewLine[lvl].en,
      vietnamese: pack.reviewLine[lvl].vi,
      ipa: pack.reviewLine[lvl].ipa,
      teachingContext: "Nhắc nhanh kiến thức cũ để tạo cầu nối tự nhiên sang bài hôm nay.",
      alternativeExpressions: [
        "Do you remember what we studied last lesson?",
        "Let's recap one key idea from last week.",
      ],
      vocabulary: [
        { word: "review", phonetic: "/rɪˈvjuː/", meaning: "ôn tập lại", partOfSpeech: "động từ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-04`,
      section: "introduction",
      english: introMap[lvl].en,
      vietnamese: introMap[lvl].vi,
      ipa: introMap[lvl].ipa,
      teachingContext: "Viết tên bài lên bảng hoặc chiếu Slide tiêu đề và nêu mục tiêu tiết học.",
      alternativeExpressions: [
        `Today's lesson focuses on ${pack.topicEn}.`,
        `Let's dive into ${pack.topicEn} together.`,
      ],
      vocabulary: pack.vocab.slice(0, 2),
      level: lvl,
    },
    {
      id: `line-${uid}-05`,
      section: "explanation",
      english: pack.explain1[lvl].en,
      vietnamese: pack.explain1[lvl].vi,
      ipa: pack.explain1[lvl].ipa,
      teachingContext: "Giải thích khái niệm cốt lõi bám sát đúng nội dung giáo án gốc.",
      alternativeExpressions: [
        "In simple words, this is how it works.",
        "Let me explain this key concept clearly.",
      ],
      vocabulary: pack.vocab.slice(0, 2),
      level: lvl,
    },
    {
      id: `line-${uid}-06`,
      section: "explanation",
      english: pack.explain2[lvl].en,
      vietnamese: pack.explain2[lvl].vi,
      ipa: pack.explain2[lvl].ipa,
      teachingContext: "Mở rộng giải thích kèm ví dụ/so sánh trực quan giúp học sinh hiểu sâu hơn.",
      alternativeExpressions: [
        "Here is a clear comparison to remember.",
        "Let's look at a real example on the slide.",
      ],
      vocabulary: pack.vocab.slice(2, 4).length > 0 ? pack.vocab.slice(2, 4) : pack.vocab.slice(0, 1),
      level: lvl,
    },
    {
      id: `line-${uid}-07`,
      section: "instructions",
      english: pack.activity[lvl].en,
      vietnamese: pack.activity[lvl].vi,
      ipa: pack.activity[lvl].ipa,
      teachingContext: "Hướng dẫn rõ ràng nhiệm vụ cặp đôi, nhóm nhỏ hoặc bài thực hành trên lớp.",
      alternativeExpressions: [
        "Please work with your partner for two minutes.",
        "Follow the steps shown on the screen.",
      ],
      vocabulary: [
        { word: "work in pairs", phonetic: "/wɜːrk ɪn perz/", meaning: "làm việc theo cặp", partOfSpeech: "cụm động từ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-08`,
      section: "questions",
      english: pack.checkQ[lvl].en,
      vietnamese: pack.checkQ[lvl].vi,
      ipa: pack.checkQ[lvl].ipa,
      teachingContext: "Đặt câu hỏi gợi mở và chờ học sinh suy nghĩ trả lời.",
      alternativeExpressions: [
        "Who can give me a quick answer?",
        "What do you think about this question?",
      ],
      vocabulary: pack.vocab.slice(0, 1),
      level: lvl,
    },
    {
      id: `line-${uid}-09`,
      section: "classroom_interaction",
      english: interactionMap[lvl].en,
      vietnamese: interactionMap[lvl].vi,
      ipa: interactionMap[lvl].ipa,
      teachingContext: "Phản hồi tích cực sau khi học sinh phát biểu để tạo sự tự tin cho cả lớp.",
      alternativeExpressions: [
        "Good try! Almost there—let's check one word together.",
        "Nice answer! Thank you for sharing with the class.",
      ],
      vocabulary: [
        { word: "on the right track", phonetic: "/ɒn ðə raɪt træk/", meaning: "đi đúng hướng", partOfSpeech: "thành ngữ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-10`,
      section: "transition",
      english: transitionMap[lvl].en,
      vietnamese: transitionMap[lvl].vi,
      ipa: transitionMap[lvl].ipa,
      teachingContext: "Chuyển mượt từ phần giảng lí thuyết sang phần thực hành hoặc câu hỏi kiểm tra.",
      alternativeExpressions: [
        "Let's move on to the next slide.",
        "Ready for the next part? Let's go!",
      ],
      vocabulary: [
        { word: "transition", phonetic: "/trænˈzɪʃən/", meaning: "chuyển tiếp", partOfSpeech: "động từ / danh từ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-11`,
      section: "assessment",
      english: assessmentMap[lvl].en,
      vietnamese: assessmentMap[lvl].vi,
      ipa: assessmentMap[lvl].ipa,
      teachingContext: "Kiểm tra nhanh mức độ nắm bài của học sinh trước khi chốt tiết.",
      alternativeExpressions: [
        "Show me a thumbs-up if everything is clear.",
        "Let's check your answer together on the board.",
      ],
      vocabulary: [
        { word: "check understanding", phonetic: "/tʃek ˌʌndərˈstændɪŋ/", meaning: "kiểm tra hiểu bài", partOfSpeech: "cụm động từ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-12`,
      section: "summary",
      english: pack.summaryLine[lvl].en,
      vietnamese: pack.summaryLine[lvl].vi,
      ipa: pack.summaryLine[lvl].ipa,
      teachingContext: "Tổng kết 2–3 ý quan trọng nhất của tiết học để học sinh ghi nhớ.",
      alternativeExpressions: [
        "Let's quickly recap what we learned today.",
        "Here are the main points to remember.",
      ],
      vocabulary: [
        { word: "takeaway", phonetic: "/ˈteɪkəweɪ/", meaning: "điểm cốt lõi cần nhớ", partOfSpeech: "danh từ" },
      ],
      level: lvl,
    },
    {
      id: `line-${uid}-13`,
      section: "homework",
      english: pack.homeworkLine[lvl].en,
      vietnamese: pack.homeworkLine[lvl].vi,
      ipa: pack.homeworkLine[lvl].ipa,
      teachingContext: "Giao nhiệm vụ về nhà rõ ràng và chào tạm biệt lớp cuối tiết.",
      alternativeExpressions: [
        "Don't forget to review today's keywords at home. See you next class!",
        "Please finish the exercise in your workbook before next week.",
      ],
      vocabulary: [
        { word: "assignment", phonetic: "/əˈsaɪnmənt/", meaning: "nhiệm vụ / bài tập", partOfSpeech: "danh từ" },
      ],
      level: lvl,
    },
  ];

  // Regenerate-single-section mode
  if (req.action === "regenerate-section" && req.targetSection) {
    const baseMatches = allLines.filter((l) => l.section === req.targetSection);
    const seed = baseMatches[0] ?? allLines[0];
    const altPick =
      seed.alternativeExpressions.find(
        (alt) => !req.existingLinesInSection.includes(alt)
      ) ?? `${seed.english} Let's practice together.`;

    return {
      slides: [],
      lines: [
        {
          ...seed,
          id: `line-regen-${uid}`,
          english: altPick,
          teachingContext: `${seed.teachingContext} (Phiên bản làm mới)`,
        },
      ],
    };
  }

  // Slide Mode mapping
  const slides = req.enableSlideMode ? extractSlideBlocks(req) : [];
  const mappedLines = req.enableSlideMode
    ? allLines.map((line) => {
        const ownerSlide =
          slides.find((sl) => sl.sections.includes(line.section)) ?? slides[0];
        return {
          ...line,
          slideNumber: ownerSlide?.slideNumber ?? 1,
          slideTitle: ownerSlide?.slideTitle ?? "Slide 1",
        };
      })
    : allLines;

  return { lines: mappedLines, slides };
}

/**
 * Evaluates a teacher's spoken or typed delivery for AI Teaching Coach (Demo Mode or honest metrics supplement).
 */
export function evaluateTeachingCoachDemo(
  req: TeachingCoachRequest
): TeachingCoachFeedback {
  const words = req.transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = req.transcript.toLowerCase();

  const matchedKeywords = req.keywords.filter((k) =>
    lower.includes(k.toLowerCase())
  );
  const missingKeywords = req.keywords
    .filter((k) => !lower.includes(k.toLowerCase()))
    .slice(0, 3);

  const scriptOverlap = req.referenceScriptText.trim()
    ? evaluateEnglishAttempt(req.transcript, req.referenceScriptText).score
    : null;

  const contentScore =
    req.practiceMode === "read-script" && scriptOverlap !== null
      ? Math.max(60, scriptOverlap)
      : req.keywords.length > 0
        ? Math.min(96, 74 + matchedKeywords.length * 8)
        : wordCount >= 8
          ? 86
          : 74;

  const hasArticleSlip = /\ba\s+(operating|algorithm|example|axis|object)/i.test(
    req.transcript
  );
  const languageScore = Math.max(
    68,
    Math.min(95, (wordCount >= 6 ? 88 : 76) - (hasArticleSlip ? 10 : 0))
  );

  const wpm =
    req.inputMethod === "voice" && req.durationSeconds > 0
      ? Math.round((wordCount / Math.max(1, req.durationSeconds)) * 60)
      : null;

  let pacingScore: number | null = null;
  let pacingSummary = "Chưa đo tốc độ (đang nhập văn bản).";
  let pacingNote =
    "Bật Micro và nói thử 1 đoạn kịch bản để AI đo tốc độ nói (từ/phút) chuẩn lớp học.";

  if (wpm !== null) {
    if (wpm >= 90 && wpm <= 145) {
      pacingScore = 90;
      pacingSummary = `Tốc độ giảng lí tưởng (~${wpm} từ/phút).`;
      pacingNote =
        "Nhịp độ vừa phải, rất phù hợp để học sinh phổ thông theo kịp khi nghe giảng bằng tiếng Anh.";
    } else if (wpm < 90) {
      pacingScore = 78;
      pacingSummary = `Tốc độ chậm rõ (~${wpm} từ/phút).`;
      pacingNote =
        "Tốt cho giai đoạn mới làm quen hoặc nhấn mạnh định nghĩa; có thể nối cụm mượt hơn ở câu chào và chuyển tiếp.";
    } else {
      pacingScore = 76;
      pacingSummary = `Hơi nhanh cho lớp học (~${wpm} từ/phút).`;
      pacingNote =
        "Nên nói chậm lại khoảng 15% và dừng 1 giây sau khi nêu từ khóa chuyên môn để học sinh kịp ghi chép.";
    }
  }

  const clarityScore = wordCount >= 6 ? 88 : 75;
  const pronScore =
    req.inputMethod === "voice"
      ? scriptOverlap !== null
        ? Math.max(68, Math.min(93, scriptOverlap))
        : 82
      : null;

  const keyStressWords = Array.from(
    new Set([
      ...req.keywords.slice(0, 3),
      ...words
        .map((w) => w.replace(/[^a-zA-Z-]/g, ""))
        .filter((w) => w.length >= 6)
        .slice(0, 2),
    ])
  ).slice(0, 4);

  const improvements: string[] = [];
  if (hasArticleSlip) {
    improvements.push(
      'Chú ý dùng "an" trước từ bắt đầu bằng nguyên âm (ví dụ: "an operating system", "an example").'
    );
  }
  if (missingKeywords.length > 0) {
    improvements.push(
      `Bổ sung thêm thuật ngữ trọng tâm từ giáo án gốc: ${missingKeywords.join(", ")}.`
    );
  }
  if (wordCount < 8) {
    improvements.push(
      "Mở rộng thêm 1 câu ví dụ ngắn hoặc 1 câu hỏi kiểm tra hiểu bài để tương tác với học sinh."
    );
  }
  improvements.push(
    "Giữ ngữ điệu thân thiện, ngắt nghỉ rõ sau dấu phẩy và nhấn trọng âm vào các thuật ngữ chuyên ngành."
  );

  const polishedSuggestion =
    req.referenceScriptText.trim() ||
    `Class, let's focus on ${req.lessonTitle}: ${req.transcript.trim().replace(/^\w/, (c) => c.toUpperCase())}`;

  return {
    content: {
      score: contentScore,
      summary:
        matchedKeywords.length > 0
          ? `Bám sát giáo án gốc, đề cập đúng các ý: ${matchedKeywords.join(", ")}.`
          : `Truyền tải đúng chủ đề bài "${req.lessonTitle}".`,
      note:
        missingKeywords.length > 0
          ? `Có thể nhắc thêm từ khóa bài học: ${missingKeywords.join(", ")} mà vẫn giữ nguyên tính chính xác chuyên môn.`
          : "Không làm sai lệch kiến thức chuyên môn của bài giảng.",
    },
    language: {
      score: languageScore,
      summary: hasArticleSlip
        ? "Diễn đạt tự nhiên, chỉ cần chỉnh nhỏ về mạo từ a/an."
        : "Câu văn tự nhiên, phù hợp văn phong giao tiếp lớp học.",
      note: "Ưu tiên các động từ trực tiếp (look at, check, compare, explain) để học sinh dễ hiểu ngay.",
    },
    pronunciation: {
      score: pronScore,
      summary:
        pronScore !== null
          ? `Ước lượng độ rõ nhận diện đạt ${pronScore}/100.`
          : "Chưa có dữ liệu âm thanh (đang nhập văn bản).",
      note:
        keyStressWords.length > 0
          ? `Nhấn trọng âm rõ vào các từ khóa: ${keyStressWords.join(", ")}.`
          : "Đọc rõ âm cuối và ngắt câu tự nhiên.",
      disclaimer:
        "Lưu ý trung thực: Chỉ số phát âm được ước lượng từ Speech-to-Text thông thường, không thay thế phân tích âm vị chuyên sâu 100%.",
      keyStressWords,
    },
    pacing: {
      score: pacingScore,
      wordsPerMinute: wpm,
      summary: pacingSummary,
      note: pacingNote,
    },
    clarity: {
      score: clarityScore,
      summary:
        wordCount >= 6
          ? "Cách trình bày mạch lạc, học sinh dễ theo dõi."
          : "Cần thêm 1 ý giải thích ngắn để học sinh nắm rõ hơn.",
      note: "Chia câu dài thành 2 câu ngắn khi giảng kiến thức mới giúp tăng độ rõ ràng trên lớp.",
    },
    improvements,
    polishedSuggestion,
    encouragementVi:
      "Phần tập giảng rất đáng khích lệ! Bạn chỉ cần đọc lại thêm 1–2 lượt theo tốc độ ổn định là có thể tự tin dùng ngay trên lớp.",
  };
}
