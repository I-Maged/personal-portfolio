import { NextResponse, type NextRequest } from "next/server";
import { reembedAllArticles } from "@/lib/blog/reembed";
import { isAuthorizedCron } from "@/lib/security";

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  if (
    !isAuthorizedCron(
      request.headers.get("authorization"),
      process.env.CRON_SECRET,
    )
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await reembedAllArticles();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Blog article re-embedding failed", error);
    return NextResponse.json(
      { error: "Blog article re-embedding failed" },
      { status: 500 },
    );
  }
}
