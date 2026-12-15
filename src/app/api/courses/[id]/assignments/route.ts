import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi, requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

// Modül 3: Dersin ödevlerini listeleme ve yeni ödev ekleme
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
      { error: "Ödevleri yalnızca dersin öğretmeni ve derse kayıtlı öğrenciler görebilir." },
      { status: 403 }
    );
  }

  const assignments = await db.listAssignmentsByCourse(course.id);
  return NextResponse.json({ assignments });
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

  // Modül 3 Yetki: Ödevi yalnızca dersin öğretmeni ekler
  if (course.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Bu derse yalnızca dersin öğretmeni ödev ekleyebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const descriptionRaw = String(body.description || "");
    const dueDateRaw = String(body.dueDate || "").trim();
    const maxScore = Number(body.maxScore);

    if (!title) {
      return NextResponse.json(
        { error: "Ödev başlığı zorunludur." },
        { status: 400 }
      );
    }
    if (isRichTextEmpty(descriptionRaw)) {
      return NextResponse.json(
        { error: "Biçimli ödev açıklaması alanı boş bırakılamaz." },
        { status: 400 }
      );
    }

    const parsedDate = new Date(dueDateRaw);
    if (!dueDateRaw || isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir son teslim tarihi girin." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(maxScore) || maxScore <= 0 || maxScore > 1000) {
      return NextResponse.json(
        { error: "Maksimum puan 1 ile 1000 arasında geçerli bir sayı olmalıdır." },
        { status: 400 }
      );
    }

    const assignment = await db.createAssignment({
      courseId: course.id,
      title,
      description: sanitizeRichText(descriptionRaw),
      dueDate: parsedDate.toISOString(),
      maxScore: Math.round(maxScore),
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Ödev oluşturulurken bir hata oluştu." },
      { status: 500 }
    );
  }
}

