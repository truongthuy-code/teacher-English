import type {
  AiGeneratorGoal,
  AiLearningItem,
  DocumentAnalysisOutput,
} from "@/lib/ai/schemas";
import type { LearningLevel } from "@/types";

interface DemoTemplate {
  en: string;
  vi: string;
  ipa: string;
  pattern: string;
  grammar: string;
  usage: string;
  teaching: string;
  note: string;
  example: string;
  vocab: {
    word: string;
    ipa: string;
    vi: string;
    type: string;
    example: string;
  }[];
  tags: string[];
}

function getTemplatesByLevel(
  subjectName: string,
  lessonTitle: string,
  topicTerm: string,
  englishTerm: string
): Record<LearningLevel, DemoTemplate[]> {
  return {
    CORE: [
      {
        en: `Today we learn about ${englishTerm}.`,
        vi: `Hôm nay chúng ta học về ${topicTerm}.`,
        ipa: "/təˈdeɪ wiː lɜːrn əˈbaʊt .../",
        pattern: "Today we learn about + [topic].",
        grammar: "Thì hiện tại đơn giới thiệu chủ đề tiết học ngắn gọn, dễ nhớ.",
        usage: "Mở đầu bài giảng trên lớp",
        teaching: "Giáo viên nói ngay sau khi chào lớp và viết tên bài lên bảng.",
        note: "Đọc chậm và nhấn nhẹ vào tên chủ đề ở cuối câu.",
        example: `Today we learn about ${englishTerm} in ${subjectName}.`,
        vocab: [
          { word: "learn about", ipa: "/lɜːrn əˈbaʊt/", vi: "học về", type: "phrasal verb", example: "We learn about loops today." },
          { word: englishTerm, ipa: "/ˈtɒpɪk/", vi: topicTerm, type: "noun phrase", example: `This lesson explains ${englishTerm}.` },
        ],
        tags: ["mở đầu", "CORE", subjectName],
      },
      {
        en: "Please open your textbook now.",
        vi: "Các em hãy mở sách giáo khoa ngay bây giờ.",
        ipa: "/pliːz ˈoʊpən jʊr ˈtekstbʊk naʊ/",
        pattern: "Please + V (nguyên mẫu) + [object].",
        grammar: "Câu mệnh lệnh lịch sự dùng 'Please' ở đầu câu.",
        usage: "Điều phối lớp học",
        teaching: "Hướng dẫn học sinh mở đúng trang bài học trước khi giảng.",
        note: "Giọng nhẹ nhàng, nhấn vào 'open' và 'textbook'.",
        example: "Please open your textbook to page 12.",
        vocab: [
          { word: "textbook", ipa: "/ˈtekstbʊk/", vi: "sách giáo khoa", type: "noun", example: "Keep your textbook on the desk." },
        ],
        tags: ["lớp học", "CORE"],
      },
      {
        en: "Look at this example on the board.",
        vi: "Hãy nhìn vào ví dụ này trên bảng.",
        ipa: "/lʊk æt ðɪs ɪɡˈzæmpl ɒn ðə bɔːrd/",
        pattern: "Look at + [object] + on the board.",
        grammar: "Cụm động từ cố định 'look at' (nhìn vào).",
        usage: "Thu hút sự chú ý",
        teaching: "Dùng khi giáo viên vừa viết công thức, sơ đồ hoặc đoạn mã mẫu.",
        note: "Nối nhẹ 'Look at' thành /lʊkæt/.",
        example: "Look at this diagram on the board.",
        vocab: [
          { word: "example", ipa: "/ɪɡˈzæmpl/", vi: "ví dụ", type: "noun", example: "Here is a simple example." },
          { word: "board", ipa: "/bɔːrd/", vi: "bảng", type: "noun", example: "Write it on the board." },
        ],
        tags: ["minh họa", "CORE"],
      },
      {
        en: `This concept is very important in ${subjectName}.`,
        vi: `Khái niệm này rất quan trọng trong môn ${subjectName}.`,
        ipa: "/ðɪs ˈkɒnsept ɪz ˈveri ɪmˈpɔːrtənt/",
        pattern: "This concept is very important in + [subject].",
        grammar: "Cấu trúc mô tả tính chất: S + be + very + tính từ.",
        usage: "Nhấn mạnh kiến thức trọng tâm",
        teaching: "Nhắc học sinh ghi chép cẩn thận phần định nghĩa cốt lõi.",
        note: "Nhấn trọng âm vào từ 'important' (/ɪmˈpɔːrtənt/).",
        example: "This concept is very important for the exam.",
        vocab: [
          { word: "concept", ipa: "/ˈkɒnsept/", vi: "khái niệm", type: "noun", example: "Let's review the main concept." },
          { word: "important", ipa: "/ɪmˈpɔːrtənt/", vi: "quan trọng", type: "adjective", example: "This step is important." },
        ],
        tags: ["trọng tâm", "CORE"],
      },
      {
        en: "Let's read the definition together.",
        vi: "Hãy cùng đọc phần định nghĩa nhé.",
        ipa: "/lets riːd ðə ˌdefɪˈnɪʃən təˈɡeðər/",
        pattern: "Let's + V (nguyên mẫu) + together.",
        grammar: "'Let's' = Let us, tạo không khí thân thiện cùng làm với học sinh.",
        usage: "Đọc định nghĩa bài học",
        teaching: "Giúp lớp tập trung vào khái niệm chính trên slide.",
        note: "Đọc rõ âm /ʃ/ trong 'definition'.",
        example: "Let's check the answer together.",
        vocab: [
          { word: "definition", ipa: "/ˌdefɪˈnɪʃən/", vi: "định nghĩa", type: "noun", example: "Read the definition carefully." },
        ],
        tags: ["định nghĩa", "CORE"],
      },
      {
        en: "Write down these key words.",
        vi: "Các em hãy ghi lại những từ khóa này.",
        ipa: "/raɪt daʊn ðiːz kiː wɜːrdz/",
        pattern: "Write down + [notes/key words].",
        grammar: "Cụm động từ 'write down' nghĩa là ghi chép xuống vở.",
        usage: "Hướng dẫn ghi chép",
        teaching: "Dùng sau khi giới thiệu các thuật ngữ mới của bài.",
        note: "Âm 'w' trong 'write' là âm câm (/raɪt/).",
        example: "Write down the main formula in your notebook.",
        vocab: [
          { word: "key words", ipa: "/kiː wɜːrdz/", vi: "từ khóa", type: "noun phrase", example: "Highlight the key words." },
        ],
        tags: ["ghi chép", "CORE"],
      },
      {
        en: "Please work in pairs now.",
        vi: "Các em hãy làm việc theo cặp ngay bây giờ.",
        ipa: "/pliːz wɜːrk ɪn perz naʊ/",
        pattern: "Please work in + [pairs / groups].",
        grammar: "Giới từ 'in' đi với 'pairs' (theo cặp) hoặc 'groups' (theo nhóm).",
        usage: "Tổ chức hoạt động nhóm",
        teaching: "Dùng trước bài tập thảo luận 3–5 phút trên lớp.",
        note: "Phát âm rõ âm cuối /z/ của 'pairs'.",
        example: "Please work in groups of four.",
        vocab: [
          { word: "in pairs", ipa: "/ɪn perz/", vi: "theo cặp", type: "phrase", example: "Discuss this question in pairs." },
        ],
        tags: ["hoạt động nhóm", "CORE"],
      },
      {
        en: "Do you understand this step?",
        vi: "Các em có hiểu bước này không?",
        ipa: "/duː juː ˌʌndərˈstænd ðɪs step/",
        pattern: "Do you understand + [this step / this part]?",
        grammar: "Câu hỏi Yes/No ở thì hiện tại đơn với trợ động từ 'Do'.",
        usage: "Kiểm tra mức độ hiểu bài",
        teaching: "Hỏi nhanh sau khi giải thích một bước quan trọng.",
        note: "Lên giọng nhẹ ở cuối câu hỏi Yes/No.",
        example: "Do you understand this rule?",
        vocab: [
          { word: "step", ipa: "/step/", vi: "bước", type: "noun", example: "Follow step one carefully." },
        ],
        tags: ["hỏi đáp", "CORE"],
      },
      {
        en: "Let me explain it again.",
        vi: "Để thầy/cô giải thích lại nhé.",
        ipa: "/let miː ɪkˈspleɪn ɪt əˈɡen/",
        pattern: "Let me + V (nguyên mẫu) + again.",
        grammar: "Cấu trúc 'Let me + V' dùng để chủ động hỗ trợ học sinh.",
        usage: "Giải thích lại nhẹ nhàng",
        teaching: "Dùng khi thấy học sinh còn lúng túng với kiến thức mới.",
        note: "Nhấn nhẹ vào 'explain' (/ɪkˈspleɪn/).",
        example: "Let me show you one more example.",
        vocab: [
          { word: "explain", ipa: "/ɪkˈspleɪn/", vi: "giải thích", type: "verb", example: "Can you explain your answer?" },
        ],
        tags: ["giảng bài", "CORE"],
      },
      {
        en: "That is a very good answer.",
        vi: "Đó là một câu trả lời rất tốt.",
        ipa: "/ðæt ɪz ə ˈveri ɡʊd ˈænsər/",
        pattern: "That is a very good + [answer / idea].",
        grammar: "Câu khen ngắn gọn giúp khích lệ học sinh phát biểu.",
        usage: "Khích lệ học sinh",
        teaching: "Phản hồi ngay sau khi học sinh trả lời đúng trên lớp.",
        note: "Đọc tự nhiên với ngữ điệu khích lệ, tích cực.",
        example: "That is a very clear idea.",
        vocab: [
          { word: "answer", ipa: "/ˈænsər/", vi: "câu trả lời", type: "noun", example: "Check your final answer." },
        ],
        tags: ["khích lệ", "CORE"],
      },
    ],
    EXPANSION_1: [
      {
        en: `Let's look at how ${englishTerm} works in a simple classroom example.`,
        vi: `Hãy cùng xem ${topicTerm} hoạt động thế nào qua một ví dụ đơn giản trên lớp.`,
        ipa: "/lets lʊk æt haʊ ... wɜːrks ɪn ə ˈsɪmpl ˈklæsruːm ɪɡˈzæmpl/",
        pattern: "Let's look at how + [concept] + works in + [context].",
        grammar: "Mệnh đề danh ngữ 'how + S + V' đứng sau giới từ 'at'.",
        usage: "Dẫn dắt vào ví dụ minh họa",
        teaching: "Chuyển từ phần lý thuyết sang minh họa trực quan cho học sinh.",
        note: "Ngắt nhịp nhẹ sau 'works'.",
        example: `Let's look at how ${englishTerm} works step by step.`,
        vocab: [
          { word: "work", ipa: "/wɜːrk/", vi: "hoạt động / vận hành", type: "verb", example: "How does this tool work?" },
          { word: "simple", ipa: "/ˈsɪmpl/", vi: "đơn giản", type: "adjective", example: "Start with a simple case." },
        ],
        tags: ["ví dụ", "EXPANSION_1", subjectName],
      },
      {
        en: "Can anyone tell me what happens in the next step?",
        vi: "Có em nào cho thầy/cô biết điều gì xảy ra ở bước tiếp theo không?",
        ipa: "/kæn ˈeniwʌn tel miː wɒt ˈhæpənz ɪn ðə nekst step/",
        pattern: "Can anyone tell me what happens in + [stage]?",
        grammar: "Câu hỏi mở tương tác lớp học dùng 'Can anyone tell me...'.",
        usage: "Đặt câu hỏi gợi mở",
        teaching: "Mời học sinh dự đoán bước tiếp theo trong quá trình giải bài.",
        note: "Giữ giọng thân thiện, tránh tạo áp lực khi gọi học sinh.",
        example: "Can anyone explain why this result changes?",
        vocab: [
          { word: "happen", ipa: "/ˈhæpən/", vi: "xảy ra", type: "verb", example: "What happens if we change the input?" },
        ],
        tags: ["hỏi đáp", "EXPANSION_1"],
      },
      {
        en: "Please compare your result with your partner and discuss any differences.",
        vi: "Các em hãy so sánh kết quả với bạn bên cạnh và thảo luận điểm khác nhau.",
        ipa: "/pliːz kəmˈper jʊr rɪˈzʌlt wɪð jʊr ˈpɑːrtnər ænd dɪˈskʌs ˈeni ˈdɪfrənsɪz/",
        pattern: "Please compare [A] with [B] and discuss + [noun].",
        grammar: "Cấu trúc 'compare A with B' (so sánh A với B).",
        usage: "Hoạt động kiểm tra chéo",
        teaching: "Dùng sau khi học sinh tự làm xong phiếu bài tập cá nhân.",
        note: "Nhấn trọng âm vào âm 2 của 'compare' (/kəmˈper/).",
        example: "Compare your diagram with the textbook version.",
        vocab: [
          { word: "compare", ipa: "/kəmˈper/", vi: "so sánh", type: "verb", example: "Compare these two methods." },
          { word: "difference", ipa: "/ˈdɪfrəns/", vi: "điểm khác biệt", type: "noun", example: "Spot the main difference." },
        ],
        tags: ["thảo luận", "EXPANSION_1"],
      },
      {
        en: `If you are unsure about ${englishTerm}, raise your hand and ask me.`,
        vi: `Nếu các em chưa chắc chắn về ${topicTerm}, hãy giơ tay hỏi thầy/cô nhé.`,
        ipa: "/ɪf juː ɑːr ʌnˈʃʊr əˈbaʊt ... reɪz jʊr hænd ænd æsk miː/",
        pattern: "If you are unsure about + [topic], + [imperative].",
        grammar: "Câu điều kiện loại 1 kết hợp câu mệnh lệnh hỗ trợ học sinh.",
        usage: "Hỗ trợ học sinh gặp khó khăn",
        teaching: "Tạo không khí cởi mở trong giờ thực hành.",
        note: "Phát âm rõ 'raise' (/reɪz/).",
        example: "If you finish early, try exercise number three.",
        vocab: [
          { word: "unsure", ipa: "/ʌnˈʃʊr/", vi: "chưa chắc chắn", type: "adjective", example: "Ask if you are unsure." },
          { word: "raise your hand", ipa: "/reɪz jʊr hænd/", vi: "giơ tay", type: "phrase", example: "Please raise your hand before speaking." },
        ],
        tags: ["tương tác", "EXPANSION_1"],
      },
      {
        en: "Before we move on, let's summarize the two main points we just learned.",
        vi: "Trước khi sang phần tiếp theo, hãy cùng tóm tắt hai ý chính vừa học.",
        ipa: "/bɪˈfɔːr wiː muːv ɒn, lets ˈsʌməraɪz ðə tuː meɪn pɔɪnts/",
        pattern: "Before we move on, let's summarize + [key points].",
        grammar: "Cụm 'move on' nghĩa là chuyển sang nội dung tiếp theo.",
        usage: "Chuyển ý & chốt kiến thức",
        teaching: "Dùng ở cuối mỗi mục lớn trong giáo án để hệ thống hóa.",
        note: "Ngắt nghỉ rõ sau dấu phẩy ở 'move on'.",
        example: "Before we finish, let's review the homework.",
        vocab: [
          { word: "move on", ipa: "/muːv ɒn/", vi: "chuyển sang phần tiếp theo", type: "phrasal verb", example: "Let's move on to part two." },
          { word: "summarize", ipa: "/ˈsʌməraɪz/", vi: "tóm tắt", type: "verb", example: "Summarize the lesson in three lines." },
        ],
        tags: ["tổng kết", "EXPANSION_1"],
      },
    ],
    EXPANSION_2: [
      {
        en: `To understand ${englishTerm} clearly, we need to examine how each component interacts within the system.`,
        vi: `Để hiểu rõ ${topicTerm}, chúng ta cần xem xét cách từng thành phần tương tác bên trong hệ thống.`,
        ipa: "/tuː ˌʌndərˈstænd ... ˈklɪrli, wiː niːd tuː ɪɡˈzæmɪn haʊ iːtʃ kəmˈpoʊnənt ˌɪntərˈækts/",
        pattern: "To understand [concept] clearly, we need to examine + [mechanism].",
        grammar: "Mệnh đề chỉ mục đích 'To + V' ở đầu câu giúp diễn đạt mạch lạc.",
        usage: "Giải thích nguyên lý chuyên môn",
        teaching: "Dùng khi phân tích sâu cấu trúc bài học cho học sinh khá giỏi.",
        note: "Chú ý trọng âm từ 'component' (/kəmˈpoʊnənt/) và 'interact' (/ˌɪntərˈækt/).",
        example: "To understand the formula clearly, examine each variable.",
        vocab: [
          { word: "component", ipa: "/kəmˈpoʊnənt/", vi: "thành phần", type: "noun", example: "Each component has a clear role." },
          { word: "interact", ipa: "/ˌɪntərˈækt/", vi: "tương tác", type: "verb", example: "Hardware and software interact constantly." },
        ],
        tags: ["nguyên lý", "EXPANSION_2", subjectName],
      },
      {
        en: "Notice that changing one input parameter directly affects the final outcome.",
        vi: "Các em hãy chú ý rằng việc thay đổi một tham số đầu vào sẽ ảnh hưởng trực tiếp tới kết quả cuối cùng.",
        ipa: "/ˈnoʊtɪs ðæt ˈtʃeɪndʒɪŋ wʌn ˈɪnpʊt pəˈræmɪtər daɪˈrektli əˈfekts ðə ˈfaɪnəl ˈaʊtkʌm/",
        pattern: "Notice that + [V-ing clause] + directly affects + [result].",
        grammar: "Cụm danh động từ 'changing one input parameter' đóng vai trò chủ ngữ.",
        usage: "Phân tích mối quan hệ nhân quả",
        teaching: "Minh họa khi thử nghiệm thay đổi dữ liệu hoặc điều kiện bài toán.",
        note: "Phân biệt động từ 'affect' (ảnh hưởng) với danh từ 'effect' (tác động).",
        example: "Notice that increasing mass directly affects acceleration.",
        vocab: [
          { word: "parameter", ipa: "/pəˈræmɪtər/", vi: "tham số", type: "noun", example: "Adjust the initial parameter." },
          { word: "outcome", ipa: "/ˈaʊtkʌm/", vi: "kết quả cuối cùng", type: "noun", example: "Predict the expected outcome." },
        ],
        tags: ["phân tích", "EXPANSION_2"],
      },
      {
        en: "A common mistake students make is skipping the verification step before concluding.",
        vi: "Một lỗi phổ biến học sinh hay mắc phải là bỏ qua bước kiểm chứng trước khi kết luận.",
        ipa: "/ə ˈkɒmən mɪˈsteɪk ˈstuːdənts meɪk ɪz ˈskɪpɪŋ ðə ˌverɪfɪˈkeɪʃən step/",
        pattern: "A common mistake students make is + [V-ing].",
        grammar: "Mệnh đề quan hệ rút gọn 'students make' bổ nghĩa cho 'mistake'.",
        usage: "Lưu ý lỗi sai thường gặp",
        teaching: "Nhấn mạnh điểm học sinh dễ nhầm khi làm bài kiểm tra.",
        note: "Ngắt nhẹ sau 'students make' để câu nghe rõ ràng.",
        example: "A common mistake is forgetting the stopping condition.",
        vocab: [
          { word: "verification", ipa: "/ˌverɪfɪˈkeɪʃən/", vi: "sự kiểm chứng", type: "noun", example: "Run a quick verification check." },
          { word: "conclude", ipa: "/kənˈkluːd/", vi: "kết luận", type: "verb", example: "Check the evidence before concluding." },
        ],
        tags: ["lỗi thường gặp", "EXPANSION_2"],
      },
    ],
    EXPANSION_3: [
      {
        en: `Integrating real-world case studies into ${lessonTitle} enables students to connect abstract theory with practical problem-solving.`,
        vi: `Lồng ghép tình huống thực tiễn vào bài "${lessonTitle}" giúp học sinh kết nối lý thuyết trừu tượng với kỹ năng giải quyết vấn đề thực tế.`,
        ipa: "/ˈɪntɪɡreɪtɪŋ rɪəl-wɜːrld keɪs ˈstʌdiz ... ɪˈneɪblz ˈstuːdənts tuː kəˈnekt/",
        pattern: "Integrating [approach] into [lesson] enables students to + [outcome].",
        grammar: "Cấu trúc học thuật 'enable somebody to do something' rất chuẩn khi viết báo cáo.",
        usage: "Thuyết trình chuyên đề & hội thảo giáo dục",
        teaching: "Dùng khi chia sẻ kinh nghiệm giảng dạy với đồng nghiệp hoặc hội đồng chuyên môn.",
        note: "Giữ nhịp đọc chậm rãi, nhấn vào 'real-world case studies' và 'practical problem-solving'.",
        example: "Integrating visual models enables learners to grasp complex principles faster.",
        vocab: [
          { word: "case study", ipa: "/keɪs ˈstʌdi/", vi: "tình huống nghiên cứu thực tế", type: "noun phrase", example: "We analyzed a local case study." },
          { word: "abstract theory", ipa: "/ˈæbstrækt ˈθɪəri/", vi: "lý thuyết trừu tượng", type: "noun phrase", example: "Bridge abstract theory and practice." },
        ],
        tags: ["học thuật", "thuyết trình", "EXPANSION_3"],
      },
      {
        en: `From a pedagogical perspective, scaffolding ${englishTerm} from concrete examples to formal definitions reduces cognitive load.`,
        vi: `Dưới góc độ sư phạm, dẫn dắt nội dung ${topicTerm} từ ví dụ trực quan đến định nghĩa chính thức giúp giảm tải nhận thức cho học sinh.`,
        ipa: "/frɒm ə ˌpedəˈɡɒdʒɪkəl pərˈspektɪv, ˈskæfoʊldɪŋ ... rɪˈduːsɪz ˈkɒɡnətɪv loʊd/",
        pattern: "From a pedagogical perspective, + [V-ing] + reduces/enhances + [impact].",
        grammar: "Cụm trạng ngữ học thuật mở đầu 'From a pedagogical perspective,' tạo sắc thái chuyên nghiệp.",
        usage: "Báo cáo sáng kiến kinh nghiệm & thảo luận học thuật",
        teaching: "Trình bày lý do chọn phương pháp dạy học theo từng bước.",
        note: "Luyện phát âm rõ 'pedagogical' (/ˌpedəˈɡɒdʒɪkəl/) và 'cognitive' (/ˈkɒɡnətɪv/).",
        example: "From a pedagogical perspective, peer review strengthens retention.",
        vocab: [
          { word: "pedagogical perspective", ipa: "/ˌpedəˈɡɒdʒɪkəl pərˈspektɪv/", vi: "góc độ sư phạm", type: "noun phrase", example: "Evaluate the tool from a pedagogical perspective." },
          { word: "cognitive load", ipa: "/ˈkɒɡnətɪv loʊd/", vi: "tải nhận thức", type: "noun phrase", example: "Short sentences reduce cognitive load." },
        ],
        tags: ["sư phạm", "hội thảo", "EXPANSION_3"],
      },
    ],
  };
}

