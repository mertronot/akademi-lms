import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  return <ProfileClient initialUser={user} />;
}

