import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/settings-view";
import { learningRepository } from "@/services/learning/demo-repository";

export const metadata: Metadata = {
  title: "Cài đặt",
};

export default function SettingsPage() {
  const teacher = learningRepository.getTeacherProfile();
  return <SettingsView initialProfile={teacher} />;
}
