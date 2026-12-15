import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi, SESSION_COOKIE_NAME } from "@/lib/auth";
import { db } from "@/lib/db";
import { sanitizeRichText } from "@/lib/sanitize";

export async function GET() {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;
  return NextResponse.json({ user: auth.user });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const aboutRaw = String(body.about || "");

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Ad soyad alanı boş bırakılamaz (en az 2 karakter)." },
        { status: 400 }
      );
    }

    const sanitizedAbout = sanitizeRichText(aboutRaw);
    const updated = await db.updateUserProfile(auth.user.id, {
      name,
      about: sanitizedAbout,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Kullanıcı bulunamadı." },
        { status: 404 }
      );
    }

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Profil güncellenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  await db.deleteUser(auth.user.id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

