"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Announcement,
  Assignment,
  Course,
  CourseWeek,
  Enrollment,
  EnrollmentStatus,
  PublicUser,
  Submission,
} from "@/lib/types";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SafeHtml } from "@/components/SafeHtml";
import { CourseDiscussion } from "@/components/CourseDiscussion";
import {
  BookOpen,
  FileText,
  Megaphone,
  Users,
  Edit3,
  Trash2,
  PlusCircle,
  CheckCircle2,
  Clock,
  Lock,
  Send,
  XCircle,
  LogOut,
  UserPlus,
  ArrowLeft,
  Save,
  Award,
  Layers,
  ChevronRight,
  ChevronDown,
  FolderOpen,
  Folder,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ChevronLeft,
} from "lucide-react";

type EnrichedAssignment = Assignment & { mySubmission: Submission | null };

interface CourseDetailClientProps {
  user: PublicUser;
  course: Course & { teacherName: string };
  canAccessFullCourse: boolean;
  isOwner: boolean;
  initialEnrollmentStatus: EnrollmentStatus | null;
  initialWeeks: CourseWeek[];
  initialAssignments: EnrichedAssignment[];
  initialAnnouncements: Announcement[];
  initialEnrollments: Enrollment[];
  initialAvailableStudents: { id: string; name: string; email: string }[];
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function CourseDetailClient({
  user,
  course: initialCourse,
  canAccessFullCourse,
  isOwner,
  initialEnrollmentStatus,
  initialWeeks,
  initialAssignments,
  initialAnnouncements,
  initialEnrollments,
  initialAvailableStudents,
}: CourseDetailClientProps) {
  const router = useRouter();
  const [course, setCourse] = useState(initialCourse);
  const [enrollmentStatus, setEnrollmentStatus] =
    useState<EnrollmentStatus | null>(initialEnrollmentStatus);
  const [weeks, setWeeks] = useState<CourseWeek[]>(initialWeeks);
  const [assignments, setAssignments] = useState<EnrichedAssignment[]>(
    initialAssignments
  );
  const [announcements, setAnnouncements] = useState<Announcement[]>(
    initialAnnouncements
  );
  const [enrollments, setEnrollments] =
    useState<Enrollment[]>(initialEnrollments);
  const [availableStudents, setAvailableStudents] = useState(
    initialAvailableStudents
  );

  const [activeTab, setActiveTab] = useState<
    "content" | "assignments" | "announcements" | "students"
  >("content");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // ================= MOODLE TARZI AĞAÇ MENÜ VE SEÇİLİ DERS NOTU STATE =================
  // Seçili düğüm: "overview" (Ders Genel Tanıtımı) veya bir CourseWeek.id
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() =>
    initialWeeks.length > 0 ? initialWeeks[0].id : "overview"
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  // Ağaçta açık olan hafta klasörleri (varsayılan: tüm haftalar açık)
  const [expandedWeekNumbers, setExpandedWeekNumbers] = useState<
    Record<number, boolean>
  >(() => {
    const map: Record<number, boolean> = { 0: true }; // 0 = Genel
    for (const w of initialWeeks) {
      map[w.weekNumber] = true;
    }
    return map;
  });

  // Haftaları weekNumber'a göre ağaç gruplarına ayır
  const weekGroups = useMemo(() => {
    const groups = new Map<number, CourseWeek[]>();
    const sorted = [...weeks].sort((a, b) =>
      a.weekNumber !== b.weekNumber
        ? a.weekNumber - b.weekNumber
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const item of sorted) {
      const list = groups.get(item.weekNumber) || [];
      list.push(item);
      groups.set(item.weekNumber, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [weeks]);

  // Sıralı tüm konular (Önceki / Sonraki konu gezinmesi için)
  const orderedNodes = useMemo(() => {
    const list: { id: string; label: string; weekNumber: number }[] = [
      { id: "overview", label: "Ders Genel Tanıtımı", weekNumber: 0 },
    ];
    for (const [, items] of weekGroups) {
      for (const item of items) {
        list.push({
          id: item.id,
          label: item.title,
          weekNumber: item.weekNumber,
        });
      }
    }
    return list;
  }, [weekGroups]);

  const currentNodeIndex = orderedNodes.findIndex(
    (n) => n.id === selectedNodeId
  );
  const prevNode =
    currentNodeIndex > 0 ? orderedNodes[currentNodeIndex - 1] : null;
  const nextNode =
    currentNodeIndex >= 0 && currentNodeIndex < orderedNodes.length - 1
      ? orderedNodes[currentNodeIndex + 1]
      : null;

  const activeWeekItem = useMemo(
    () => weeks.find((w) => w.id === selectedNodeId) || null,
    [weeks, selectedNodeId]
  );

  const toggleWeekFolder = (wkNum: number) => {
    setExpandedWeekNumbers((prev) => ({
      ...prev,
      [wkNum]: prev[wkNum] === false ? true : false,
    }));
  };

  // Ders Genel Bilgisi Düzenleme State
  const [editingCourse, setEditingCourse] = useState(false);
  const [editCourseTitle, setEditCourseTitle] = useState(course.title);
  const [editCourseShort, setEditCourseShort] = useState(
    course.shortDescription
  );
  const [editCourseContent, setEditCourseContent] = useState(course.content);

  // Haftalık Konu ve Ders Notu Ekleme / Düzenleme State
  const [showWeekForm, setShowWeekForm] = useState(false);
  const [editingWeekId, setEditingWeekId] = useState<string | null>(null);
  const [weekNumber, setWeekNumber] = useState<number>(1);
  const [weekTitle, setWeekTitle] = useState("");
  const [weekNotes, setWeekNotes] = useState("");

  // Yeni Ödev / Ödev Düzenleme State (Modül 3)
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(
    null
  );
  const [asgTitle, setAsgTitle] = useState("");
  const [asgDesc, setAsgDesc] = useState("");
  const [asgDueDate, setAsgDueDate] = useState(() => {
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return toDatetimeLocalValue(nextWeek.toISOString());
  });
  const [asgMaxScore, setAsgMaxScore] = useState(100);

  // Yeni Duyuru / Duyuru Düzenleme State (Modül 5)
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<
    string | null
  >(null);
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");

  // Öğretmen Doğrudan Öğrenci Ekleme State (Modül 2)
  const [selectedStudentId, setSelectedStudentId] = useState(
    availableStudents[0]?.id || ""
  );

  // ================= MODÜL 2: DERS DÜZENLEME VE SİLME =================
  const handleUpdateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/courses/${course.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editCourseTitle,
          shortDescription: editCourseShort,
          content: editCourseContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ders güncellenemedi.");
        return;
      }
      setCourse({ ...course, ...data.course });
      setEditingCourse(false);
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCourse = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/courses/${course.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/dersler");
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || "Ders silinemedi.");
      }
    } finally {
      setBusy(false);
    }
  };

  // ================= HAFTALIK KONU VE DERS NOTU EKLEME / DÜZENLEME / SİLME =================
  const openNewWeekForm = (presetWeekNumber?: number) => {
    setEditingWeekId(null);
    const nextNum =
      presetWeekNumber ??
      (weeks.length > 0 ? Math.max(...weeks.map((w) => w.weekNumber)) + 1 : 1);
    setWeekNumber(nextNum);
    setWeekTitle("");
    setWeekNotes("");
    setShowWeekForm(true);
  };

  const openEditWeekForm = (w: CourseWeek) => {
    setEditingWeekId(w.id);
    setWeekNumber(w.weekNumber);
    setWeekTitle(w.title);
    setWeekNotes(w.notes);
    setShowWeekForm(true);
  };

  const handleSaveWeek = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const url = editingWeekId
        ? `/api/weeks/${editingWeekId}`
        : `/api/courses/${course.id}/weeks`;
      const method = editingWeekId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekNumber: Number(weekNumber),
          title: weekTitle,
          notes: weekNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Haftalık ders notu kaydedilemedi.");
        return;
      }

