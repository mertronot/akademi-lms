import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ForbiddenView } from "@/components/ForbiddenView";
import { AssignmentDetailClient } from "@/components/AssignmentDetailClient";

export const dynamic = "force-dynamic";

export default async function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  const assignment = await db.getAssignmentById((await params).id);
  if (!assignment) {
    notFound();
  }

  const isOwner = assignment.teacherId === user.id;
  const enrollment = await db.getEnrollment(assignment.courseId, user.id);
  const isEnrolledStudent = enrollment?.status === "approved";

  // Modül 3 & Ortak Kural 3: Ödevi yalnızca dersin öğretmeni ve derse kayıtlı öğrenciler görür
  if (!isOwner && !isEnrolledStudent) {
    return (
      <ForbiddenView
        title="403 — Bu Ödeve Erişim Yetkiniz Yok"
        message="Ödev detaylarını ve teslim ekranını yalnızca dersin öğretmeni ve derse kaydı onaylanmış öğrenciler görüntüleyebilir."
        backHref={`/dersler/${assignment.courseId}`}
        backLabel="Ders Sayfasına Dön"
      />
    );
  }

  if (isOwner) {
    const [submissions, enrollments] = await Promise.all([
      db.listSubmissionsByAssignment(assignment.id),
      db.listEnrollmentsByCourse(assignment.courseId),
    ]);

    const approvedStudents = enrollments.filter((e) => e.status === "approved");
    const submittedIds = new Set(submissions.map((s) => s.studentId));
    const unsubmittedStudents = approvedStudents
      .filter((e) => !submittedIds.has(e.studentId))
      .map((e) => ({
        studentId: e.studentId,
        studentName: e.studentName || "Öğrenci",
        studentEmail: e.studentEmail || "",
      }));

    return (
      <AssignmentDetailClient
        user={user}
        initialAssignment={assignment}
        isOwner={true}
        initialMySubmission={null}
        initialSubmissions={submissions}
        unsubmittedStudents={unsubmittedStudents}
      />
    );
  }

  const mySubmission = await db.getSubmission(assignment.id, user.id);

  return (
    <AssignmentDetailClient
      user={user}
      initialAssignment={assignment}
      isOwner={false}
      initialMySubmission={mySubmission}
      initialSubmissions={[]}
      unsubmittedStudents={[]}
    />
  );
}

