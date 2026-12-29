import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";

const COOKIE_NAME = "eplus_admin_session";
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || "eplus-market-admin-secret-change-in-prod";

const DEFAULT_ADMINS: Record<string, string> = {
  mamon: "0105601918Mm.",
  rania: "0105601918Mm.",
};

function getAdmins(): Record<string, string> {
  if (process.env.ADMIN_USERS_JSON) {
    try {
      return JSON.parse(process.env.ADMIN_USERS_JSON) as Record<string, string>;
    } catch {
      return DEFAULT_ADMINS;
    }
  }
  return DEFAULT_ADMINS;
}

function signToken(username: string): string {
  const payload = `${username}.${Date.now()}`;
  const sig = createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [user, ts, sig] = parts;
  const payload = `${user}.${ts}`;
  const expected = createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
  try {
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  const ageMs = Date.now() - Number(ts);
  if (!Number.isFinite(ageMs) || ageMs > 1000 * 60 * 60 * 24 * 7) return null;
  return user;
}

export async function GET(req: NextRequest) {
  const user = verifyToken(req.cookies.get(COOKIE_NAME)?.value);
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, username: user }, { status: 200 });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const username = (body.username || "").trim().toLowerCase();
    const password = body.password || "";
    const admins = getAdmins();
    const expected = admins[username];

    if (!expected || expected !== password) {
      return NextResponse.json(
        { authenticated: false, error: "Invalid username or password" },
        { status: 401 }
      );
    }

    const token = signToken(username);
    const res = NextResponse.json({ authenticated: true, username }, { status: 200 });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production" && req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ authenticated: false, error: "Bad request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false }, { status: 200 });
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}
