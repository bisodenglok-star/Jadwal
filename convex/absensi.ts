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

export default function App() {
  const data = useQuery(api.absensi.getDashboard);
  const initMembers = useMutation(api.absensi.initMembers);
  const submitAbsen = useMutation(api.absensi.submitAbsen);
  const cancelAbsen = useMutation(api.absensi.cancelAbsen);
  const bookWeek = useMutation(api.absensi.bookWeek);
  const cancelBook = useMutation(api.absensi.cancelBook);

  const [note, setNote] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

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

  const handleBook = async (memberId: any, name: string, targetWeek: number) => {
    if (!confirm(`Ambil jatah (booking) untuk Pekan ke-${targetWeek} atas nama ${name}?`)) return;
    setLoadingId(memberId);
    try {
      await bookWeek({ memberId, targetWeek });
    } catch (err: any) {
      alert(err.message);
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
      alert(err.message);
    } finally {
      setLoadingId(null);
    }
  };
