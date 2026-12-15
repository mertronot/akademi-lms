import { NextRequest, NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const week = await db.getCourseWeekById((await params).id);
  if (!week) {
    return NextResponse.json(
      { error: "Haftalık konu kaydı bulunamadı." },
      { status: 404 }
    );
  }

  if (week.teacherId !== auth.user.id) {
    return NextResponse.json(
      {
        error:
          "Yetkisiz işlem: Haftalık ders notunu yalnızca dersin öğretmeni düzenleyebilir.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const weekNumber = Number(body.weekNumber);
    const title = String(body.title || "").trim();
    const notesRaw = String(body.notes || "");

    if (!Number.isFinite(weekNumber) || weekNumber < 1 || weekNumber > 52) {
      return NextResponse.json(
        { error: "Hafta numarası 1 ile 52 arasında olmalıdır." },
        { status: 400 }
      );
    }

    if (!title || isRichTextEmpty(notesRaw)) {
      return NextResponse.json(
        { error: "Konu başlığı ve biçimli ders notu zorunludur." },
        { status: 400 }
      );
    }

    const updated = await db.updateCourseWeek(week.id, {
      weekNumber: Math.round(weekNumber),
      title,
      notes: sanitizeRichText(notesRaw),
    });

    return NextResponse.json({ week: updated });
  } catch {
    return NextResponse.json(
      { error: "Ders notu güncellenirken bir hata oluştu." },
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

  const week = await db.getCourseWeekById((await params).id);
  if (!week) {
    return NextResponse.json(
      { error: "Haftalık konu kaydı bulunamadı." },
      { status: 404 }
    );
  }

  if (week.teacherId !== auth.user.id) {
    return NextResponse.json(
      {
        error:
          "Yetkisiz işlem: Haftalık ders notunu yalnızca dersin öğretmeni silebilir.",
      },
      { status: 403 }
    );
  }

  await db.deleteCourseWeek(week.id);
  return NextResponse.json({ ok: true });
}
