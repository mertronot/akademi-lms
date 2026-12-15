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

  const assignment = await db.getAssignmentById((await params).id);
  if (!assignment) {
    return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
  }

  const isOwner = assignment.teacherId === auth.user.id;
  const enrollment = await db.getEnrollment(assignment.courseId, auth.user.id);
  const isEnrolledStudent = enrollment?.status === "approved";

  // Modül 3 Yetki: Ödevi yalnızca dersin öğretmeni ve derse kayıtlı öğrenciler görür
  if (!isOwner && !isEnrolledStudent) {
    return NextResponse.json(
      { error: "Yetkisiz erişim: Bu ödevi yalnızca derse kayıtlı öğrenciler ve dersin öğretmeni görebilir." },
      { status: 403 }
    );
  }

  if (isOwner) {
    const [submissions, enrollments] = await Promise.all([
      db.listSubmissionsByAssignment(assignment.id),
      db.listEnrollmentsByCourse(assignment.courseId),
    ]);

    const approvedStudents = enrollments.filter((e) => e.status === "approved");
    const submittedStudentIds = new Set(submissions.map((s) => s.studentId));
    // Modül 4: Öğretmen ödevin tüm teslimlerini ve kimlerin teslim etmediğini görür
    const unsubmittedStudents = approvedStudents
      .filter((e) => !submittedStudentIds.has(e.studentId))
      .map((e) => ({
        studentId: e.studentId,
        studentName: e.studentName || "Öğrenci",
        studentEmail: e.studentEmail || "",
      }));

    return NextResponse.json({
      assignment,
      isOwner: true,
      mySubmission: null,
      submissions,
      unsubmittedStudents,
    });
  }

  // Öğrenci yalnızca kendi teslimini ve notunu görür (başkasının teslimini göremez)
  const mySubmission = await db.getSubmission(assignment.id, auth.user.id);
  return NextResponse.json({
    assignment,
    isOwner: false,
    mySubmission,
    submissions: [],
    unsubmittedStudents: [],
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const assignment = await db.getAssignmentById((await params).id);
  if (!assignment) {
    return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
  }

  if (assignment.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Ödevi yalnızca dersin öğretmeni düzenleyebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const descriptionRaw = String(body.description || "");
    const dueDateRaw = String(body.dueDate || "").trim();
    const maxScore = Number(body.maxScore);

    if (!title || isRichTextEmpty(descriptionRaw)) {
      return NextResponse.json(
        { error: "Ödev başlığı ve biçimli açıklaması zorunludur." },
        { status: 400 }
      );
    }

    const parsedDate = new Date(dueDateRaw);
    if (!dueDateRaw || isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { error: "Geçersiz son teslim tarihi." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(maxScore) || maxScore <= 0 || maxScore > 1000) {
      return NextResponse.json(
        { error: "Maksimum puan 1 ile 1000 arasında olmalıdır." },
        { status: 400 }
      );
    }

    const updated = await db.updateAssignment(assignment.id, {
      title,
      description: sanitizeRichText(descriptionRaw),
      dueDate: parsedDate.toISOString(),
      maxScore: Math.round(maxScore),
    });

    return NextResponse.json({ assignment: updated });
  } catch {
    return NextResponse.json(
      { error: "Ödev güncellenirken hata oluştu." },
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

  const assignment = await db.getAssignmentById((await params).id);
  if (!assignment) {
    return NextResponse.json({ error: "Ödev bulunamadı." }, { status: 404 });
  }

  if (assignment.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Ödevi yalnızca dersin öğretmeni silebilir." },
      { status: 403 }
    );
  }

  await db.deleteAssignment(assignment.id);
  return NextResponse.json({ ok: true });
}

