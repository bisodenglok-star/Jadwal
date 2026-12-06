import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { CheckCircle2, Clock, UserCheck, Users, History, Sparkles, RotateCcw } from "lucide-react";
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

export default function App() {
  const data = useQuery(api.absensi.getDashboard);
  const initMembers = useMutation(api.absensi.initMembers);
  const submitAbsen = useMutation(api.absensi.submitAbsen);
  const cancelAbsen = useMutation(api.absensi.cancelAbsen);
  const [note, setNote] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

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
  const progressPercent = Math.round((completedCount / data.members.length) * 100);
  const currentCycle = Math.floor((data.recentLogs?.length || 0) / 6) + 1;

  const handleAbsen = async (memberId: any, name: string) => {
    if (!confirm(`Konfirmasi absen pekan ini atas nama ${name}?`)) return;
    setLoadingId(memberId);
    try {
      await submitAbsen({ memberId, note: note.trim() || undefined });
      setNote("");
    } catch (err: any) {
      alert(err.message);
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
      alert(err.message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div>
          <h1>Absensi Pekanan</h1>
          <p>Putaran bergilir 6 anggota</p>
        </div>
        <span className="cycle-badge">Putaran #{currentCycle}</span>
      </header>

      {/* Banner Status Pekan Ini */}
      {data.isThisWeekDone && data.latestLog ? (
        <div className="banner done">
          <div className="banner-icon">
            <CheckCircle2 size={24} color="white" />
          </div>
          <div>
            <h2>Pekan ini sudah aman!</h2>
            <p>
              Diisi oleh <strong>{data.latestLog.memberName}</strong> pada{" "}
              {new Date(data.latestLog.timestamp).toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
              .
            </p>
          </div>
        </div>
      ) : (
        <div className="banner pending">
          <div className="banner-icon">
            <Clock size={24} color="white" />
          </div>
          <div>
            <h2>Pekan ini belum ada absen</h2>
            <p>Silakan pilih salah satu anggota yang masih punya jatah di bawah ini.</p>
          </div>
        </div>
      )}

      {/* Progress Putaran */}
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

      {/* Input Catatan */}
      <div className="note-box">
        <input
          type="text"
          className="note-input"
          placeholder="Tulis catatan opsional sebelum absen..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {/* Daftar 6 Anggota */}
      <div className="section-title">
        <Sparkles size={14} color="#059669" /> Status Anggota Putaran Ini
      </div>
      <div className="member-list">
        {data.members.map((m: any, idx: number) => (
          <div key={m._id} className={`member-card ${m.hasAttendedInCycle ? "attended" : ""}`}>
            <div className="member-info">
              <div className="avatar" style={{ background: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}>
                {getInitials(m.name)}
              </div>
              <div>
                <div className="member-name">{m.name}</div>
                <div className="member-sub">
                  {m.hasAttendedInCycle ? "Sudah kebagian di putaran ini" : "Menunggu giliran absen"}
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
                  style={{
                    background: "#fee2e2",
                    color: "#dc2626",
                    border: "none",
                    padding: "6px 8px",
                    borderRadius: "10px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "3px",
                  }}
                >
                  <RotateCcw size={12} /> Batal
                </button>
              </div>
            ) : (
              <button
                disabled={loadingId === m._id}
                onClick={() => handleAbsen(m._id, m.name)}
                className="btn-absen"
              >
                {loadingId === m._id ? "..." : "Absen"}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Riwayat Terakhir */}
      {data.recentLogs.length > 0 && (
        <div>
          <div className="section-title">
            <History size={14} color="#64748b" /> Riwayat Absensi
          </div>
          <div className="history-card">
            {data.recentLogs.map((log: any) => (
              <div key={log._id} className="history-item">
                <div>
                  <div>
                    <span className="history-name">{log.memberName}</span>
                    <span className="cycle-tag">Putaran #{log.cycleNumber}</span>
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
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
