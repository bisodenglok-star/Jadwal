import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
const api = anyApi;
import { CheckCircle2, Clock, UserCheck, Users, History } from "lucide-react";

export default function App() {
  const data = useQuery(api.absensi.getDashboard);
  const initMembers = useMutation(api.absensi.initMembers);
  const submitAbsen = useMutation(api.absensi.submitAbsen);
  const [note, setNote] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);

  if (data === undefined) {
    return <div className="p-8 text-center text-slate-500">Memuat jadwal...</div>;
  }

  if (data.members.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <Users className="w-12 h-12 text-emerald-600 mb-3" />
        <h1 className="text-xl font-bold mb-2">Setup Awal Tim</h1>
        <p className="text-sm text-slate-500 mb-6">
          Klik tombol di bawah untuk memasukkan 6 anggota tim ke database.
        </p>
        <button
          onClick={() => initMembers()}
          className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold shadow"
        >
          Mulai Data 6 Anggota
        </button>
      </div>
    );
  }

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

  return (
    <div className="max-w-md mx-auto p-4 pb-16 space-y-6">
      <header className="pt-2">
        <h1 className="text-2xl font-bold text-slate-900">Absensi Pekanan</h1>
        <p className="text-sm text-slate-500">Putaran bergilir 6 anggota</p>
      </header>

      {/* Banner Penanda Pekan Ini */}
      {data.isThisWeekDone && data.latestLog ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-900">Pekan ini sudah aman!</p>
            <p className="text-sm text-emerald-700 mt-0.5">
              Diisi oleh <strong>{data.latestLog.memberName}</strong> pada{" "}
              {new Date(data.latestLog.timestamp).toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <Clock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Pekan ini belum ada absen</p>
            <p className="text-sm text-amber-700 mt-0.5">
              Silakan pilih salah satu anggota yang belum kebagian di bawah.
            </p>
          </div>
        </div>
      )}

      {/* Input Catatan Opsional */}
      <div>
        <input
          type="text"
          placeholder="Catatan opsional (misal: Minggu ke-2)..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Daftar 6 Anggota */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
          Status Putaran Saat Ini
        </h2>
        {data.members.map((m) => (
          <div
            key={m._id}
            className={`p-3.5 rounded-xl border flex items-center justify-between ${
              m.hasAttendedInCycle
                ? "bg-slate-100/70 border-slate-200 opacity-75"
                : "bg-white border-slate-200 shadow-sm"
            }`}
          >
            <div>
              <p className="font-semibold text-slate-800">{m.name}</p>
              <p className="text-xs text-slate-500">
                {m.hasAttendedInCycle ? "Sudah kebagian di putaran ini" : "Belum absen di putaran ini"}
              </p>
            </div>

            {m.hasAttendedInCycle ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                <UserCheck className="w-3.5 h-3.5" /> Selesai
              </span>
            ) : (
              <button
                disabled={loadingId === m._id}
                onClick={() => handleAbsen(m._id, m.name)}
                className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                {loadingId === m._id ? "..." : "Absen"}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Riwayat Terakhir */}
      {data.recentLogs.length > 0 && (
        <div className="space-y-2.5 pt-2">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <History className="w-4 h-4" /> Riwayat Absensi
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {data.recentLogs.map((log) => (
              <div key={log._id} className="p-3 flex justify-between items-center text-sm">
                <div>
                  <span className="font-medium text-slate-800">{log.memberName}</span>
                  <span className="ml-2 text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                    Putaran #{log.cycleNumber}
                  </span>
                  {log.note && <p className="text-xs text-slate-500 mt-0.5">{log.note}</p>}
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(log.timestamp).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
