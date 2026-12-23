import crypto from "crypto";
import { cookies } from "next/headers";
import { signPayload, verifyPayload } from "@/lib/store/runtime-store";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

export interface AppSession {
  user: SessionUser;
}

const SESSION_COOKIE = "sightline_session";

export function makeUserIdFromEmail(email: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex")
    .slice(0, 16);
  return `usr_${hash}`;
}

export async function getServerSession(): Promise<AppSession | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE)?.value;
    const user = verifyPayload<SessionUser>(raw);
    if (!user?.id || !user?.email) return null;
    return { user };
  } catch {
    return null;
  }
}

export async function setServerSession(user: SessionUser): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signPayload(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearServerSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
