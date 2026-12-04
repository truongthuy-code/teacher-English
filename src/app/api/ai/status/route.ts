import { NextResponse } from "next/server";
import { getSafeAiRuntimeInfo } from "@/lib/ai/config";

export async function GET() {
  return NextResponse.json(getSafeAiRuntimeInfo());
}
