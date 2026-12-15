import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi, requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

// Modül 5: Derse ait duyuruları listeleme ve yeni duyuru ekleme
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
  // Modül 5 Yetki: Öğrenci yalnızca kayıtlı olduğu derslerin duyurularını görür
  if (!isOwner && enrollment?.status !== "approved") {
    return NextResponse.json(
      { error: "Yetkisiz erişim: Yalnızca derse kayıtlı öğrenciler ders duyurularını görebilir." },
      { status: 403 }
    );
  }

  const announcements = await db.listAnnouncementsByCourse(course.id);
  return NextResponse.json({ announcements });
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

  // Modül 5: Öğretmen kendi dersine başlık ve editörle yazılmış içerikli duyuru ekler
  if (course.teacherId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Yalnızca kendi dersinize duyuru ekleyebilirsiniz." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const contentRaw = String(body.content || "");

    if (!title) {
      return NextResponse.json(
        { error: "Duyuru başlığı zorunludur." },
        { status: 400 }
      );
    }
    if (isRichTextEmpty(contentRaw)) {
      return NextResponse.json(
        { error: "Duyuru içeriği boş bırakılamaz." },
        { status: 400 }
      );
    }

    const announcement = await db.createAnnouncement({
      courseId: course.id,
      authorId: auth.user.id,
      title,
      content: sanitizeRichText(contentRaw),
    });

    return NextResponse.json({ announcement }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Duyuru eklenirken bir hata oluştu." },
      { status: 500 }
    );
  }
}

