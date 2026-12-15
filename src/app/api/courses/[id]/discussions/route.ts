import { NextRequest, NextResponse } from "next/server";
import { requireAuthApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

export async function GET(
  req: NextRequest,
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
          "Yetkisiz erişim: Tartışma alanını yalnızca dersin öğretmeni ve derse kayıtlı öğrenciler görebilir.",
      },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const weekId = searchParams.get("weekId") || undefined;

  const messages = await db.listDiscussionMessages(course.id, weekId);

  // Öğretmen dersin tüm mesajlarını (onay bekleyen gizliler dahil) görür.
  // Öğrenci ise: herkese açık mesajları VEYA sadece kendi yazdığı gizli mesajları görür.
  // Diğer öğrencilere ait gizli iletiler listeden tamamen elenir.
  const visibleMessages = messages.filter((m) => {
    if (isOwner) return true;
    if (m.isVisible) return true;
    if (m.authorId === auth.user.id) return true;
    return false;
  });

  return NextResponse.json({ messages: visibleMessages });
}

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

  const isOwner = course.teacherId === auth.user.id;
  const enrollment = await db.getEnrollment(course.id, auth.user.id);
  if (!isOwner && enrollment?.status !== "approved") {
    return NextResponse.json(
      {
        error:
          "Yetkisiz işlem: Tartışmaya yalnızca dersin öğretmeni ve derse kayıtlı öğrenciler mesaj yazabilir.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const weekId = String(body.weekId || "overview").trim();
    const contentRaw = String(body.content || "").trim();
    const parentId = body.parentId ? String(body.parentId).trim() : null;

    if (isRichTextEmpty(contentRaw)) {
      return NextResponse.json(
        { error: "Soru veya mesaj içeriği boş bırakılamaz." },
        { status: 400 }
      );
    }

    const cleanContent = sanitizeRichText(contentRaw);

    const message = await db.createDiscussionMessage({
      courseId: course.id,
      weekId,
      authorId: auth.user.id,
      authorName: auth.user.name,
      authorRole: auth.user.role,
      content: cleanContent,
      parentId,
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Mesaj gönderilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