function inferDomainTerm(subjectName: string, lessonTitle: string): {
  viTerm: string;
  enTerm: string;
  concepts: string[];
  terms: { term: string; vietnamese: string }[];
} {
  const lower = `${subjectName} ${lessonTitle}`.toLowerCase();
  if (lower.includes("hệ điều hành")) {
    return {
      viTerm: "hệ điều hành",
      enTerm: "operating systems",
      concepts: [
        "Vai trò cầu nối giữa phần cứng và người dùng của hệ điều hành",
        "Quản lí tệp tin, tiến trình và thiết bị ngoại vi",
        "So sánh hệ điều hành máy tính cá nhân và thiết bị di động",
      ],
      terms: [
        { term: "operating system", vietnamese: "hệ điều hành" },
        { term: "hardware", vietnamese: "phần cứng" },
        { term: "user interface", vietnamese: "giao diện người dùng" },
        { term: "open-source software", vietnamese: "phần mềm nguồn mở" },
      ],
    };
  }
  if (lower.includes("mạng") || lower.includes("router") || lower.includes("lan")) {
    return {
      viTerm: "mạng máy tính và thiết bị mạng",
      enTerm: "computer networks",
      concepts: [
        "Cấu trúc mạng cục bộ LAN trong phòng tin học",
        "Chức năng của Switch, Router và Access Point",
        "Chia sẻ dữ liệu và thiết bị an toàn trong mạng nội bộ",
      ],
      terms: [
        { term: "local area network (LAN)", vietnamese: "mạng cục bộ" },
        { term: "router", vietnamese: "bộ định tuyến" },
        { term: "switch", vietnamese: "bộ chuyển mạch" },
        { term: "bandwidth", vietnamese: "băng thông" },
      ],
    };
  }
  if (lower.includes("parabol") || lower.includes("bậc hai") || lower.includes("toán")) {
    return {
      viTerm: "hàm số bậc hai và đồ thị Parabol",
      enTerm: "quadratic functions",
      concepts: [
        "Dạng tổng quát hàm số bậc hai y = ax² + bx + c",
        "Xác định tọa độ đỉnh (vertex) và trục đối xứng",
        "Mối liên hệ giữa dấu hệ số a và chiều bề lõm parabol",
      ],
      terms: [
        { term: "quadratic function", vietnamese: "hàm số bậc hai" },
        { term: "parabola", vietnamese: "đường parabol" },
        { term: "vertex", vietnamese: "đỉnh parabol" },
        { term: "axis of symmetry", vietnamese: "trục đối xứng" },
      ],
    };
  }
  if (lower.includes("newton") || lower.includes("vật lí") || lower.includes("lực")) {
    return {
      viTerm: "các định luật Newton về chuyển động",
      enTerm: "Newton's laws of motion",
      concepts: [
        "Quán tính và trạng thái cân bằng lực",
        "Mối liên hệ giữa hợp lực, khối lượng và gia tốc",
        "Thí nghiệm minh họa lực ma sát trong lớp học",
      ],
      terms: [
        { term: "inertia", vietnamese: "quán tính" },
        { term: "net force", vietnamese: "hợp lực" },
        { term: "acceleration", vietnamese: "gia tốc" },
        { term: "friction", vietnamese: "lực ma sát" },
      ],
    };
  }

  return {
    viTerm: lessonTitle || `kiến thức môn ${subjectName}`,
    enTerm: "this topic",
    concepts: [
      `Khái niệm cốt lõi của bài "${lessonTitle}"`,
      `Các thuật ngữ trọng tâm môn ${subjectName}`,
      "Tình huống giải thích ví dụ và hỏi đáp trên lớp",
    ],
    terms: [
      { term: "core concept", vietnamese: "khái niệm cốt lõi" },
      { term: "key term", vietnamese: "thuật ngữ trọng tâm" },
      { term: "classroom example", vietnamese: "ví dụ trên lớp" },
    ],
  };
}

