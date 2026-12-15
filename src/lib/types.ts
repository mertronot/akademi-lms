export type UserRole = "teacher" | "student";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  about: string; // Rich text HTML
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash">;

export interface Course {
  id: string;
  title: string;
  shortDescription: string;
  content: string; // Rich text HTML
  teacherId: string;
  teacherName?: string;
  createdAt: string;
}

export interface CourseWeek {
  id: string;
  courseId: string;
  weekNumber: number;
  title: string;
  notes: string; // Rich text HTML (Konuya ait ders notu)
  createdAt: string;
}

export interface DiscussionMessage {
  id: string;
  courseId: string;
  weekId: string; // "overview" veya CourseWeek.id
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  content: string; // Rich text HTML
  parentId: string | null;
  isVisible: boolean; // Öğretmenin herkese açık / kapalı yapabilmesi
  createdAt: string;
}

export type EnrollmentStatus = "pending" | "approved";

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  status: EnrollmentStatus;
  createdAt: string;
  studentName?: string;
  studentEmail?: string;
  courseTitle?: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string; // Rich text HTML
  dueDate: string; // ISO string
  maxScore: number;
  createdAt: string;
  courseTitle?: string;
  teacherId?: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  content: string; // Rich text HTML
  score: number | null;
  feedback: string; // Rich text HTML
  submittedAt: string;
  gradedAt: string | null;
  studentName?: string;
  studentEmail?: string;
  assignmentTitle?: string;
  assignmentMaxScore?: number;
  assignmentDueDate?: string;
  courseId?: string;
  courseTitle?: string;
}

export interface Announcement {
  id: string;
  courseId: string;
  authorId: string;
  title: string;
  content: string; // Rich text HTML
  createdAt: string;
  authorName?: string;
  courseTitle?: string;
}
