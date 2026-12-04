import type { Metadata } from "next";
import { DocumentsView } from "@/components/documents/documents-view";

export const metadata: Metadata = {
  title: "Kho tài liệu",
};

export default function DocumentsPage() {
  return <DocumentsView />;
}
