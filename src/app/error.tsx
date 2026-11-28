"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/state-banner";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Teacher English AI runtime error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4">
      <ErrorBanner
        title="Đã xảy ra lỗi ngoài ý muốn"
        description="Hệ thống gặp sự cố tạm thời khi hiển thị trang này. Bạn có thể thử tải lại."
        action={
          <Button variant="outline" size="sm" onClick={() => reset()}>
            Thử lại
          </Button>
        }
      />
    </div>
  );
}
