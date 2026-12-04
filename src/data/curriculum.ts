import type { CourseItem, TopicItem } from "@/types";

export const DEMO_COURSES: CourseItem[] = [
  {
    id: "course-inf-11",
    subjectId: "sub-informatics",
    title: "Tin học 11 – Kết nối tri thức",
    description:
      "Chương trình Tin học lớp 11 THPT gồm hệ điều hành, mạng máy tính, Internet, an toàn thông tin và ứng dụng thực tiễn.",
    gradeLevel: "Lớp 11",
    orderIndex: 0,
    isActive: true,
    createdAt: "15/10/2026",
  },
  {
    id: "course-inf-10",
    subjectId: "sub-informatics",
    title: "Tin học 10 – Lập trình Python cơ bản",
    description:
      "Kiến thức nền tảng về thuật toán, biến, rẽ nhánh và cấu trúc lặp trong Python.",
    gradeLevel: "Lớp 10",
    orderIndex: 1,
    isActive: false,
    createdAt: "12/10/2026",
  },
  {
    id: "course-math-10",
    subjectId: "sub-math",
    title: "Toán 10 – Đại số & Đồ thị hàm số",
    description:
      "Các chuyên đề về hàm số bậc hai, đồ thị parabol và ứng dụng giải bài toán thực tế.",
    gradeLevel: "Lớp 10",
    orderIndex: 0,
    isActive: true,
    createdAt: "15/10/2026",
  },
  {
    id: "course-phy-10",
    subjectId: "sub-physics",
    title: "Vật lí 10 – Động lực học & Cơ học",
    description:
      "Tổng hợp định luật Newton, lực ma sát và thí nghiệm minh họa cơ học trên lớp.",
    gradeLevel: "Lớp 10",
    orderIndex: 0,
    isActive: true,
    createdAt: "18/10/2026",
  },
];

export const DEMO_TOPICS: TopicItem[] = [
  // === Tin học 11 – Kết nối tri thức (5 chủ đề chuẩn) ===
  {
    id: "topic-inf11-os",
    courseId: "course-inf-11",
    subjectId: "sub-informatics",
    title: "Hệ điều hành",
    description:
      "Vai trò của hệ điều hành máy tính, thiết bị di động, phần mềm nguồn mở và quản lí tài nguyên.",
    orderIndex: 0,
    createdAt: "15/10/2026",
  },
  {
    id: "topic-inf11-net",
    courseId: "course-inf-11",
    subjectId: "sub-informatics",
    title: "Mạng máy tính",
    description:
      "Thiết bị mạng (Switch, Router, Access Point), mạng LAN và nguyên tắc kết nối chia sẻ dữ liệu.",
    orderIndex: 1,
    createdAt: "15/10/2026",
  },
  {
    id: "topic-inf11-web",
    courseId: "course-inf-11",
    subjectId: "sub-informatics",
    title: "Internet",
    description:
      "Dịch vụ Internet, địa chỉ IP, hệ thống tên miền DNS, lưu trữ đám mây và truyền thông số.",
    orderIndex: 2,
    createdAt: "16/10/2026",
  },
  {
    id: "topic-inf11-sec",
    courseId: "course-inf-11",
    subjectId: "sub-informatics",
    title: "An toàn thông tin",
    description:
      "Bảo mật mật khẩu, xác thực hai lớp (2FA), phòng tránh lừa đảo trực tuyến và ứng xử trên không gian mạng.",
    orderIndex: 3,
    createdAt: "16/10/2026",
  },
  {
    id: "topic-inf11-app",
    courseId: "course-inf-11",
    subjectId: "sub-informatics",
    title: "Ứng dụng Tin học",
    description:
      "Tìm kiếm thông tin hiệu quả, công cụ cộng tác trực tuyến và thực hành giải quyết vấn đề với phần mềm.",
    orderIndex: 4,
    createdAt: "17/10/2026",
  },

  // === Tin học 10 ===
  {
    id: "topic-inf10-algo",
    courseId: "course-inf-10",
    subjectId: "sub-informatics",
    title: "Thuật toán và Cấu trúc lặp",
    description: "Thiết kế thuật toán cơ bản và lập trình vòng lặp for/while trong Python.",
    orderIndex: 0,
    createdAt: "12/10/2026",
  },

  // === Toán 10 ===
  {
    id: "topic-math10-quad",
    courseId: "course-math-10",
    subjectId: "sub-math",
    title: "Hàm số bậc hai và Đồ thị",
    description: "Khảo sát đỉnh, trục đối xứng và hướng bề lõm của đồ thị Parabol.",
    orderIndex: 0,
    createdAt: "15/10/2026",
  },

  // === Vật lí 10 ===
  {
    id: "topic-phy10-newton",
    courseId: "course-phy-10",
    subjectId: "sub-physics",
    title: "Ba định luật Newton",
    description: "Quán tính, mối quan hệ giữa lực – khối lượng – gia tốc và tương tác giữa các vật.",
    orderIndex: 0,
    createdAt: "18/10/2026",
  },
];
