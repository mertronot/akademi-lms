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
  const myEnrollment = await db.getEnrollment(course.id, auth.user.id);
  const isEnrolledApproved = myEnrollment?.status === "approved";
  const canAccessFullCourse = isOwner || isEnrolledApproved;

  if (!canAccessFullCourse) {
    // Modül 2 Yetki: Ders içeriği, ödevler ve duyurular yalnızca dersin öğretmenine ve kayıtlı öğrencilere açılır
    return NextResponse.json({
      course: {
        id: course.id,
        title: course.title,
        shortDescription: course.shortDescription,
        teacherId: course.teacherId,
        teacherName: course.teacherName,
        createdAt: course.createdAt,
        content: null,
      },
      canAccessFullCourse: false,
      isOwner: false,
      myEnrollmentStatus: myEnrollment?.status || null,
      assignments: [],
      announcements: [],
      enrollments: [],
    });
  }

  const [assignments, announcements, enrollments, mySubmissions] =
    await Promise.all([
      db.listAssignmentsByCourse(course.id),
      db.listAnnouncementsByCourse(course.id),
      isOwner ? db.listEnrollmentsByCourse(course.id) : Promise.resolve([]),
      auth.user.role === "student"
        ? db.listSubmissionsByStudent(auth.user.id)
        : Promise.resolve([]),
    ]);

  const submissionMap = new Map(
    mySubmissions.map((s) => [s.assignmentId, s])
  );

  const enrichedAssignments = assignments.map((a) => ({
    ...a,
    mySubmission: submissionMap.get(a.id) || null,
  }));

  let availableStudents: { id: string; name: string; email: string }[] = [];
  if (isOwner) {
    const allUsers = await db.listUsers();
    const existingIds = new Set(enrollments.map((e) => e.studentId));
    availableStudents = allUsers
      .filter((u) => u.role === "student" && !existingIds.has(u.id))
      .map((u) => ({ id: u.id, name: u.name, email: u.email }));
  }

  return NextResponse.json({
    course,
    canAccessFullCourse: true,
    isOwner,
    myEnrollmentStatus: myEnrollment?.status || null,
    assignments: enrichedAssignments,
    announcements,
    enrollments,
    availableStudents,
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const course = await db.getCourseById((await params).id);
  if (!course) {
    return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
  }

  // Modül 2 Yetki: Dersi yalnızca sahibi olan öğretmen düzenler
  if (course.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Yalnızca dersin sahibi olan öğretmen dersi düzenleyebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const shortDescription = String(body.shortDescription || "").trim();
    const contentRaw = String(body.content || "");

    if (!title || !shortDescription || isRichTextEmpty(contentRaw)) {
      return NextResponse.json(
        { error: "Başlık, kısa açıklama ve ders içeriği alanları zorunludur." },
        { status: 400 }
      );
    }

    const updated = await db.updateCourse(course.id, {
      title,
      shortDescription,
      content: sanitizeRichText(contentRaw),
    });

    return NextResponse.json({ course: updated });
  } catch {
    return NextResponse.json(
      { error: "Ders güncellenirken bir hata oluştu." },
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

  const course = await db.getCourseById((await params).id);
  if (!course) {
    return NextResponse.json({ error: "Ders bulunamadı." }, { status: 404 });
  }

  if (course.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Yalnızca dersin sahibi olan öğretmen dersi silebilir." },
      { status: 403 }
    );
  }

  await db.deleteCourse(course.id);
  return NextResponse.json({ ok: true });
}

