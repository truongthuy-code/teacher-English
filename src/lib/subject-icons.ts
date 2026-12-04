import {
  Atom,
  BookOpenText,
  Calculator,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Languages,
  Laptop,
  Scale,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { SubjectIconKey } from "@/types";

export const SUBJECT_ICON_OPTIONS: {
  key: SubjectIconKey;
  label: string;
  icon: LucideIcon;
}[] = [
  { key: "laptop", label: "Tin học / Máy tính", icon: Laptop },
  { key: "calculator", label: "Toán học", icon: Calculator },
  { key: "atom", label: "Vật lí / Khoa học", icon: Atom },
  { key: "flask", label: "Hóa học", icon: FlaskConical },
  { key: "dna", label: "Sinh học", icon: Dna },
  { key: "book", label: "Ngữ văn / Đọc hiểu", icon: BookOpenText },
  { key: "landmark", label: "Lịch sử", icon: Landmark },
  { key: "globe", label: "Địa lí", icon: Globe2 },
  { key: "languages", label: "Ngoại ngữ", icon: Languages },
  { key: "wrench", label: "Công nghệ / Kỹ thuật", icon: Wrench },
  { key: "scale", label: "Kinh tế & Pháp luật", icon: Scale },
  { key: "sparkles", label: "Chuyên đề khác", icon: Sparkles },
];

const ICON_BY_KEY: Record<SubjectIconKey, LucideIcon> = {
  laptop: Laptop,
  calculator: Calculator,
  atom: Atom,
  flask: FlaskConical,
  dna: Dna,
  book: BookOpenText,
  landmark: Landmark,
  globe: Globe2,
  languages: Languages,
  wrench: Wrench,
  scale: Scale,
  sparkles: Sparkles,
};

const SLUG_TO_ICON_KEY: Record<string, SubjectIconKey> = {
  "tin-hoc": "laptop",
  toan: "calculator",
  "vat-li": "atom",
  "hoa-hoc": "flask",
  "sinh-hoc": "dna",
  "ngu-van": "book",
  "lich-su": "landmark",
  "dia-li": "globe",
  "tieng-anh": "languages",
  "cong-nghe": "wrench",
  "giao-duc-kinh-te-va-phap-luat": "scale",
  "mon-hoc-khac": "sparkles",
};

export function getSubjectIcon(slugOrKey: string): LucideIcon {
  if (slugOrKey in ICON_BY_KEY) {
    return ICON_BY_KEY[slugOrKey as SubjectIconKey];
  }
  const mappedKey = SLUG_TO_ICON_KEY[slugOrKey];
  if (mappedKey) {
    return ICON_BY_KEY[mappedKey];
  }
  return BookOpenText;
}
