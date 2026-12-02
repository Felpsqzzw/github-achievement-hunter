import { GitHubLogin } from "@devquest/github-client";
import { NextResponse } from "next/server";
import { toApiError } from "@/lib/errors";
import { getReport } from "@/lib/report";

export async function GET(_request: Request, context: { params: Promise<{ login: string }> }) {
  const { login } = await context.params;
  try {
    const report = await getReport(GitHubLogin.parse(login));
    return NextResponse.json(report, {
      headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" },
    });
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status >= 500) {
      console.error(JSON.stringify({ event: "achievements_failed", login, error: String(error) }));
    }
    const headers: Record<string, string> = {};
    if (apiError.retryAfterSeconds) headers["Retry-After"] = String(apiError.retryAfterSeconds);
    return NextResponse.json({ error: apiError.code, message: apiError.message }, { status: apiError.status, headers });
  }
}
