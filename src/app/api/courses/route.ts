import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi, requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

export async function GET() {
  const auth = await requireAuthApi();
  if (auth.error) return auth.error;

  const [courses, myEnrollments] = await Promise.all([
    db.listCourses(),
    db.listStudentEnrollments(auth.user.id),
  ]);

  const enrollmentMap = new Map(
    myEnrollments.map((e) => [e.courseId, e.status])
  );

  // Modül 2 Kuralı: Herkes ders listesini (başlık, kısa açıklama, kendi katılım durumu) görür.
  // Ders içeriği yalnızca dersin öğretmenine ve derse kayıtlı öğrencilere açılır.
  const result = courses.map((c) => {
    const myStatus = enrollmentMap.get(c.id) || null;
    const canViewContent =
      c.teacherId === auth.user.id || myStatus === "approved";

    return {
      id: c.id,
      title: c.title,
      shortDescription: c.shortDescription,
      content: canViewContent ? c.content : "",
      teacherId: c.teacherId,
      teacherName: c.teacherName,
      createdAt: c.createdAt,
      enrolledCount: c.enrolledCount,
      pendingCount: c.pendingCount,
      assignmentCount: c.assignmentCount,
      myEnrollmentStatus: myStatus,
      isOwner: c.teacherId === auth.user.id,
    };
  });

  return NextResponse.json({ courses: result });
}

export async function POST(req: NextRequest) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const shortDescription = String(body.shortDescription || "").trim();
    const contentRaw = String(body.content || "");

    if (!title) {
      return NextResponse.json(
        { error: "Ders başlığı zorunludur." },
        { status: 400 }
      );
    }
    if (!shortDescription) {
      return NextResponse.json(
        { error: "Ders kısa açıklaması zorunludur." },
        { status: 400 }
      );
    }
    if (isRichTextEmpty(contentRaw)) {
      return NextResponse.json(
        { error: "Biçimli ders içeriği alanı boş bırakılamaz." },
        { status: 400 }
      );
    }

    const content = sanitizeRichText(contentRaw);
    const course = await db.createCourse({
      title,
      shortDescription,
      content,
      teacherId: auth.user.id,
    });

    return NextResponse.json({ course }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Ders oluşturulurken bir hata oluştu." },
      { status: 500 }
    );
  }
}

