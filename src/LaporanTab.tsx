import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { Wallet, ArrowDownCircle, ArrowUpCircle, Users, CalendarCheck } from "lucide-react";

const api = anyApi;

function getSundayDateLabel(year: number, week: number) {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dayNum = jan4.getUTCDay() || 7;
  const mondayWeek1 = new Date(jan4.getTime() - (dayNum - 1) * 86400000);
  const sunday = new Date(mondayWeek1.getTime() + (week - 1) * 7 * 86400000 + 6 * 86400000);

  const dateStr = sunday.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `Ahad, ${dateStr}`;
}

export default function LaporanTab({ currentWeek, currentYear, absenLogs }: { currentWeek: number; currentYear: number; absenLogs: any[] }) {
  const kas = useQuery(api.kas.getKasData, { year: currentYear, weekNumber: currentWeek });

  if (!kas) return <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>Memuat laporan...</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      {/* Kartu Ringkasan Kas */}
      <div className="banner done" style={{ marginBottom: 0, flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Wallet size={24} />
          <div>
            <p style={{ fontSize: "12px", opacity: 0.9 }}>Saldo Kas Bersih</p>
            <h2 style={{ fontSize: "24px", margin: 0 }}>Rp {kas.saldo.toLocaleString("id-ID")}</h2>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", width: "100%", background: "rgba(255,255,255,0.15)", padding: "10px", borderRadius: "12px", fontSize: "12px" }}>
          <div>
            <div style={{ opacity: 0.85 }}>Saldo Awal + Masuk</div>
            <div style={{ fontWeight: 700, marginTop: "2px" }}>Rp {(kas.initialBalance + kas.totalMasuk).toLocaleString("id-ID")}</div>
          </div>
          <div>
            <div style={{ opacity: 0.85 }}>Total Uang Keluar</div>
            <div style={{ fontWeight: 700, marginTop: "2px" }}>Rp {kas.totalKeluar.toLocaleString("id-ID")}</div>
          </div>
        </div>
      </div>

      {/* Status Terakhir Bayar 6 Anggota (Umum) */}
      <div>
        <div className="section-title"><Users size={14} color="#059669" /> Status Terakhir Bayar Iuran</div>
        <div className="history-card">
          {kas.members.map((m: any) => (
            <div key={m._id} className="history-item">
              <span className="history-name">{m.name}</span>
              <span style={{ fontSize: "12px", fontWeight: 600, color: m.lastPaidInfo ? "#059669" : "#94a3b8", background: m.lastPaidInfo ? "#ecfdf5" : "#f1f5f9", padding: "4px 10px", borderRadius: "99px" }}>
                {m.lastPaidInfo || "Belum ada data"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Riwayat Uang Masuk & Keluar */}
      <div>
        <div className="section-title"><ArrowDownCircle size={14} color="#059669" /> Riwayat Iuran Masuk Terbaru</div>
        <div className="history-card">
          {kas.recentDues.length === 0 ? (
            <div className="history-item" style={{ color: "#94a3b8", fontSize: "13px" }}>Belum ada transaksi baru</div>
          ) : (
            kas.recentDues.map((d: any) => (
              <div key={d._id} className="history-item">
                <div>
                  <span className="history-name">{d.memberName}</span>
                  <span className="cycle-tag">{getSundayDateLabel(d.year, d.weekNumber)}</span>
                </div>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#059669" }}>+Rp {d.amount.toLocaleString("id-ID")}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div>
        <div className="section-title"><ArrowUpCircle size={14} color="#dc2626" /> Riwayat Uang Keluar</div>
        <div className="history-card">
          {kas.recentExpenses.length === 0 ? (
            <div className="history-item" style={{ color: "#94a3b8", fontSize: "13px" }}>Belum ada pengeluaran</div>
          ) : (
            kas.recentExpenses.map((e: any) => (
              <div key={e._id} className="history-item">
                <div>
                  <div className="history-name">{e.title}</div>
                  <div className="history-note">{new Date(e.timestamp).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</div>
                </div>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "#dc2626" }}>-Rp {e.amount.toLocaleString("id-ID")}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Rekap Absensi Pekanan */}
      <div>
        <div className="section-title"><CalendarCheck size={14} color="#2563eb" /> Rekap Absensi Pekanan</div>
        <div className="history-card">
          {absenLogs.map((log: any) => (
            <div key={log._id} className="history-item">
              <div>
                <span className="history-name">{log.memberName}</span>
                <span className="cycle-tag">Putaran #{log.cycleNumber}</span>
              </div>
              <span className="history-date">{new Date(log.timestamp).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