      if (editingWeekId) {
        setWeeks((prev) =>
          prev.map((w) => (w.id === editingWeekId ? { ...w, ...data.week } : w))
        );
        setSelectedNodeId(editingWeekId);
      } else {
        setWeeks((prev) => [...prev, data.week]);
        setSelectedNodeId(data.week.id);
      }
      setExpandedWeekNumbers((prev) => ({
        ...prev,
        [Number(weekNumber)]: true,
      }));
      setShowWeekForm(false);
      setEditingWeekId(null);
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteWeek = async (weekId: string) => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/weeks/${weekId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const remaining = weeks.filter((w) => w.id !== weekId);
        setWeeks(remaining);
        if (selectedNodeId === weekId) {
          setSelectedNodeId(
            remaining.length > 0 ? remaining[0].id : "overview"
          );
        }
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || "Haftalık konu silinemedi.");
      }
    } finally {
      setBusy(false);
    }
  };

  // ================= MODÜL 2: ÖĞRENCİ KATILMA İSTEĞİ / AYRILMA =================
  const handleStudentRequestJoin = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Katılma isteği gönderilemedi.");
        return;
      }
      setEnrollmentStatus("pending");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleStudentLeaveOrWithdraw = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/enrollments`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEnrollmentStatus(null);
        router.push("/dersler");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  // ================= MODÜL 2: ÖĞRETMEN KAYIT YÖNETİMİ =================
  const handleTeacherEnrollmentAction = async (
    enrollmentId: string,
    action: "approve" | "reject"
  ) => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/enrollments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enrollmentId, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "İşlem başarısız.");
        return;
      }
      if (action === "approve") {
        setEnrollments((prev) =>
          prev.map((e) =>
            e.id === enrollmentId ? { ...e, status: "approved" } : e
          )
        );
      } else {
        const removed = enrollments.find((e) => e.id === enrollmentId);
        setEnrollments((prev) => prev.filter((e) => e.id !== enrollmentId));
        if (removed) {
          setAvailableStudents((prev) => [
            ...prev,
            {
              id: removed.studentId,
              name: removed.studentName || "Öğrenci",
              email: removed.studentEmail || "",
            },
          ]);
        }
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleTeacherDirectAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudentId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Öğrenci eklenemedi.");
        return;
      }
      const addedStudent = availableStudents.find(
        (s) => s.id === selectedStudentId
      );
      if (addedStudent) {
        setEnrollments((prev) => [
          ...prev,
          {
            ...data.enrollment,
            studentName: addedStudent.name,
            studentEmail: addedStudent.email,
          },
        ]);
        const remaining = availableStudents.filter(
          (s) => s.id !== selectedStudentId
        );
        setAvailableStudents(remaining);
        setSelectedStudentId(remaining[0]?.id || "");
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleTeacherRemoveStudent = async (studentId: string) => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(
        `/api/courses/${course.id}/enrollments?studentId=${encodeURIComponent(
          studentId
        )}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const removed = enrollments.find((e) => e.studentId === studentId);
        setEnrollments((prev) =>
          prev.filter((e) => e.studentId !== studentId)
        );
        if (removed) {
          const nextList = [
            ...availableStudents,
            {
              id: removed.studentId,
              name: removed.studentName || "Öğrenci",
              email: removed.studentEmail || "",
            },
          ];
          setAvailableStudents(nextList);
          if (!selectedStudentId) setSelectedStudentId(nextList[0]?.id || "");
        }
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  // ================= MODÜL 3: ÖDEV EKLEME / DÜZENLEME / SİLME =================
  const openNewAssignmentForm = () => {
    setEditingAssignmentId(null);
    setAsgTitle("");
    setAsgDesc("");
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    setAsgDueDate(toDatetimeLocalValue(nextWeek.toISOString()));
    setAsgMaxScore(100);
    setShowAssignmentForm(true);
  };

  const openEditAssignmentForm = (asg: EnrichedAssignment) => {
    setEditingAssignmentId(asg.id);
    setAsgTitle(asg.title);
    setAsgDesc(asg.description);
    setAsgDueDate(toDatetimeLocalValue(asg.dueDate));
    setAsgMaxScore(asg.maxScore);
    setShowAssignmentForm(true);
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const url = editingAssignmentId
        ? `/api/assignments/${editingAssignmentId}`
        : `/api/courses/${course.id}/assignments`;
      const method = editingAssignmentId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: asgTitle,
          description: asgDesc,
          dueDate: new Date(asgDueDate).toISOString(),
          maxScore: Number(asgMaxScore),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ödev kaydedilemedi.");
        return;
      }

      if (editingAssignmentId) {
        setAssignments((prev) =>
          prev
            .map((a) =>
              a.id === editingAssignmentId
                ? { ...a, ...data.assignment }
                : a
            )
            .sort(
              (a, b) =>
                new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
            )
        );
      } else {
        setAssignments((prev) =>
          [...prev, { ...data.assignment, mySubmission: null }].sort(
            (a, b) =>
              new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
          )
        );
      }
      setShowAssignmentForm(false);
      setEditingAssignmentId(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  // ================= MODÜL 5: DUYURU EKLEME / DÜZENLEME / SİLME =================
  const openNewAnnouncementForm = () => {
    setEditingAnnouncementId(null);
    setAnnTitle("");
    setAnnContent("");
    setShowAnnouncementForm(true);
  };

  const openEditAnnouncementForm = (ann: Announcement) => {
    setEditingAnnouncementId(ann.id);
    setAnnTitle(ann.title);
    setAnnContent(ann.content);
    setShowAnnouncementForm(true);
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const url = editingAnnouncementId
        ? `/api/announcements/${editingAnnouncementId}`
        : `/api/courses/${course.id}/announcements`;
      const method = editingAnnouncementId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: annTitle,
          content: annContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Duyuru kaydedilemedi.");
        return;
      }

      if (editingAnnouncementId) {
        setAnnouncements((prev) =>
          prev.map((a) =>
            a.id === editingAnnouncementId
              ? { ...a, ...data.announcement }
              : a
          )
        );
      } else {
        setAnnouncements((prev) => [
          {
            ...data.announcement,
            authorName: user.name,
            courseTitle: course.title,
          },
          ...prev,
        ]);
      }
      setShowAnnouncementForm(false);
      setEditingAnnouncementId(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/announcements/${announcementId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setAnnouncements((prev) =>
          prev.filter((a) => a.id !== announcementId)
        );
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const pendingEnrollments = enrollments.filter((e) => e.status === "pending");
  const approvedEnrollments = enrollments.filter(
    (e) => e.status === "approved"
  );

  const completedCount = assignments.filter((a) => a.mySubmission !== null)
    .length;
  const courseProgress =
    assignments.length > 0
      ? Math.round((completedCount / assignments.length) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Üst Kompakt Ders Başlığı ve Sekmeler */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href="/dersler"
                className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-indigo-600"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Dersler
              </Link>
              <span className="text-slate-300">/</span>
              <span className="font-medium text-indigo-700">
                {course.teacherName}
              </span>
              {isOwner && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  Dersin Öğretmeni
                </span>
              )}
              {!isOwner && enrollmentStatus === "approved" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" />
                  Kayıtlı
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {course.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {course.shortDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("content");
                    setSelectedNodeId("overview");
                    setEditingCourse(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Dersi Düzenle
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteCourse}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Dersi Sil
                </button>
              </>
            )}

            {!isOwner &&
              user.role === "student" &&
              enrollmentStatus === "approved" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleStudentLeaveOrWithdraw}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Dersten Ayrıl
                </button>
              )}
          </div>
        </div>

        {/* Sekme Çubuğu */}
        {canAccessFullCourse && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab("content")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  activeTab === "content"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Layers className="w-4 h-4" />
                Ders Notları ({weeks.length} Konu)
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("assignments")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  activeTab === "assignments"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <FileText className="w-4 h-4" />
                Ödevler ({assignments.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("announcements")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  activeTab === "announcements"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Megaphone className="w-4 h-4" />
                Duyurular ({announcements.length})
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => setActiveTab("students")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    activeTab === "students"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Öğrenciler ({approvedEnrollments.length})
                  {pendingEnrollments.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
                      +{pendingEnrollments.length}
                    </span>
                  )}
                </button>
              )}
            </div>

            {user.role === "student" && assignments.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Ödev İlerlemesi:</span>
                <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${courseProgress}%` }}
                  />
                </div>
                <strong className="text-indigo-700">%{courseProgress}</strong>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Kayıtlı Olmayan Kullanıcılar İçin Kilitli Görünüm */}
      {!canAccessFullCourse ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Ders İçeriği, Haftalık Konu Ağacı ve Ödevler Kayıtlı Öğrencilere
            Özeldir
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
            Modül 2 yetki kuralı gereğince dersin haftalık konu ağacını, ders
            notlarını, ödevlerini ve duyurularını yalnızca dersin öğretmeni ve
            derse kaydı onaylanmış öğrenciler görüntüleyebilir.
          </p>

          {user.role === "student" ? (
            enrollmentStatus === "pending" ? (
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                  <Clock className="w-4 h-4" />
                  Katılma isteğiniz öğretmenin onayını bekliyor.
                </div>
                <div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStudentLeaveOrWithdraw}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                  >
                    <XCircle className="w-4 h-4" />
                    Bekleyen İsteği Geri Çek
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleStudentRequestJoin}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-sm"
              >
                <Send className="w-4 h-4" />
                Derse Katılma İsteği Gönder
              </button>
            )
          ) : (
            <p className="text-xs text-slate-500">
              Bu ders başka bir öğretmen tarafından yönetilmektedir.
            </p>
          )}
        </div>
      ) : (
        <>
          {/* ================= SEKME 1: MOODLE TARZI AĞAÇ MENÜ + GENİŞ DERS NOTU OKUMA ALANI ================= */}
          {activeTab === "content" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* SOL PANEL: MOODLE AĞAÇ MENÜ (COURSE INDEX) */}
              {!sidebarCollapsed && (
                <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden lg:sticky lg:top-20">
                  <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Ders İndeksi
                      </h2>
                    </div>

                    <div className="flex items-center gap-1">
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => openNewWeekForm()}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700"
                          title="Yeni Hafta veya Konu Ekle"
                        >
                          <Plus className="w-3 h-3" />
                          Konu Ekle
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSidebarCollapsed(true)}
                        className="hidden lg:inline-flex p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                        title="Ağaç Menüyü Daralt (Tam Ekran Okuma)"
                      >
                        <PanelLeftClose className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Ağaç Yapısı */}
                  <div className="p-2.5 max-h-[72vh] overflow-y-auto space-y-1.5 text-xs">
                    {/* 0. Genel Klasörü */}
                    <div>
                      <button
                        type="button"
                        onClick={() => toggleWeekFolder(0)}
                        className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg font-bold text-slate-700 hover:bg-slate-100 text-left"
                      >
                        {expandedWeekNumbers[0] !== false ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <FolderOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>Genel</span>
                      </button>

                      {expandedWeekNumbers[0] !== false && (
                        <div className="ml-3.5 pl-2.5 border-l border-slate-200 mt-1 space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedNodeId("overview");
                              setShowWeekForm(false);
                            }}
                            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                              selectedNodeId === "overview" && !showWeekForm
                                ? "bg-indigo-50 text-indigo-700 font-semibold"
                                : "text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              Ders Genel Tanıtımı
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Haftalık Klasörler ve Alt Konuları */}
                    {weekGroups.map(([wkNum, items]) => {
                      const isExpanded = expandedWeekNumbers[wkNum] !== false;
                      const hasSelectedChild = items.some(
                        (i) => i.id === selectedNodeId
                      );

                      return (
                        <div key={`tree-week-${wkNum}`}>
                          <div className="flex items-center justify-between group rounded-lg hover:bg-slate-100 pr-1">
                            <button
                              type="button"
                              onClick={() => toggleWeekFolder(wkNum)}
                              className={`flex-1 flex items-center gap-1.5 px-2 py-1.5 font-bold text-left ${
                                hasSelectedChild
                                  ? "text-indigo-700"
                                  : "text-slate-800"
                              }`}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              {isExpanded ? (
                                <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              ) : (
                                <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              )}
                              <span>{wkNum}. Hafta</span>
                              <span className="text-[10px] font-normal text-slate-400 ml-auto">
                                ({items.length})
                              </span>
                            </button>

                            {isOwner && (
                              <button
                                type="button"
                                onClick={() => openNewWeekForm(wkNum)}
                                title={`${wkNum}. Haftaya Yeni Konu / Ders Notu Ekle`}
                                className="opacity-70 group-hover:opacity-100 p-1 rounded hover:bg-indigo-100 text-indigo-600"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {isExpanded && (
                            <div className="ml-3.5 pl-2.5 border-l border-slate-200 mt-1 space-y-0.5">
                              {items.map((topic) => {
                                const isSelected =
                                  selectedNodeId === topic.id && !showWeekForm;
                                return (
                                  <button
                                    key={topic.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedNodeId(topic.id);
                                      setShowWeekForm(false);
                                      setEditingCourse(false);
                                    }}
                                    className={`w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                                      isSelected
                                        ? "bg-indigo-600 text-white font-semibold shadow-sm"
                                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                    }`}
                                  >
                                    <FileText
                                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                        isSelected
                                          ? "text-indigo-200"
                                          : "text-slate-400"
                                      }`}
                                    />
                                    <span className="leading-snug line-clamp-2">
                                      {topic.title}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {weekGroups.length === 0 && (
                      <div className="px-3 py-4 text-center text-slate-400">
                        Henüz haftalık konu eklenmemiş.
                      </div>
                    )}
                  </div>
                </aside>
              )}

              {/* SAĞ PANEL: GENİŞ DERS NOTU OKUMA VE DÜZENLEME ALANI */}
              <div
                className={`${
                  sidebarCollapsed ? "lg:col-span-12" : "lg:col-span-9"
                } bg-white border border-slate-200 rounded-2xl shadow-sm min-h-[560px] flex flex-col justify-between`}
              >
                <div className="p-6 sm:p-8 lg:p-10">
                  {/* Üst Araç Çubuğu: Ağaç Menüyü Göster / Konum (Breadcrumb) / Öğretmen Butonları */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      {sidebarCollapsed && (
                        <button
                          type="button"
                          onClick={() => setSidebarCollapsed(false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
                          title="Ders İndeksi Ağaç Menüsünü Aç"
                        >
                          <PanelLeftOpen className="w-4 h-4 text-indigo-600" />
                          <span>Konu Ağacı</span>
                        </button>
                      )}

                      {showWeekForm ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                          {editingWeekId
                            ? `${weekNumber}. Hafta — Konu Düzenleme`
                            : "Yeni Haftalık Konu ve Ders Notu"}
                        </span>
                      ) : selectedNodeId === "overview" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                          Genel / Ders Tanıtımı
                        </span>
                      ) : activeWeekItem ? (
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-bold">
                            {activeWeekItem.weekNumber}. Hafta
                          </span>
                          <span className="text-xs text-slate-400">
                            Ders Notu
                          </span>
                        </div>
                      ) : null}
                    </div>

                    {/* Sağ Öğretmen Aksiyonları */}
                    {isOwner && !showWeekForm && (
                      <div className="flex flex-wrap items-center gap-2">
                        {selectedNodeId === "overview" ? (
                          <button
                            type="button"
                            onClick={() => setEditingCourse(!editingCourse)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Tanıtımı Düzenle
                          </button>
                        ) : activeWeekItem ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                openNewWeekForm(activeWeekItem.weekNumber)
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              {activeWeekItem.weekNumber}. Haftaya Konu Ekle
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditWeekForm(activeWeekItem)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Notu Düzenle
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleDeleteWeek(activeWeekItem.id)
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Sil
                            </button>
                          </>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => openNewWeekForm()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-sm"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          Yeni Hafta Ekle
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ANA İÇERİK GÖVDESİ */}
                  {showWeekForm && isOwner ? (
                    /* 1. Haftalık Konu & Ders Notu Ekleme/Düzenleme Formu */
                    <form onSubmit={handleSaveWeek} className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Hafta Numarası
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            max={52}
                            value={weekNumber}
                            onChange={(e) =>
                              setWeekNumber(Number(e.target.value))
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            Konu Başlığı (Ağaç menüde görünecek başlık)
                          </label>
                          <input
                            type="text"
                            required
                            value={weekTitle}
                            onChange={(e) => setWeekTitle(e.target.value)}
                            placeholder="Örn: 1.3 Sunucu Aksiyonları ve Form Doğrulama"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Konuya Ait Ders Notu (Biçimli Metin Editörü)
                        </label>
                        <RichTextEditor
                          value={weekNotes}
                          onChange={setWeekNotes}
                          placeholder="Konuya ait detaylı ders notlarını, alt başlıkları, kod örneklerini ve kaynak bağlantılarını biçimli olarak buraya yazın..."
                          minHeight="320px"
                        />
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowWeekForm(false);
                            setEditingWeekId(null);
                          }}
                          className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                        >
                          İptal
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 shadow-sm"
                        >
                          <Save className="w-4 h-4" />
                          {editingWeekId
                            ? "Ders Notunu Güncelle"
                            : "Konuyu ve Ders Notunu Kaydet"}
                        </button>
                      </div>
                    </form>
                  ) : selectedNodeId === "overview" ? (
                    /* 2. Ders Genel Tanıtımı Gösterimi veya Düzenlemesi */
                    editingCourse && isOwner ? (
                      <form onSubmit={handleUpdateCourse} className="space-y-4">
                        <h2 className="text-lg font-bold text-slate-900">
                          Ders Genel Bilgilerini Düzenle
                        </h2>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Ders Başlığı
                          </label>
                          <input
                            type="text"
                            required
                            value={editCourseTitle}
                            onChange={(e) => setEditCourseTitle(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Kısa Açıklama
                          </label>
                          <input
                            type="text"
                            required
                            value={editCourseShort}
                            onChange={(e) => setEditCourseShort(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Biçimli Ders Genel İçeriği
                          </label>
                          <RichTextEditor
                            value={editCourseContent}
                            onChange={setEditCourseContent}
                            minHeight="280px"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCourse(false)}
                            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                          >
                            İptal
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                          >
                            <Save className="w-3.5 h-3.5" />
                            Kaydet
                          </button>
                        </div>
                      </form>
                    ) : (
                      <article className="max-w-3xl">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">
                          Ders Genel Tanıtımı
                        </h2>
                        <div className="text-base leading-relaxed">
                          <SafeHtml html={course.content} />
                        </div>
                      </article>
                    )
                  ) : activeWeekItem ? (
                    /* 3. Seçili Haftalık Konunun Geniş Ders Notu Görünümü */
                    <article className="max-w-4xl">
                      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6 leading-tight">
                        {activeWeekItem.title}
                      </h2>
                      <div className="text-base leading-relaxed">
                        <SafeHtml html={activeWeekItem.notes} />
                      </div>
                    </article>
                  ) : (
                    <div className="py-16 text-center text-sm text-slate-500">
                      Sol taraftaki konu ağacından bir konu seçin.
                    </div>
                  )}

                  {/* Ders Notu Tartışma ve Soru-Cevap Ortamı */}
                  {!showWeekForm && !editingCourse && (
                    <CourseDiscussion
                      courseId={course.id}
                      weekId={selectedNodeId}
                      currentUser={user}
                      isTeacher={isOwner}
                      topicTitle={
                        selectedNodeId === "overview"
                          ? "Ders Genel Tanıtımı"
                          : activeWeekItem?.title
                      }
                    />
                  )}
                </div>

                {/* ALT GEZİNME ÇUBUĞU: MOODLE ÖNCEKİ / SONRAKİ KONU BUTONLARI */}
                {!showWeekForm && !editingCourse && (
                  <div className="px-6 sm:px-8 py-4 bg-slate-50/80 border-t border-slate-200 rounded-b-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    {prevNode ? (
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(prevNode.id)}
                        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-left transition-colors group"
                      >
                        <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Önceki Konu
                          </span>
                          <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 line-clamp-1">
                            {prevNode.weekNumber > 0
                              ? `${prevNode.weekNumber}. Hafta: `
                              : ""}
                            {prevNode.label}
                          </span>
                        </div>
                      </button>
                    ) : (
                      <div />
                    )}

                    {nextNode ? (
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(nextNode.id)}
                        className="flex items-center justify-end gap-2.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-right transition-colors shadow-sm"
                      >
                        <div>
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
                            Sonraki Konu
                          </span>
                          <span className="text-xs font-bold line-clamp-1">
                            {nextNode.weekNumber > 0
                              ? `${nextNode.weekNumber}. Hafta: `
                              : ""}
                            {nextNode.label}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-indigo-200 shrink-0" />
                      </button>
                    ) : (
                      <div />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SEKME 2: MODÜL 3 — ÖDEVLER */}
          {activeTab === "assignments" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Ders Ödevleri (Son Teslim Tarihine Göre Sıralı)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Modül 3 — Her ödevin durumu (Açık / Süresi Geçti) ve maksimum
                    puanı aşağıda listelenir.
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={openNewAssignmentForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shrink-0 shadow-sm"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Yeni Ödev Ekle
                  </button>
                )}
              </div>

              {showAssignmentForm && isOwner && (
                <form
                  onSubmit={handleSaveAssignment}
                  className="bg-white border-2 border-indigo-200 rounded-2xl p-6 space-y-4 shadow-sm"
                >
                  <h3 className="text-sm font-bold text-indigo-950">
                    {editingAssignmentId ? "Ödevi Düzenle" : "Yeni Ödev Oluştur"}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-1">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ödev Başlığı
                      </label>
                      <input
                        type="text"
                        required
                        value={asgTitle}
                        onChange={(e) => setAsgTitle(e.target.value)}
                        placeholder="Örn: Ödev 3: API Güvenliği"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Son Teslim Tarihi
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={asgDueDate}
                        onChange={(e) => setAsgDueDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Maksimum Puan
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={1000}
                        value={asgMaxScore}
                        onChange={(e) => setAsgMaxScore(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Ödev Açıklaması (Biçimli Metin Editörü — Kural 1)
                    </label>
                    <RichTextEditor
                      value={asgDesc}
                      onChange={setAsgDesc}
                      placeholder="Ödev yönergesini, teslim kurallarını ve değerlendirme ölçütlerini biçimli olarak yazın..."
                      minHeight="160px"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAssignmentForm(false);
                        setEditingAssignmentId(null);
                      }}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {editingAssignmentId ? "Ödevi Güncelle" : "Ödevi Ekle"}
                    </button>
                  </div>
                </form>
              )}

              {assignments.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                  Bu derse henüz ödev eklenmemiş.
                </div>
              ) : (
                <div className="space-y-4">
                  {assignments.map((asg) => {
                    const isPast =
                      new Date(asg.dueDate).getTime() < new Date().getTime();
                    const sub = asg.mySubmission;

                    return (
                      <div
                        key={asg.id}
                        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:border-indigo-200 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                isPast
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              {isPast ? "Süresi Geçti" : "Açık"}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                              Maks. {asg.maxScore} Puan
                            </span>
                            {user.role === "student" && sub && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {sub.score !== null
                                  ? `Notlandırıldı: ${sub.score} / ${asg.maxScore}`
                                  : "Teslim Edildi"}
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-slate-500">
                            Son Teslim:{" "}
                            <strong className="text-slate-800">
                              {new Date(asg.dueDate).toLocaleDateString(
                                "tr-TR",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </strong>
                          </div>
                        </div>

                        <h3 className="text-base font-bold text-slate-900 mb-2">
                          {asg.title}
                        </h3>

                        <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 mb-4">
                          <SafeHtml html={asg.description} />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link
                            href={`/odevler/${asg.id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                          >
                            <Award className="w-3.5 h-3.5" />
                            {isOwner
                              ? "Teslimleri Gör ve Notlandır"
                              : sub
                              ? "Teslimimi ve Notumu Gör"
                              : "Ödevi Detaylı Gör & Teslim Et"}
                          </Link>

                          {isOwner && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditAssignmentForm(asg)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Düzenle
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteAssignment(asg.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Sil
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SEKME 3: MODÜL 5 — DUYURULAR */}
          {activeTab === "announcements" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Ders Duyuruları (Yeniden Eskiye)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Modül 5 — Öğretmen kendi dersine başlık ve editörle yazılmış
                    içerikli duyuru ekler, düzenler ve siler.
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={openNewAnnouncementForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shrink-0 shadow-sm"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Yeni Duyuru Ekle
                  </button>
                )}
              </div>

              {showAnnouncementForm && isOwner && (
                <form
                  onSubmit={handleSaveAnnouncement}
                  className="bg-white border-2 border-indigo-200 rounded-2xl p-6 space-y-4 shadow-sm"
                >
                  <h3 className="text-sm font-bold text-indigo-950">
                    {editingAnnouncementId
                      ? "Duyuruyu Düzenle"
                      : "Yeni Duyuru Yayınla"}
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Duyuru Başlığı
                    </label>
                    <input
                      type="text"
                      required
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Örn: Haftaya Canlı Kodlama Oturumu Hakkında"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Duyuru İçeriği (Biçimli Metin Editörü — Kural 1)
                    </label>
                    <RichTextEditor
                      value={annContent}
                      onChange={setAnnContent}
                      placeholder="Duyuru metnini biçimli olarak yazın..."
                      minHeight="150px"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAnnouncementForm(false);
                        setEditingAnnouncementId(null);
                      }}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                    >
                      İptal
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {editingAnnouncementId ? "Güncelle" : "Yayınla"}
                    </button>
                  </div>
                </form>
              )}

              {announcements.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                  Bu derste henüz duyuru paylaşılmamış.
                </div>
              ) : (
                <div className="space-y-4">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {ann.title}
                        </h3>
                        <span className="text-xs text-slate-400">
                          {new Date(ann.createdAt).toLocaleDateString("tr-TR", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 my-3">
                        <SafeHtml html={ann.content} />
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Yazan: {ann.authorName || course.teacherName}</span>
                        {ann.authorId === user.id && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditAnnouncementForm(ann)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100"
                            >
                              <Edit3 className="w-3 h-3" />
                              Düzenle
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteAnnouncement(ann.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-semibold hover:bg-rose-100"
                            >
                              <Trash2 className="w-3 h-3" />
                              Sil
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SEKME 4: MODÜL 2 — ÖĞRENCİLER VE KATILMA İSTEKLERİ YÖNETİMİ */}
          {activeTab === "students" && isOwner && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">
                    Bekleyen Katılma İstekleri ({pendingEnrollments.length})
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Öğrencilerin gönderdiği katılma isteklerini onaylayın veya
                    reddedin.
                  </p>

                  {pendingEnrollments.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">
                      Bekleyen katılma isteği bulunmuyor.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingEnrollments.map((req) => (
                        <div
                          key={req.id}
                          className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-xs font-bold text-slate-900">
                              {req.studentName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {req.studentEmail}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleTeacherEnrollmentAction(req.id, "approve")
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              Onayla
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleTeacherEnrollmentAction(req.id, "reject")
                              }
                              className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-semibold hover:bg-rose-200"
                            >
                              Reddet
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-1">
                    Derse Doğrudan Öğrenci Ekle
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Modül 2 — Öğretmen bir öğrenciyi istek beklemeden doğrudan
                    derse ekleyebilir.
                  </p>

                  {availableStudents.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">
                      Sistemdeki tüm öğrenciler bu derse kayıtlı veya istek
                      göndermiş durumda.
                    </p>
                  ) : (
                    <form
                      onSubmit={handleTeacherDirectAddStudent}
                      className="space-y-3"
                    >
                      <select
                        value={selectedStudentId}
                        onChange={(e) => setSelectedStudentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                      >
                        {availableStudents.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name} ({st.email})
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        disabled={busy || !selectedStudentId}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Öğrenciyi Derse Ekle
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h3 className="text-sm font-bold text-slate-900 mb-1">
                  Derse Kayıtlı Öğrenciler ({approvedEnrollments.length})
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Derse erişim yetkisi olan öğrenciler. İstediğiniz öğrenciyi
                  dersten çıkarabilirsiniz.
                </p>

                {approvedEnrollments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4">
                    Henüz bu derse kayıtlı öğrenci bulunmuyor.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {approvedEnrollments.map((enr) => (
                      <div
                        key={enr.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-900">
                            {enr.studentName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">
                            {enr.studentEmail}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleTeacherRemoveStudent(enr.studentId)
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Dersten Çıkar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
