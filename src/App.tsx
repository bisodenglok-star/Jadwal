import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import {
  CheckCircle2,
  Clock,
  UserCheck,
  Users,
  History,
  Sparkles,
  RotateCcw,
  Calendar,
  BookmarkCheck,
  Lock,
  AlertCircle,
} from "lucide-react";
import "./index.css";

const api = anyApi;

const AVATAR_COLORS = [
  "linear-gradient(135deg, #3b82f6, #2563eb)",
  "linear-gradient(135deg, #8b5cf6, #7c3aed)",
  "linear-gradient(135deg, #ec4899, #db2777)",
  "linear-gradient(135deg, #10b981, #059669)",
  "linear-gradient(135deg, #f59e0b, #d97706)",
  "linear-gradient(135deg, #06b6d4, #0891b2)",
];

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getCalendarWeek(timestamp: number) {
  const date = new Date(timestamp);
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const monthName = date.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
  return { weekNo, monthName };
}

function cleanErrorMessage(err: any) {
  const msg = err?.message || "Terjadi kesalahan";
  const match = msg.match(/Uncaught Error:\s*(.+?)(?:\n|at handler|$)/);
  return match ? match[1].trim() : msg;
}

export default function App() {
  const data = useQuery(api.absensi.getDashboard);
  const initMembers = useMutation(api.absensi.initMembers);
  const submitAbsen = useMutation(api.absensi.submitAbsen);
  const cancelAbsen = useMutation(api.absensi.cancelAbsen);
  const bookWeek = useMutation(api.absensi.bookWeek);
  const cancelBook = useMutation(api.absensi.cancelBook);

  const [note, setNote] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [popupMsg, setPopupMsg] = useState<string | null>(null);

  const now = Date.now();
  const todayWeek = getCalendarWeek(now);

  if (data === undefined) {
    return (
      <div className="app-container" style={{ textAlign: "center", paddingTop: "100px", color: "#64748b" }}>
        Memuat jadwal tim...
      </div>
    );
  }

  if (data.members.length === 0) {
    return (
      <div className="app-container" style={{ textAlign: "center", paddingTop: "80px" }}>
        <Users size={48} color="#059669" style={{ margin: "0 auto 16px" }} />
        <h1 style={{ fontSize: "22px", fontWeight: 800, marginBottom: "8px" }}>Setup Awal Tim</h1>
        <p style={{ fontSize: "14px", color: "#64748b", marginBottom: "24px" }}>
          Masukkan 6 anggota tim ke database untuk memulai putaran.
        </p>
        <button onClick={() => initMembers()} className="btn-absen" style={{ padding: "14px 28px", fontSize: "15px" }}>
          Mulai Data 6 Anggota
        </button>
      </div>
    );
  }

  const completedCount = data.members.filter((m: any) => m.hasAttendedInCycle).length;
  const remainingCount = data.members.length - completedCount;
  const progressPercent = Math.round((completedCount / data.members.length) * 100);

  const lastLogCycle = data.recentLogs?.[0]?.cycleNumber || 1;
  const currentCycle = completedCount === 0 && (data.recentLogs?.length || 0) > 0 ? lastLogCycle + 1 : lastLogCycle;

  const startOffset = data.isThisWeekDone ? 1 : 0;
  const upcomingWeeks: number[] = [];
  for (let i = startOffset; i < startOffset + remainingCount; i++) {
    upcomingWeeks.push(getCalendarWeek(now + i * 7 * 24 * 60 * 60 * 1000).weekNo);
  }

  const bookedWeeksSet = new Set(
    data.members.map((m: any) => m.bookedForWeek).filter((w: any) => typeof w === "number")
  );
  const nextAvailableWeek = upcomingWeeks.find((w) => !bookedWeeksSet.has(w));

  const bookedList = data.members
    .filter((m: any) => typeof m.bookedForWeek === "number" && !m.hasAttendedInCycle)
    .sort((a: any, b: any) => a.bookedForWeek - b.bookedForWeek);

  const bookedThisWeek = data.members.find((m: any) => m.bookedForWeek === todayWeek.weekNo);

  const handleAbsen = async (memberId: any, name: string) => {
    if (!confirm(`Konfirmasi absen Pekan ke-${todayWeek.weekNo} atas nama ${name}?`)) return;
    setLoadingId(memberId);
    try {
      await submitAbsen({ memberId, note: note.trim() || undefined });
      setNote("");
    } catch (err: any) {
      setPopupMsg(cleanErrorMessage(err));
    } finally {
      setLoadingId(null);
    }
  };

  const handleCancel = async (memberId: any, name: string) => {
    if (!confirm(`Batalkan absen atas nama ${name}?`)) return;
    setLoadingId(memberId);
    try {
      await cancelAbsen({ memberId });
    } catch (err: any) {
      setPopupMsg(cleanErrorMessage(err));
    } finally {
      setLoadingId(null);
    }
  };

  const handleBook = async (memberId: any, name: string, targetWeek: number) => {
    if (!confirm(`Ambil jatah (booking) untuk Pekan ke-${targetWeek} atas nama ${name}?`)) return;
    setLoadingId(memberId);
    try {
      await bookWeek({ memberId, targetWeek });
    } catch (err: any) {
      setPopupMsg(cleanErrorMessage(err));
    } finally {
      setLoadingId(null);
    }
  };

  const handleCancelBook = async (memberId: any, name: string) => {
    if (!confirm(`Batalkan booking jatah atas nama ${name}?`)) return;
    setLoadingId(memberId);
    try {
      await cancelBook({ memberId });
    } catch (err: any) {
      setPopupMsg(cleanErrorMessage(err));
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="app-container">
      {popupMsg && (
        <div
          onClick={() => setPopupMsg(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            zIndex: 999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              borderRadius: "24px",
              padding: "24px",
              maxWidth: "340px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 20px 35px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "16px",
                background: "#fef3c7",
                color: "#d97706",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 14px",
              }}
            >
              <AlertCircle size={26} />
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: 800, color: "#0f172a", marginBottom: "8px" }}>
              Tidak Bisa Absen
            </h3>
            <p style={{ fontSize: "14px", color: "#475569", lineHeight: 1.5, marginBottom: "20px" }}>
              {popupMsg}
            </p>
            <button
              onClick={() => setPopupMsg(null)}
              className="btn-absen"
              style={{ width: "100%", padding: "12px", fontSize: "14px" }}
            >
              Mengerti
            </button>
          </div>
        </div>
      )}

      <header className="header">
        <div>
          <h1>Absensi Pekanan</h1>
          <p style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "4px", fontWeight: 600, color: "#059669" }}>
            <Calendar size={14} /> Pekan ke-{todayWeek.weekNo} ({todayWeek.monthName})
          </p>
        </div>
        <span className="cycle-badge">Putaran #{currentCycle}</span>
      </header>
      {data.isThisWeekDone && data.latestLog ? (
        <div className="banner done">
          <div className="banner-icon">
            <CheckCircle2 size={24} color="white" />
          </div>
          <div>
            <h2>Pekan ke-{todayWeek.weekNo} sudah aman!</h2>
            <p>
              Diisi oleh <strong>{data.latestLog.memberName}</strong> pada{" "}
              {new Date(data.latestLog.timestamp).toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
              . Absen baru dibuka Senin depan.
            </p>
          </div>
        </div>
      ) : (
        <div className="banner pending">
          <div className="banner-icon">
            <Clock size={24} color="white" />
          </div>
          <div>
            <h2>Pekan ke-{todayWeek.weekNo} belum ada absen</h2>
            <p>
              {bookedThisWeek
                ? `Jatah pekan ini sudah diambil oleh ${bookedThisWeek.name}. Tinggal klik Absen!`
                : "Silakan pilih salah satu anggota yang masih punya jatah di bawah ini."}
            </p>
          </div>
        </div>
      )}

      {bookedList.length > 0 && (
        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "16px", padding: "13px 16px", marginBottom: "18px", display: "flex", flexDirection: "column", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "12px", fontWeight: 800, color: "#1e3a8a", textTransform: "uppercase" }}>
            <BookmarkCheck size={16} color="#2563eb" /> Jadwal Booking Terencana
          </div>
          {bookedList.map((b: any) => (
            <div key={b._id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "white", padding: "8px 12px", borderRadius: "10px", border: "1px solid #dbeafe" }}>
              <div style={{ fontSize: "13px", color: "#1e293b" }}>
                <span style={{ fontWeight: 700, color: "#2563eb" }}>Pekan #{b.bookedForWeek}</span> — <strong>{b.name}</strong>
              </div>
              <button disabled={loadingId === b._id} onClick={() => handleCancelBook(b._id, b.name)} style={{ background: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", padding: "4px 8px", borderRadius: "7px", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}>
                Batal
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="progress-card">
        <div className="progress-top">
          <span>Progres Putaran 6 Pekan</span>
          <span style={{ color: "#059669" }}>
            {completedCount} / {data.members.length} Selesai
          </span>
        </div>
        <div className="progress-bar-bg">
          <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      {!data.isThisWeekDone && (
        <div className="note-box">
          <input
            type="text"
            className="note-input"
            placeholder={`Tulis catatan opsional Pekan ke-${todayWeek.weekNo}...`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      )}

      <div className="section-title">
        <Sparkles size={14} color="#059669" /> Status Anggota Putaran Ini
      </div>
      <div className="member-list">
        {data.members.map((m: any, idx: number) => {
          const hasBooked = typeof m.bookedForWeek === "number";
          const isBookedForNow = m.bookedForWeek === todayWeek.weekNo;

          return (
            <div key={m._id} className={`member-card ${m.hasAttendedInCycle ? "attended" : ""}`}>
              <div className="member-info">
                <div className="avatar" style={{ background: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}>
                  {getInitials(m.name)}
                </div>
                <div>
                  <div className="member-name" style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                    {m.name}
                    {hasBooked && (
                      <span style={{ fontSize: "10px", background: isBookedForNow ? "#fef3c7" : "#dbeafe", color: isBookedForNow ? "#b45309" : "#1d4ed8", padding: "2px 6px", borderRadius: "6px", fontWeight: 700 }}>
                        {isBookedForNow ? "Jatah Pekan Ini" : `Booking Pekan #${m.bookedForWeek}`}
                      </span>
                    )}
                  </div>
                  <div className="member-sub">
                    {m.hasAttendedInCycle
                      ? "Sudah kebagian di putaran ini"
                      : hasBooked
                      ? `Terjadwal Pekan ke-${m.bookedForWeek}`
                      : "Menunggu giliran absen"}
                  </div>
                </div>
              </div>

              {m.hasAttendedInCycle ? (
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span className="badge-done">
                    <UserCheck size={14} /> Selesai
                  </span>
                  <button
                    disabled={loadingId === m._id}
                    onClick={() => handleCancel(m._id, m.name)}
                    title="Batalkan absen"
                    style={{ background: "#fee2e2", color: "#dc2626", border: "none", padding: "6px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "3px" }}
                  >
                    <RotateCcw size={12} /> Batal
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "5px" }}>
                  {data.isThisWeekDone ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: 600, color: "#94a3b8", background: "#f1f5f9", padding: "5px 9px", borderRadius: "8px" }}>
                      <Lock size={12} /> Pekan Terisi
                    </span>
                  ) : (
                    <button disabled={loadingId === m._id} onClick={() => handleAbsen(m._id, m.name)} className="btn-absen">
                      {loadingId === m._id ? "..." : "Absen"}
                    </button>
                  )}

                  {!hasBooked && nextAvailableWeek && (
                    <button
                      disabled={loadingId === m._id}
                      onClick={() => handleBook(m._id, m.name, nextAvailableWeek)}
                      style={{ background: "transparent", color: "#2563eb", border: "1px solid #bfdbfe", padding: "4px 8px", borderRadius: "8px", fontSize: "10px", fontWeight: 700, cursor: "pointer" }}
                    >
                      + Jatah Pekan #{nextAvailableWeek}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {data.recentLogs.length > 0 && (
        <div>
          <div className="section-title">
            <History size={14} color="#64748b" /> Riwayat Absensi (3 Putaran Terakhir)
          </div>
          <div className="history-card">
            {data.recentLogs.map((log: any) => {
              const logWeek = getCalendarWeek(log.timestamp);
              return (
                <div key={log._id} className="history-item">
                  <div>
                    <div>
                      <span className="history-name">{log.memberName}</span>
                      <span className="cycle-tag">Pekan ke-{logWeek.weekNo}</span>
                      <span className="cycle-tag" style={{ marginLeft: "4px" }}>
                        Putaran #{log.cycleNumber}
                      </span>
                    </div>
                    {log.note && <div className="history-note">{log.note}</div>}
                  </div>
                  <div className="history-date">
                    {new Date(log.timestamp).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
