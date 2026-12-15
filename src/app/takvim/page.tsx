import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CalendarClient } from "@/components/CalendarClient";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  const items = await db.listCalendarAssignmentsForUser(user);

  return <CalendarClient items={items} user={user} />;
}

