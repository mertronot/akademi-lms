import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ForbiddenView } from "@/components/ForbiddenView";
import { UsersClient } from "@/components/UsersClient";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  // Modül 1 & Ortak Kural 3: Üye listesi ve rol değişikliği yalnızca öğretmene açıktır.
  // Öğrenci hesabıyla doğrudan /uyeler sayfasının açılması sunucuda reddedilir.
  if (user.role !== "teacher") {
    return (
      <ForbiddenView
        title="403 — Üye Yönetimi Yalnızca Öğretmenlere Açıktır"
        message="Öğrenci hesabıyla üye listesi veya rol yönetimi sayfasına erişemezsiniz. Bu yetki denetimi sunucu tarafında uygulanmaktadır."
      />
    );
  }

  const users = await db.listUsers();

  return <UsersClient initialUsers={users} currentUserId={user.id} />;
}

