import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi, requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * Modül 2 - Derse Kayıt İşlemleri:
 * - Öğrenci: kendi adına katılma isteği (pending) gönderir, aynı derse ikinci istek engellenir.
 * - Öğretmen (ders sahibi): öğrenciyi doğrudan derse (approved) ekleyebilir.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const course = await db.getCourseById((await params).id);
  if (!course) {
    return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
  }

  try {
    const body = await req.json().catch(() => ({}));

    // Öğretmen doğrudan öğrenci ekliyorsa
    if (auth.user.role === "teacher") {
      if (course.teacherId !== auth.user.id) {
        return NextResponse.json(
          { error: "Yalnızca dersin öğretmeni bu derse öğrenci ekleyebilir." },
          { status: 403 }
        );
      }
      const studentId = String(body.studentId || "").trim();
      if (!studentId) {
        return NextResponse.json(
          { error: "Eklenecek öğrenci seçilmelidir." },
          { status: 400 }
        );
      }
      const student = await db.getUserById(studentId);
      if (!student || student.role !== "student") {
        return NextResponse.json(
          { error: "Geçerli bir öğrenci bulunamadı." },
          { status: 404 }
        );
      }

      const enrollment = await db.createEnrollment(
        course.id,
        student.id,
        "approved"
      );
      return NextResponse.json({ enrollment }, { status: 201 });
    }

    // Öğrenci kendi adına katılma isteği gönderiyorsa
    if (body.studentId && body.studentId !== auth.user.id) {
      return NextResponse.json(
        { error: "Öğrenci yalnızca kendi adına katılma isteği gönderebilir." },
        { status: 403 }
      );
    }

    const existing = await db.getEnrollment(course.id, auth.user.id);
    if (existing) {
      return NextResponse.json(
        {
          error:
            existing.status === "approved"
              ? "Bu derse zaten kayıtlısınız."
              : "Bu ders için zaten bekleyen bir katılma isteğiniz bulunuyor.",
        },
        { status: 409 }
      );
    }

    const enrollment = await db.createEnrollment(
      course.id,
      auth.user.id,
      "pending"
    );
    return NextResponse.json({ enrollment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Kayıt işlemi sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}

/**
 * Öğretmen katılma isteğini onaylar (approve) veya reddeder (reject).
 */
export async function PATCH(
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
      { error: "Yalnızca dersin öğretmeni katılma isteklerini yönetebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const enrollmentId = String(body.enrollmentId || "");
    const action = String(body.action || ""); // "approve" | "reject"

    if (!enrollmentId || (action !== "approve" && action !== "reject")) {
      return NextResponse.json(
        { error: "Geçersiz işlem parametreleri." },
        { status: 400 }
      );
    }

    const enrollment = await db.getEnrollmentById(enrollmentId);
    if (!enrollment || enrollment.courseId !== course.id) {
      return NextResponse.json(
        { error: "Katılma isteği bulunamadı." },
        { status: 404 }
      );
    }

    if (action === "approve") {
      const updated = await db.updateEnrollmentStatus(enrollmentId, "approved");
      return NextResponse.json({ enrollment: updated });
    } else {
      await db.deleteEnrollmentById(enrollmentId);
      return NextResponse.json({ ok: true });
    }
  } catch {
    return NextResponse.json(
      { error: "İstek güncellenirken hata oluştu." },
      { status: 500 }
    );
  }
}

/**
 * Öğrenci bekleyen isteğini geri çeker veya kayıtlı olduğu dersten ayrılır.
 * Öğretmen bir öğrenciyi dersten çıkarır (?studentId=...).
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const course = await db.getCourseById((await params).id);
  if (!course) {
    return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const targetStudentId = searchParams.get("studentId");

  if (auth.user.role === "teacher") {
    if (course.teacherId !== auth.user.id) {
      return NextResponse.json(
        { error: "Yalnızca dersin öğretmeni dersten öğrenci çıkarabilir." },
        { status: 403 }
      );
    }
    if (!targetStudentId) {
      return NextResponse.json(
        { error: "Çıkarılacak öğrenci belirtilmelidir." },
        { status: 400 }
      );
    }
    await db.deleteEnrollment(course.id, targetStudentId);
    return NextResponse.json({ ok: true });
  }

  // Öğrenci yalnızca kendi kaydını/isteğini silebilir
  if (targetStudentId && targetStudentId !== auth.user.id) {
    return NextResponse.json(
      { error: "Başka bir öğrencinin ders kaydını silemezsiniz." },
      { status: 403 }
    );
  }

  await db.deleteEnrollment(course.id, auth.user.id);
  return NextResponse.json({ ok: true });
}

