import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createSessionForUser,
  getAppOrigin,
  isLinkedInOAuthConfigured,
  LINKEDIN_STATE_COOKIE,
  setSessionCookie,
  verifyOAuthState,
} from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { generateRecordId } from "@/lib/workspace-service";

interface LinkedInUserInfo {
  sub?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  picture?: string;
}

export async function GET(req: NextRequest) {
  const origin = getAppOrigin(req);

  if (!isLinkedInOAuthConfigured()) {
    return NextResponse.redirect(`${origin}/?authNotice=linkedin-unconfigured`);
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");

  const cookieStore = await cookies();
  const storedState = cookieStore.get(LINKEDIN_STATE_COOKIE)?.value;
  cookieStore.set(LINKEDIN_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });

  if (oauthError) {
    return NextResponse.redirect(`${origin}/?authNotice=linkedin-cancelled`);
  }

  if (!code || !state || !storedState || state !== storedState || !verifyOAuthState(state)) {
    return NextResponse.redirect(`${origin}/?authNotice=linkedin-state-error`);
  }

  try {
    const redirectUri = `${origin}/api/auth/linkedin/callback`;
    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID!.trim(),
        client_secret: process.env.LINKEDIN_CLIENT_SECRET!.trim(),
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/?authNotice=linkedin-unavailable`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${origin}/?authNotice=linkedin-unavailable`);
    }

    const userRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}/?authNotice=linkedin-unavailable`);
    }

    const info = (await userRes.json()) as LinkedInUserInfo;
    const sub = info.sub?.trim();
    const email = info.email?.trim().toLowerCase();
    const fullName =
      info.name?.trim() ||
      [info.given_name, info.family_name].filter(Boolean).join(" ").trim() ||
      "LinkedIn Learner";
    const avatarUrl = info.picture?.trim() || null;

    if (!sub || !email) {
      return NextResponse.redirect(`${origin}/?authNotice=linkedin-missing-email`);
    }

    // Link existing email user or create new user cleanly
    const existingRes = await dbQuery<{ id: string; auth_provider: string }>(
      `SELECT id, auth_provider FROM ll_users WHERE linkedin_sub = $1 OR email = $2 LIMIT 1`,
      [sub, email]
    );

    let userId: string;
    if (existingRes.rows[0]) {
      userId = existingRes.rows[0].id;
      const nextProvider =
        existingRes.rows[0].auth_provider === "email" ? "both" : existingRes.rows[0].auth_provider;
      await dbQuery(
        `UPDATE ll_users
         SET linkedin_sub = $1,
             full_name = CASE WHEN full_name = '' THEN $2 ELSE full_name END,
             avatar_url = COALESCE($3, avatar_url),
             auth_provider = $4,
             updated_at = NOW()
         WHERE id = $5`,
        [sub, fullName, avatarUrl, nextProvider, userId]
      );
    } else {
      userId = generateRecordId("usr");
      await dbQuery(
        `INSERT INTO ll_users (id, full_name, email, linkedin_sub, avatar_url, auth_provider)
         VALUES ($1, $2, $3, $4, $5, 'linkedin')`,
        [userId, fullName, email, sub, avatarUrl]
      );
    }

    const session = await createSessionForUser(userId);
    await setSessionCookie(session.rawToken, session.expiresAt);

    return NextResponse.redirect(`${origin}/?onboarding=linkedin-pdf`);
  } catch {
    return NextResponse.redirect(`${origin}/?authNotice=linkedin-unavailable`);
  }
}
