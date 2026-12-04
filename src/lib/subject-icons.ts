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

const SUBJECT_ICON_MAP: Record<string, LucideIcon> = {
  "tin-hoc": Laptop,
  toan: Calculator,
  "vat-li": Atom,
  "hoa-hoc": FlaskConical,
  "sinh-hoc": Dna,
  "ngu-van": BookOpenText,
  "lich-su": Landmark,
  "dia-li": Globe2,
  "tieng-anh": Languages,
  "cong-nghe": Wrench,
  "giao-duc-kinh-te-va-phap-luat": Scale,
  "mon-hoc-khac": Sparkles,
};

export function getSubjectIcon(slug: string): LucideIcon {
  return SUBJECT_ICON_MAP[slug] ?? BookOpenText;
}
