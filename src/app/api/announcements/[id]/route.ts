import { NextRequest, NextResponse } from "next/server";
import { requireTeacherApi } from "@/lib/auth";
import { db } from "@/lib/db";
import { isRichTextEmpty, sanitizeRichText } from "@/lib/sanitize";

// Modül 5 Yetki: Duyuruyu yalnızca yazan öğretmen düzenler ve siler
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireTeacherApi();
  if (auth.error) return auth.error;

  const announcement = await db.getAnnouncementById((await params).id);
  if (!announcement) {
    return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
  }

  if (announcement.authorId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Duyuruyu yalnızca yazan öğretmen düzenleyebilir." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const contentRaw = String(body.content || "");

    if (!title || isRichTextEmpty(contentRaw)) {
      return NextResponse.json(
        { error: "Duyuru başlığı ve biçimli içeriği zorunludur." },
        { status: 400 }
      );
    }

    const updated = await db.updateAnnouncement(announcement.id, {
      title,
      content: sanitizeRichText(contentRaw),
    });

    return NextResponse.json({ announcement: updated });
  } catch {
    return NextResponse.json(
      { error: "Duyuru güncellenirken hata oluştu." },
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

  const announcement = await db.getAnnouncementById((await params).id);
  if (!announcement) {
    return NextResponse.json({ error: "Duyuru bulunamadı." }, { status: 404 });
  }

  if (announcement.authorId !== auth.user.id) {
    return NextResponse.json(
      { error: "Yetkisiz işlem: Duyuruyu yalnızca yazan öğretmen silebilir." },
      { status: 403 }
    );
  }

  await db.deleteAnnouncement(announcement.id);
  return NextResponse.json({ ok: true });
}