export function buildDemoAnalysis(input: {
  subjectName: string;
  lessonTitle: string;
}): DocumentAnalysisOutput {
  const domain = inferDomainTerm(input.subjectName, input.lessonTitle);
  return {
    lesson_title: input.lessonTitle,
    english_title: `Teaching ${domain.enTerm} (${input.subjectName})`,
    core_concepts: domain.concepts,
    key_terms: domain.terms,
    classroom_situations: [
      "Mở đầu tiết học và giới thiệu mục tiêu bài mới",
      "Giải thích khái niệm trọng tâm kèm ví dụ trên bảng",
      "Tổ chức hoạt động thảo luận cặp/nhóm và kiểm tra mức độ hiểu bài",
      "Tổng kết kiến thức cốt lõi cuối tiết học",
    ],
  };
}

export function generateDemoItemsForLevel(params: {
  subjectName: string;
  lessonTitle: string;
  sourceReference: string;
  level: LearningLevel;
  count: number;
  goal: AiGeneratorGoal;
  startIndex?: number;
  existingEnglish?: string[];
}): AiLearningItem[] {
  const domain = inferDomainTerm(params.subjectName, params.lessonTitle);
  const templates = getTemplatesByLevel(
    params.subjectName,
    params.lessonTitle,
    domain.viTerm,
    domain.enTerm
  )[params.level];

  const existingSet = new Set(
    (params.existingEnglish ?? []).map((s) => s.toLowerCase().trim())
  );

  const items: AiLearningItem[] = [];
  const difficultyByLevel: Record<LearningLevel, "easy" | "medium" | "challenging"> = {
    CORE: "easy",
    EXPANSION_1: "easy",
    EXPANSION_2: "medium",
    EXPANSION_3: "challenging",
  };

  const variationPrefixes: Record<LearningLevel, string[]> = {
    CORE: ["Now, ", "Class, ", "Remember: ", "First, ", "Next, "],
    EXPANSION_1: ["In this activity, ", "For this part, ", "Next, ", "To practice, "],
    EXPANSION_2: ["Specifically, ", "In practice, ", "More importantly, "],
    EXPANSION_3: ["Furthermore, ", "In addition, ", "Consequently, "],
  };

  let cursor = params.startIndex ?? 0;
  let guard = 0;

  while (items.length < params.count && guard < params.count * 4) {
    guard += 1;
    const tpl = templates[cursor % templates.length];
    const cycle = Math.floor(cursor / templates.length);
    cursor += 1;

    let en = tpl.en;
    let vi = tpl.vi;
    if (cycle > 0) {
      const prefixes = variationPrefixes[params.level];
      const prefix = prefixes[(cycle - 1) % prefixes.length];
      en = `${prefix}${tpl.en.charAt(0).toLowerCase()}${tpl.en.slice(1)}`;
      vi = `(Biến thể ${cycle}) ${tpl.vi}`;
    }

    if (existingSet.has(en.toLowerCase().trim())) {
      continue;
    }
    existingSet.add(en.toLowerCase().trim());

    items.push({
      id: `demo-${params.level.toLowerCase()}-${Date.now()}-${items.length + 1}`,
      english_sentence: en,
      vietnamese_translation: vi,
      ipa: tpl.ipa,
      vocabulary: tpl.vocab.map((v) => ({
        word: v.word,
        ipa: v.ipa,
        vietnamese_meaning: v.vi,
        word_type: v.type,
        example: v.example,
      })),
      grammar_explanation: tpl.grammar,
      sentence_pattern: tpl.pattern,
      usage_context: `${tpl.usage} • Mục tiêu: ${params.goal}`,
      teaching_context: tpl.teaching,
      level: params.level,
      difficulty: difficultyByLevel[params.level],
      tags: Array.from(new Set([...tpl.tags, params.goal])),
      source_lesson: params.lessonTitle,
      source_reference: params.sourceReference,
      example: tpl.example,
      teacher_note: tpl.note,
      confidence: Number((0.91 - Math.min(0.08, cycle * 0.02)).toFixed(2)),
      source_relevance: Number((0.93 - Math.min(0.07, cycle * 0.02)).toFixed(2)),
      is_favorite: false,
    });
  }

  return items;
}
