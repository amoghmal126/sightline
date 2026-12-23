import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  clearServerSession,
  getServerSession,
  makeUserIdFromEmail,
  setServerSession,
} from "@/lib/auth";

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1).max(120).optional(),
});

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ all: string[] }> }
) {
  const { all } = await context.params;
  const path = all.join("/");

  if (path === "get-session" || path === "session") {
    const session = await getServerSession();
    return NextResponse.json({ user: session?.user ?? null });
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ all: string[] }> }
) {
  const { all } = await context.params;
  const path = all.join("/");

  if (path === "sign-out") {
    await clearServerSession();
    return NextResponse.json({ ok: true });
  }

  if (path === "sign-up/email") {
    try {
      const body = await request.json();
      const parsed = signUpSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Please enter a valid email and password (min 6 characters)." },
          { status: 400 }
        );
      }
      const email = parsed.data.email.trim().toLowerCase();
      const name = parsed.data.name?.trim() || email.split("@")[0];
      const user = {
        id: makeUserIdFromEmail(email),
        name,
        email,
      };
      await setServerSession(user);
      return NextResponse.json({ user }, { status: 200 });
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
  }

  if (path === "sign-in/email") {
    try {
      const body = await request.json();
      const parsed = signInSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Please enter a valid email and password." },
          { status: 400 }
        );
      }
      const email = parsed.data.email.trim().toLowerCase();
      const derivedName = email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const user = {
        id: makeUserIdFromEmail(email),
        name: derivedName || "Guest",
        email,
      };
      await setServerSession(user);
      return NextResponse.json({ user }, { status: 200 });
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
  }

  return NextResponse.json({ error: "Auth endpoint not found" }, { status: 404 });
}
