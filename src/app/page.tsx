import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DashboardAnnouncements } from "@/components/DashboardAnnouncements";
import {
  Megaphone,
  CalendarDays,
  Plus,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Bell,
  Users,
  FileText,
  Flame,
} from "lucide-react";

export const dynamic = "force-dynamic";

const COURSE_ACCENTS = [
  "from-indigo-600 to-violet-600",
  "from-emerald-600 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-sky-600 to-blue-700",
];

function getRemainingTimeBadge(dueDateIso: string, nowMs: number) {
  const diffMs = new Date(dueDateIso).getTime() - nowMs;
  if (diffMs < 0) return null;

  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (hoursLeft < 24) {
    return {
      label: hoursLeft <= 1 ? "Son 1 saat!" : `Son ${hoursLeft} saat!`,
      urgent: "critical" as const,
    };
  }
  if (daysLeft <= 3) {
    return {
      label: `${daysLeft} gün kaldı`,
      urgent: "critical" as const,
    };
  }
  if (daysLeft <= 10) {
    return {
      label: `${daysLeft} gün kaldı`,
      urgent: "soon" as const,
    };
  }
  return {
    label: `${daysLeft} gün kaldı`,
    urgent: "normal" as const,
  };
}

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/giris");
  }

  const [
    allCourses,
    myEnrollments,
    recentAnnouncements,
    calendarAssignments,
    pendingRequests,
  ] = await Promise.all([
    db.listCourses(),
    db.listStudentEnrollments(user.id),
    db.listRecentAnnouncementsForUser(user, 5),
    db.listCalendarAssignmentsForUser(user),
    user.role === "teacher"
      ? db.listPendingEnrollmentsForTeacher(user.id)
      : Promise.resolve([]),
  ]);

  const enrollmentMap = new Map(
    myEnrollments.map((e) => [e.courseId, e.status])
  );

  const myCourses =
    user.role === "teacher"
      ? allCourses.filter((c) => c.teacherId === user.id)
      : allCourses.filter((c) => enrollmentMap.get(c.id) === "approved");

  const now = Date.now();

  // Süresi yaklaşan ve henüz teslim edilmemiş açık ödevleri en üste sırala
  const sortedAssignments = [...calendarAssignments].sort((a, b) => {
    const aDue = new Date(a.dueDate).getTime();
    const bDue = new Date(b.dueDate).getTime();
    const aOpenUnsubmitted = aDue >= now && !a.mySubmission;
    const bOpenUnsubmitted = bDue >= now && !b.mySubmission;

    if (aOpenUnsubmitted && !bOpenUnsubmitted) return -1;
    if (!aOpenUnsubmitted && bOpenUnsubmitted) return 1;

    const aOpen = aDue >= now;
    const bOpen = bDue >= now;
    if (aOpen && !bOpen) return -1;
    if (!aOpen && bOpen) return 1;

    return aDue - bDue;
  });

  const completedCount =
    user.role === "student"
      ? calendarAssignments.filter((a) => a.mySubmission !== null).length
      : 0;
  const progressPercentage =
    user.role === "student" && calendarAssignments.length > 0
      ? Math.round((completedCount / calendarAssignments.length) * 100)
      : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-2">
      {/* 1. Derslerim Bölümü */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold text-slate-900">Derslerim</h1>
            {user.role === "student" && calendarAssignments.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                %{progressPercentage} Ödev Tamamlandı
              </span>
            )}
            {user.role === "teacher" && pendingRequests.length > 0 && (
              <Link
                href={`/dersler/${pendingRequests[0].courseId}`}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold hover:bg-amber-200"
              >
                <Bell className="w-3 h-3" />
                {pendingRequests.length} Onay Bekleyen
              </Link>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dersler"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Tüm Dersler ({allCourses.length}) →
            </Link>
            {user.role === "teacher" && (
              <Link
                href="/dersler/yeni"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Ders Aç
              </Link>
            )}
          </div>
        </div>

        {myCourses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <p className="text-sm font-medium text-slate-600 mb-3">
              Henüz aktif dersiniz yok.
            </p>
            <Link
              href={user.role === "teacher" ? "/dersler/yeni" : "/dersler"}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              {user.role === "teacher" ? "Ders Oluştur" : "Ders Seç"}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myCourses.map((c, idx) => {
              const accent = COURSE_ACCENTS[idx % COURSE_ACCENTS.length];
              return (
                <Link
                  key={c.id}
                  href={`/dersler/${c.id}`}
                  className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex flex-col justify-between"
                >
                  <div
                    className={`h-16 bg-gradient-to-r ${accent} px-4 flex items-center justify-between text-white`}
                  >
                    <span className="px-2.5 py-0.5 rounded-lg bg-black/20 backdrop-blur text-xs font-bold">
                      {c.title.split(" ")[0]}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center group-hover:bg-white group-hover:text-slate-900 transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <h2 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 leading-snug">
                      {c.title}
                    </h2>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {c.enrolledCount}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-slate-400" />
                          {c.assignmentCount} Ödev
                        </span>
                      </div>

                      {user.role === "teacher" && c.pendingCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          +{c.pendingCount} İstek
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 truncate max-w-[110px]">
                          {c.teacherName.split(" (")[0]}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Alt İki Sütun: Ödevler (Süresi Yaklaşanlar Vurgulu) & Son 5 Duyuru */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sol 6 Sütun: Ödevler */}
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-indigo-600" />
              Ödevler
            </h2>
            <Link
              href="/takvim"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Takvim →
            </Link>
          </div>

          {sortedAssignments.length === 0 ? (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 text-center text-xs text-slate-400">
              Ödev bulunmuyor.
            </div>
          ) : (
            <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 overflow-hidden shadow-sm">
              {sortedAssignments.slice(0, 5).map((asg) => {
                const isPast = new Date(asg.dueDate).getTime() < now;
                const isSubmitted = Boolean(asg.mySubmission);
                const isGraded =
                  asg.mySubmission && asg.mySubmission.score !== null;
                const remaining = getRemainingTimeBadge(asg.dueDate, now);

                // Süresi yaklaşan ve henüz teslim edilmemiş (veya öğretmende açık olan) ödevleri vurgula
                const isApproachingHighlight =
                  !isPast &&
                  (user.role === "teacher" || !isSubmitted) &&
                  remaining !== null;

                return (
                  <Link
                    key={asg.id}
                    href={`/odevler/${asg.id}`}
                    className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isApproachingHighlight
                        ? remaining.urgent === "critical"
                          ? "border-l-4 border-l-rose-500 bg-rose-50/40 hover:bg-rose-50/70"
                          : "border-l-4 border-l-amber-500 bg-amber-50/40 hover:bg-amber-50/70"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {asg.courseTitle.split(" ")[0]}
                        </span>

                        {isApproachingHighlight && remaining && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold shadow-sm ${
                              remaining.urgent === "critical"
                                ? "bg-rose-600 text-white animate-pulse"
                                : "bg-amber-500 text-slate-950"
                            }`}
                          >
                            <Flame className="w-3 h-3" />
                            {remaining.label}
                          </span>
                        )}

                        <span className="text-[11px] text-slate-400">
                          Son:{" "}
                          {new Date(asg.dueDate).toLocaleDateString("tr-TR", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      </div>

                      <p
                        className={`text-xs sm:text-sm truncate ${
                          isApproachingHighlight
                            ? "font-bold text-slate-950"
                            : "font-semibold text-slate-800"
                        }`}
                      >
                        {asg.title}
                      </p>
                    </div>

                    {user.role === "student" ? (
                      isGraded ? (
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold shrink-0">
                          {asg.mySubmission?.score}/{asg.maxScore}
                        </span>
                      ) : isSubmitted ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Teslim
                        </span>
                      ) : isPast ? (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-xs font-semibold shrink-0">
                          Kapandı
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shrink-0 shadow-sm">
                          <Clock className="w-3.5 h-3.5" />
                          Teslim Et
                        </span>
                      )
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-bold shrink-0">
                        {asg.totalSubmissions}/{asg.enrolledStudentsCount}{" "}
                        Teslim
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Sağ 6 Sütun: Son 5 Duyuru */}
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-indigo-600" />
              Duyurular
            </h2>
            <span className="text-[11px] text-slate-400">Son 5 duyuru</span>
          </div>

          <DashboardAnnouncements announcements={recentAnnouncements} />
        </section>
      </div>
    </div>
  );
}
