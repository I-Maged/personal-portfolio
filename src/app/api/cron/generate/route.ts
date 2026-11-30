import { NextResponse, type NextRequest } from "next/server";
import { runDailyArticle } from "@/lib/blog/generation";
import { isAuthorizedCron } from "@/lib/security";

export const maxDuration = 120;

export async function GET(request: NextRequest) {
  if (
    !isAuthorizedCron(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runDailyArticle();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Daily blog article generation failed", error);
    return NextResponse.json(
      { error: "Daily article generation failed" },
      { status: 500 },
    );
  }
}
