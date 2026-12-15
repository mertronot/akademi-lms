import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi, requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const course = await db.getCourseById((await params).id);
  if (!course) {
    return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
  }

  const isOwner = course.teacherId === auth.user.id;
  const enrollment = await db.getEnrollment(course.id, auth.user.id);
  if (!isOwner && enrollment?.status !== "approved") {
    return NextResponse.json(
      {
        error:
          "Yetkisiz erişim: Haftalık ders notlarını yalnızca dersin öğretmeni ve derse kayıtlı öğrenciler görebilir.",
      },
      { status: 403 }
    );
  }

  const weeks = await db.listCourseWeeks(course.id);
  return NextResponse.json({ weeks });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const course = await db.getCourseById((await params).id);
  if (!course) {
    return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
  }

  if (course.teacherId !== auth.user.id) {
    return NextResponse.json(
      {
        error:
          "Yetkisiz işlem: Bu derse yalnızca dersin sahibi olan öğretmen haftalık konu ve ders notu ekleyebilir.",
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
        { error: "Hafta numarası 1 ile 52 arasında geçerli bir sayı olmalıdır." },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: "Haftalık konu başlığı zorunludur." },
        { status: 400 }
      );
    }

    if (isRichTextEmpty(notesRaw)) {
      return NextResponse.json(
        { error: "Konuya ait biçimli ders notu alanı boş bırakılamaz." },
        { status: 400 }
      );
    }

    const week = await db.createCourseWeek({
      courseId: course.id,
      weekNumber: Math.round(weekNumber),
      title,
      notes: sanitizeRichText(notesRaw),
    });

    return NextResponse.json({ week }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Haftalık konu ve ders notu eklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
