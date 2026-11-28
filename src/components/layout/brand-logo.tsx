import Link from "next/link";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ href = "/", compact = false, className }: BrandLogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40",
        className
      )}
    >
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M4 7.5L12 4L20 7.5L12 11L4 7.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7 9.5V15.2C7 16.4 9.2 18 12 18C14.8 18 17 16.4 17 15.2V9.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm ring-1 ring-blue-100">
          <Sparkles className="h-2.5 w-2.5" />
        </span>
      </div>

      {!compact ? (
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Teacher English <span className="text-blue-600">AI</span>
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            Học tiếng Anh từ giáo án
          </span>
        </div>
      ) : null}
    </Link>
  );
}
