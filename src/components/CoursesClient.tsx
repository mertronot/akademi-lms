"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EnrollmentStatus, PublicUser } from "@/lib/types";
import {
  BookOpen,
  PlusCircle,
  Users,
  FileText,
  CheckCircle2,
  Clock,
  Send,
  XCircle,
  LogOut,
  ArrowRight,
} from "lucide-react";

interface CourseListItem {
  id: string;
  title: string;
  shortDescription: string;
  teacherId: string;
  teacherName: string;
  createdAt: string;
  enrolledCount: number;
  pendingCount: number;
  assignmentCount: number;
  myEnrollmentStatus: EnrollmentStatus | null;
  isOwner: boolean;
}

export function CoursesClient({
  initialCourses,
  user,
}: {
  initialCourses: CourseListItem[];
  user: PublicUser;
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseListItem[]>(initialCourses);
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleRequestJoin = async (courseId: string) => {
    setError("");
    setBusyCourseId(courseId);
    try {
      const res = await fetch(`/api/courses/${courseId}/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Katılma isteği gönderilemedi.");
        return;
      }
      setCourses((prev) =>
        prev.map((c) =>
          c.id === courseId ? { ...c, myEnrollmentStatus: "pending" } : c
        )
      );
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleCancelOrLeave = async (courseId: string) => {
    setError("");
    setBusyCourseId(courseId);
    try {
      const res = await fetch(`/api/courses/${courseId}/enrollments`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "İşlem gerçekleştirilemedi.");
        return;
      }
      setCourses((prev) =>
        prev.map((c) =>
          c.id === courseId ? { ...c, myEnrollmentStatus: null } : c
        )
      );
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setBusyCourseId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Tüm Dersler</h1>
            <p className="text-xs text-slate-500">
              Modül 2 — Herkes ders listesini, kısa açıklamasını ve kendi
              katılım durumunu görür.
            </p>
          </div>
        </div>

        {user.role === "teacher" && (
          <Link
            href="/dersler/yeni"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Yeni Ders Oluştur
          </Link>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      {courses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-bold text-slate-800">
            Henüz açılmış bir ders bulunmuyor
          </h2>
          {user.role === "teacher" && (
            <Link
              href="/dersler/yeni"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <PlusCircle className="w-4 h-4" />
              İlk Dersi Oluştur
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => {
            const isBusy = busyCourseId === course.id;

            return (
              <div
                key={course.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-colors"
              >
                <div>
                  {/* Üst Etiket: Katılım Durumu */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {course.isOwner ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                        Dersin Öğretmenisiniz
                      </span>
                    ) : user.role === "student" ? (
                      course.myEnrollmentStatus === "approved" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Kayıtlısınız
                        </span>
                      ) : course.myEnrollmentStatus === "pending" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5" />
                          Onay Bekliyor
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                          Kayıtlı Değil
                        </span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                        Diğer Öğretmen Dersi
                      </span>
                    )}

                    {course.isOwner && course.pendingCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                        {course.pendingCount} Yeni İstek
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/dersler/${course.id}`}
                    className="block group"
                  >
                    <h2 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {course.title}
                    </h2>
                  </Link>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-3">
                    {course.shortDescription}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-700">
                      {course.teacherName}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {course.enrolledCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        {course.assignmentCount} Ödev
                      </span>
                    </div>
                  </div>

                  {/* Aksiyon Butonları */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dersler/${course.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                    >
                      <span>
                        {course.isOwner ||
                        course.myEnrollmentStatus === "approved"
                          ? "Ders İçeriğine Git"
                          : "Ders Detayı"}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {user.role === "student" && (
                      <>
                        {course.myEnrollmentStatus === null && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRequestJoin(course.id)}
                            className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Katılma İsteği
                          </button>
                        )}
                        {course.myEnrollmentStatus === "pending" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancelOrLeave(course.id)}
                            className="inline-flex items-center gap-1 py-2 px-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200 disabled:opacity-60"
                            title="Bekleyen katılma isteğini geri çek"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            İsteği Geri Çek
                          </button>
                        )}
                        {course.myEnrollmentStatus === "approved" && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCancelOrLeave(course.id)}
                            className="inline-flex items-center gap-1 py-2 px-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 disabled:opacity-60"
                            title="Dersten Ayrıl"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Ayrıl
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

