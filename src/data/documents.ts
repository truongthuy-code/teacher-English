import type { DocumentItem } from "@/types";

export const DEMO_DOCUMENTS: DocumentItem[] = [
  {
    id: "doc-01",
    title: "Giáo án Bài 12: Thuật toán và Cấu trúc lặp trong Python",
    fileName: "GiaoAn_TinHoc10_Bai12_VongLapPython.docx",
    fileType: "DOCX",
    fileSizeBytes: 1468006,
    fileSizeLabel: "1.4 MB",
    subjectId: "sub-informatics",
    subjectName: "Tin học",
    courseId: "course-inf-10",
    courseTitle: "Tin học 10 – Lập trình Python cơ bản",
    topicId: "topic-inf10-algo",
    topicTitle: "Thuật toán và Cấu trúc lặp",
    lessonId: "lesson-informatics-01",
    lessonTitle: "Thuật toán và Cấu trúc lặp trong Python",
    gradeLevel: "Lớp 10",
    pageCount: 4,
    extractedText: `# BÀI 12: THUẬT TOÁN VÀ CẤU TRÚC LẶP TRONG PYTHON

## I. Mục tiêu bài học
- Hiểu khái niệm vòng lặp (loop) và vai trò của biến đếm (counter variable).
- Phân biệt vòng lặp với số lần biết trước (for loop) và chưa biết trước (while loop).
- Viết được chương trình Python tính tổng các số tự nhiên từ 1 đến n.

## II. Bảng so sánh cấu trúc lặp
| Loại vòng lặp | Khi nào sử dụng | Lưu ý quan trọng |
| for loop | Biết trước số bước lặp | Dùng với hàm range() |
| while loop | Lặp theo điều kiện dừng | Cần cập nhật biến để tránh infinite loop |

## III. Hoạt động thực hành trên phòng máy
1. Giáo viên yêu cầu học sinh mở trình soạn thảo mã nguồn (code editor).
2. Chạy ví dụ mẫu và kiểm tra kết quả hiển thị (output) trên màn hình.`,
    uploadedAt: "Hôm nay, 08:30",
    status: "ready",
    processingStatus: "completed",
    extractedSentences: 24,
    generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
    summary:
      "Tài liệu giới thiệu cấu trúc vòng lặp for/while, điều kiện dừng và bài tập thực hành tính tổng dãy số.",
  },
  {
    id: "doc-02",
    title: "Slide bài giảng: Hàm số bậc hai và Đồ thị Parabol",
    fileName: "Toan10_HamSoBacHai_Parabol.pptx",
    fileType: "PPTX",
    fileSizeBytes: 3984588,
    fileSizeLabel: "3.8 MB",
    subjectId: "sub-math",
    subjectName: "Toán",
    courseId: "course-math-10",
    courseTitle: "Toán 10 – Đại số & Đồ thị hàm số",
    topicId: "topic-math10-quad",
    topicTitle: "Hàm số bậc hai và Đồ thị",
    lessonId: "lesson-math-01",
    lessonTitle: "Hàm số bậc hai và Đồ thị Parabol",
    gradeLevel: "Lớp 10",
    pageCount: 3,
    extractedText: `--- Slide 1 ---
HÀM SỐ BẬC HAI VÀ ĐỒ THỊ PARABOL
Dạng tổng quát: y = ax² + bx + c (a ≠ 0)
Mục tiêu: Nhận diện đồ thị parabol, đỉnh (vertex) và trục đối xứng (axis of symmetry).

--- Slide 2 ---
HƯỚNG BỀ LÕM CỦA PARABOL
- Khi hệ số a > 0 (leading coefficient is positive): bề lõm hướng lên trên (opens upward).
- Khi hệ số a < 0: bề lõm hướng xuống dưới (opens downward).

--- Slide 3 ---
HOẠT ĐỘNG NHÓM
Vẽ đồ thị y = x² - 2x - 3 và chỉ rõ tọa độ đỉnh trên bảng.`,
    uploadedAt: "Hôm qua, 19:15",
    status: "ready",
    processingStatus: "completed",
    extractedSentences: 20,
    generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
    summary:
      "Trình bày định nghĩa hàm số bậc hai, cách tìm đỉnh, trục đối xứng và hướng dẫn học sinh vẽ đồ thị.",
  },
  {
    id: "doc-03",
    title: "Phiếu học tập: Ba định luật Newton về chuyển động",
    fileName: "VatLi10_BaDinhLuatNewton.pdf",
    fileType: "PDF",
    fileSizeBytes: 2202009,
    fileSizeLabel: "2.1 MB",
    subjectId: "sub-physics",
    subjectName: "Vật lí",
    courseId: "course-phy-10",
    courseTitle: "Vật lí 10 – Động lực học & Cơ học",
    topicId: "topic-phy10-newton",
    topicTitle: "Ba định luật Newton",
    lessonId: "lesson-physics-01",
    lessonTitle: "Ba định luật Newton về chuyển động",
    gradeLevel: "Lớp 10",
    pageCount: 2,
    extractedText: `--- Trang 1 ---
PHIẾU HỌC TẬP VẬT LÍ 10: BA ĐỊNH LUẬT NEWTON
1. Định luật I Newton (Quán tính - Inertia): Vật giữ nguyên trạng thái đứng yên hoặc chuyển động thẳng đều nếu hợp lực tác dụng bằng 0.
2. Định luật II Newton: Gia tốc (acceleration) tỉ lệ thuận với hợp lực (net force) và tỉ lệ nghịch với khối lượng (mass).

--- Trang 2 ---
THÍ NGHIỆM MINH HỌA TRÊN LỚP
Đẩy xe trượt trên mặt bàn ít ma sát (low-friction surface) và quan sát quãng đường dừng lại.`,
    uploadedAt: "3 ngày trước",
    status: "ready",
    processingStatus: "completed",
    extractedSentences: 18,
    generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2", "EXPANSION_3"],
    summary:
      "Hệ thống khái niệm quán tính, mối liên hệ giữa lực – khối lượng – gia tốc và ví dụ thực tế trong lớp học.",
  },
  {
    id: "doc-04",
    title: "Tài liệu chuyên đề: An toàn thông tin và Mật khẩu mạnh",
    fileName: "ChuyenDe_AnToanThongTin_THPT.pdf",
    fileType: "PDF",
    fileSizeBytes: 1992294,
    fileSizeLabel: "1.9 MB",
    subjectId: "sub-informatics",
    subjectName: "Tin học",
    courseId: "course-inf-11",
    courseTitle: "Tin học 11 – Kết nối tri thức",
    topicId: "topic-inf11-sec",
    topicTitle: "An toàn thông tin",
    lessonId: "lesson-inf11-sec-01",
    lessonTitle: "Bảo mật tài khoản và phòng chống lừa đảo trực tuyến",
    gradeLevel: "Lớp 11",
    pageCount: 5,
    extractedText: `--- Trang 1 ---
CHUYÊN ĐỀ TIN HỌC 11: AN TOÀN THÔNG TIN VÀ PHÒNG CHỐNG PHISHING
- Quy tắc tạo mật khẩu mạnh (strong password) và kích hoạt xác thực hai lớp (2FA).
- Nhận diện email, tin nhắn chứa liên kết đáng ngờ (suspicious links).`,
    uploadedAt: "5 ngày trước",
    status: "processing",
    processingStatus: "processing",
    extractedSentences: 12,
    generatedLevels: ["CORE", "EXPANSION_1"],
    summary:
      "Đang hoàn tất phân tích phần EXPANSION 2 & 3 cho chủ đề bảo mật tài khoản và phòng tránh lừa đảo trực tuyến.",
  },
  {
    id: "doc-05",
    title: "Giáo án Thực hành: Mạch điện nối tiếp và song song",
    fileName: "VatLi11_MachDienThucHanh.docx",
    fileType: "DOCX",
    fileSizeBytes: 1258291,
    fileSizeLabel: "1.2 MB",
    subjectId: "sub-physics",
    subjectName: "Vật lí",
    courseId: "course-phy-10",
    courseTitle: "Vật lí 10 – Động lực học & Cơ học",
    lessonId: "lesson-physics-01",
    lessonTitle: "Ba định luật Newton về chuyển động",
    gradeLevel: "Lớp 11",
    pageCount: 3,
    extractedText: `# THỰC HÀNH MẠCH ĐIỆN NỐI TIẾP VÀ SONG SONG
1. Kiểm tra nguồn điện an toàn trước khi đóng công tắc.
2. Đọc số chỉ ampe kế và vôn kế trên sơ đồ mạch điện.`,
    uploadedAt: "1 tuần trước",
    status: "ready",
    processingStatus: "completed",
    extractedSentences: 16,
    generatedLevels: ["CORE", "EXPANSION_1", "EXPANSION_2"],
    summary:
      "Hướng dẫn lắp mạch điện an toàn, đọc số đo ampe kế – vôn kế và so sánh cường độ dòng điện.",
  },
];
