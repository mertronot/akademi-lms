import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ForbiddenView } from "@/components/ForbiddenView";
import { NewCourseClient } from "@/components/NewCourseClient";

export const dynamic = "force-dynamic";

export default async function NewCoursePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  // Kural 3 & Modül 2 Yetki: Ders oluşturma yalnızca öğretmene açıktır.
  if (user.role !== "teacher") {
    return (
      <ForbiddenView
        title="403 — Ders Oluşturma Yetkisi Yalnızca Öğretmenlere Aittir"
        message="Öğrenci hesabıyla yeni ders oluşturma sayfasına erişemezsiniz. Bu yetki kuralı sunucu tarafında denetlenmektedir."
        backHref="/dersler"
        backLabel="Ders Listesine Dön"
      />
    );
  }

  return <NewCourseClient />;
}

