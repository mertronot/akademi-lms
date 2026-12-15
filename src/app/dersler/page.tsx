import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CoursesClient } from "@/components/CoursesClient";

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  const [courses, myEnrollments] = await Promise.all([
    db.listCourses(),
    db.listStudentEnrollments(user.id),
  ]);

  const enrollmentMap = new Map(
    myEnrollments.map((e) => [e.courseId, e.status])
  );

  const enrichedCourses = courses.map((c) => ({
    id: c.id,
    title: c.title,
    shortDescription: c.shortDescription,
    teacherId: c.teacherId,
    teacherName: c.teacherName,
    createdAt: c.createdAt,
    enrolledCount: c.enrolledCount,
    pendingCount: c.pendingCount,
    assignmentCount: c.assignmentCount,
    myEnrollmentStatus: enrollmentMap.get(c.id) || null,
    isOwner: c.teacherId === user.id,
  }));

  return <CoursesClient initialCourses={enrichedCourses} user={user} />;
}

