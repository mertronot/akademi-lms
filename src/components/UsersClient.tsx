"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PublicUser, UserRole } from "@/lib/types";
import { SafeHtml } from "@/components/SafeHtml";
import { Users, Shield, UserCheck, Trash2, ChevronDown, ChevronUp } from "lucide-react";

export function UsersClient({
  initialUsers,
  currentUserId,
}: {
  initialUsers: PublicUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [users, setUsers] = useState<PublicUser[]>(initialUsers);
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setError("");
    setBusyId(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Rol değiştirilemedi.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (target: PublicUser) => {
    setError("");
    setBusyId(target.id);
    try {
      const res = await fetch(`/api/users/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Üye silinemedi.");
        return;
      }
      if (target.id === currentUserId) {
        router.push("/giris");
        router.refresh();
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      router.refresh();
    } catch {
      setError("Sunucu hatası oluştu.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Üye Listesi ve Rol Yönetimi
            </h1>
            <p className="text-xs text-slate-500">
              Modül 1 — Öğretmen tüm üyeleri listeler, üye rolünü (Öğrenci /
              Öğretmen) değiştirir veya üye hesabını siler.
            </p>
          </div>
        </div>
        <div className="text-xs font-semibold text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl">
          Toplam {users.length} Kayıtlı Üye
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                <th className="py-3.5 px-4 font-semibold">Ad Soyad</th>
                <th className="py-3.5 px-4 font-semibold">E-posta</th>
                <th className="py-3.5 px-4 font-semibold">Mevcut Rol</th>
                <th className="py-3.5 px-4 font-semibold">Rol Değiştir</th>
                <th className="py-3.5 px-4 font-semibold text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => {
                const isExpanded = expandedUserId === u.id;
                const isBusy = busyId === u.id;

                return (
                  <React.Fragment key={u.id}>
                    <tr className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{u.name}</span>
                          {u.id === currentUserId && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                              Siz
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-xs">
                        {u.email}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            u.role === "teacher"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {u.role === "teacher" ? (
                            <>
                              <Shield className="w-3 h-3" />
                              Öğretmen
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3 h-3" />
                              Öğrenci
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`${u.name} rolünü değiştir`}
                          disabled={isBusy}
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="student">Öğrenci</option>
                          <option value="teacher">Öğretmen</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedUserId(isExpanded ? null : u.id)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium"
                          >
                            Hakkında
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-semibold"
                            title="Üyeyi Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Sil
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={5} className="px-6 py-4">
                          <div className="text-xs text-slate-500 mb-1 font-semibold">
                            {u.name} — Hakkında (Güvenli Biçimli Metin Gösterimi):
                          </div>
                          <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                            <SafeHtml html={u.about} />
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

