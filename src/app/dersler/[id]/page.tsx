import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CourseDetailClient } from "@/components/CourseDetailClient";

export const dynamic = "force-dynamic";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  const course = await db.getCourseById((await params).id);
  if (!course) {
    notFound();
  }

  const isOwner = course.teacherId === user.id;
  const myEnrollment = await db.getEnrollment(course.id, user.id);
  const isEnrolledApproved = myEnrollment?.status === "approved";
  const canAccessFullCourse = isOwner || isEnrolledApproved;

  if (!canAccessFullCourse) {
    return (
      <CourseDetailClient
        user={user}
        course={{
          ...course,
          content: "",
        }}
        canAccessFullCourse={false}
        isOwner={false}
        initialEnrollmentStatus={myEnrollment?.status || null}
        initialWeeks={[]}
        initialAssignments={[]}
        initialAnnouncements={[]}
        initialEnrollments={[]}
        initialAvailableStudents={[]}
      />
    );
  }

  const [
    weeks,
    assignments,
    announcements,
    enrollments,
    mySubmissions,
    allUsers,
  ] = await Promise.all([
    db.listCourseWeeks(course.id),
    db.listAssignmentsByCourse(course.id),
    db.listAnnouncementsByCourse(course.id),
    isOwner ? db.listEnrollmentsByCourse(course.id) : Promise.resolve([]),
    user.role === "student"
      ? db.listSubmissionsByStudent(user.id)
      : Promise.resolve([]),
    isOwner ? db.listUsers() : Promise.resolve([]),
  ]);

  const submissionMap = new Map(
    mySubmissions.map((s) => [s.assignmentId, s])
  );

  const enrichedAssignments = assignments.map((a) => ({
    ...a,
    mySubmission: submissionMap.get(a.id) || null,
  }));

  const existingStudentIds = new Set(enrollments.map((e) => e.studentId));
  const availableStudents = isOwner
    ? allUsers
        .filter((u) => u.role === "student" && !existingStudentIds.has(u.id))
        .map((u) => ({ id: u.id, name: u.name, email: u.email }))
    : [];

  return (
    <CourseDetailClient
      user={user}
      course={course}
      canAccessFullCourse={true}
      isOwner={isOwner}
      initialEnrollmentStatus={myEnrollment?.status || null}
      initialWeeks={weeks}
      initialAssignments={enrichedAssignments}
      initialAnnouncements={announcements}
      initialEnrollments={enrollments}
      initialAvailableStudents={availableStudents}
    />
  );
}
