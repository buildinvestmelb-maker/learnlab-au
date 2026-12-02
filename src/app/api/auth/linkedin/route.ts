import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getAppOrigin,
  isLinkedInOAuthConfigured,
  LINKEDIN_STATE_COOKIE,
  signOAuthState,
} from "@/lib/auth";

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req);

  if (!isLinkedInOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/?authNotice=linkedin-unconfigured`);
  }

  let signedState: string;
  try {
    const nonce = crypto.randomBytes(20).toString("hex");
    signedState = signOAuthState(nonce);
  } catch {
    return NextResponse.redirect(`${origin}/?authNotice=auth-unconfigured`);
  }

  const cookieStore = await cookies();
  cookieStore.set(LINKEDIN_STATE_COOKIE, signedState, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  const redirectUri = `${origin}/api/auth/linkedin/callback`;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.LINKEDIN_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    scope: "openid profile email",
    state: signedState,
  });

  return NextResponse.redirect(
    `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`
  );
}
