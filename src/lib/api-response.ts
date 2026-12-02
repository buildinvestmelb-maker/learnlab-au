import { NextResponse } from "next/server";
import { DatabaseUnavailableError } from "@/lib/db";

export function okJson<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function errorJson(
  message: string,
  status = 400,
  extra?: { fieldErrors?: Record<string, string>; retryable?: boolean }
): NextResponse {
  return NextResponse.json(
    {
      error: message,
      ...(extra?.fieldErrors ? { fieldErrors: extra.fieldErrors } : {}),
      ...(extra?.retryable ? { retryable: true } : {}),
    },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export function handleApiError(error: unknown, fallbackMessage: string): NextResponse {
  if (error instanceof DatabaseUnavailableError) {
    return errorJson(error.message, 503, { retryable: true });
  }
  if (error instanceof Error && error.message === "AUTH_SECRET_MISSING") {
    return errorJson(
      "Authentication signing is not yet configured for this deployment. Add AUTH_SECRET in Vercel Environment Variables and retry.",
      503,
      { retryable: true }
    );
  }
  return errorJson(fallbackMessage, 500, { retryable: true });
}
