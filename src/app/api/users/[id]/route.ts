import { NextRequest, NextResponse } from "next/server";
import { requireTeacherApi, SESSION_COOKIE_NAME } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserRole } from "@/lib/types";

// Modül 1 Yetki: Rol değişikliği ve başka üyeyi silme yalnızca öğretmene açıktır
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const role = body.role as UserRole;

    if (role !== "teacher" && role !== "student") {
      return NextResponse.json(
        { error: "Geçersiz rol seçimi. Rol 'teacher' veya 'student' olmalıdır." },
        { status: 400 }
      );
    }

    const target = await db.getUserById((await params).id);
    if (!target) {
      return NextResponse.json({ error: "Üye bulunamadı." }, { status: 404 });
    }

    const updated = await db.updateUserRole((await params).id, role);
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json(
      { error: "Rol güncellenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const target = await db.getUserById((await params).id);
  if (!target) {
    return NextResponse.json({ error: "Üye bulunamadı." }, { status: 404 });
  }

  await db.deleteUser((await params).id);

  const res = NextResponse.json({ ok: true });
  // Öğretmen kendi hesabını bu listeden sildiyse oturumunu da kapat
  if ((await params).id === auth.user.id) {
    res.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  return res;
}

