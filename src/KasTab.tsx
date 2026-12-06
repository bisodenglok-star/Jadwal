import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { Lock, Unlock, CheckSquare, Square, PlusCircle, ChevronLeft, ChevronRight, Settings, Calendar, X } from "lucide-react";

const api = anyApi;
const AUTH_STORAGE_KEY = "kas_bendahara_auth";

function getCurrentSundayUtc() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const day = wib.getUTCDay();
  const diffToSunday = day === 0 ? 0 : 7 - day;
  return Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate() + diffToSunday);
}

function getIsoWeekAndYear(sundayUtcMs: number) {
  const d = new Date(sundayUtcMs);
  d.setUTCDate(d.getUTCDate() - 3);
  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { isoYear, weekNo };
}

function getSundaysByMonth(year: number) {
  const months: { monthName: string; sundays: { ms: number; label: string; weekNo: number }[] }[] = [];
  for (let m = 0; m < 12; m++) {
    const monthName = new Date(Date.UTC(year, m, 1)).toLocaleDateString("id-ID", { month: "long", timeZone: "UTC" });
    const sundays: { ms: number; label: string; weekNo: number }[] = [];
    const daysInMonth = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(Date.UTC(year, m, day));
      if (dt.getUTCDay() === 0) {
        const ms = dt.getTime();
        const { weekNo } = getIsoWeekAndYear(ms);
        const label = dt.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
        sundays.push({ ms, label: `Ahad, ${label}`, weekNo });
      }
    }
    months.push({ monthName, sundays });
  }
  return months;
}

export default function KasTab({ onError }: { currentWeek?: number; currentYear?: number; onError: (msg: string) => void }) {
  const [selectedSundayMs, setSelectedSundayMs] = useState(getCurrentSundayUtc);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => new Date(getCurrentSundayUtc()).getUTCFullYear());
  const [excludeCash, setExcludeCash] = useState(false);

  const [auth, setAuth] = useState<{ user: string; pass: string } | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [userInput, setUserInput] = useState("");
  const [passInput, setPassInput] = useState("");
  const [initAmount, setInitAmount] = useState("");
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");

  const { isoYear, weekNo } = getIsoWeekAndYear(selectedSundayMs);

  const data = useQuery(api.kas.getKasData, { year: isoYear, weekNumber: weekNo });
  const checkLogin = useMutation(api.kas.checkLogin);
  const toggleDue = useMutation(api.kas.toggleDue);
  const setInitialBalance = useMutation(api.kas.setInitialBalance);
  const setLastPaidSilent = useMutation(api.kas.setLastPaidSilent);
  const addExpense = useMutation(api.kas.addExpense);

  if (!data) return <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>Memuat data kas...</div>;

  const dateText = new Date(selectedSundayMs).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const sundayLabel = `Ahad, ${dateText}`;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await checkLogin({ username: userInput, password: passInput });
      const creds = { user: userInput, pass: passInput };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(creds));
      setAuth(creds);
    } catch {
      onError("Username atau Password bendahara salah!");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
  };

  if (!auth) {
    return (
      <div className="progress-card" style={{ textAlign: "center", padding: "28px 20px" }}>
        <div style={{ width: "48px", height: "48px", background: "#d1fae5", color: "#059669", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
          <Lock size={24} />
        </div>
        <h2 style={{ fontSize: "17px", fontWeight: 800, marginBottom: "4px" }}>Akses Bendahara</h2>
        <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "18px" }}>
          Login sekali dan sesi akan tetap tersimpan selama tidak menekan tombol Kunci.
        </p>
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <input type="text" placeholder="Username" value={userInput} onChange={(e) => setUserInput(e.target.value)} className="note-input" required />
          <input type="password" placeholder="Password" value={passInput} onChange={(e) => setPassInput(e.target.value)} className="note-input" required />
          <button type="submit" className="btn-absen" style={{ padding: "12px", marginTop: "4px" }}>Buka Kunci Kas</button>
        </form>
      </div>
    );
  }

  const paidMap = new Map(data.weekDues.map((d: any) => [d.memberName, d]));
  const monthsData = showPicker ? getSundaysByMonth(pickerYear) : [];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {showPicker && (
        <div onClick={() => setShowPicker(false)} style={{ position: "fixed", inset: 0, background: "rgba(15, 23, 42, 0.55)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 999 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "white", borderRadius: "24px", padding: "20px", maxWidth: "400px", width: "100%", maxHeight: "80vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 35px rgba(0,0,0,0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#064e3b" }}>Pilih Pekan per Bulan</h3>
              <button onClick={() => setShowPicker(false)} style={{ background: "#f1f5f9", border: "none", borderRadius: "50%", width: "30px", height: "30px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#ecfdf5", padding: "8px 12px", borderRadius: "12px", marginBottom: "14px" }}>
              <button onClick={() => setPickerYear((y) => y - 1)} style={{ border: "none", background: "white", borderRadius: "8px", padding: "5px 8px", cursor: "pointer" }}><ChevronLeft size={16} /></button>
              <span style={{ fontWeight: 800, color: "#064e3b", fontSize: "15px" }}>Tahun {pickerYear}</span>
              <button onClick={() => setPickerYear((y) => y + 1)} style={{ border: "none", background: "white", borderRadius: "8px", padding: "5px 8px", cursor: "pointer" }}><ChevronRight size={16} /></button>
            </div>
            <div style={{ overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px", paddingRight: "4px" }}>
              {monthsData.map((m) => (
                <div key={m.monthName} style={{ borderBottom: "1px solid #f1f5f9", paddingBottom: "10px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#64748b", textTransform: "uppercase", marginBottom: "6px" }}>{m.monthName}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {m.sundays.map((s) => {
                      const isActive = s.ms === selectedSundayMs;
                      return (
                        <button key={s.ms} onClick={() => { setSelectedSundayMs(s.ms); setShowPicker(false); }} style={{ background: isActive ? "#059669" : "#f8fafc", color: isActive ? "white" : "#1e293b", border: isActive ? "1px solid #059669" : "1px solid #e2e8f0", borderRadius: "10px", padding: "6px 10px", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}>
                          {s.label} <span style={{ opacity: 0.75, fontSize: "10px" }}>(#{s.weekNo})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="banner done" style={{ marginBottom: 0, justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p style={{ fontSize: "12px", opacity: 0.9 }}>Total Saldo Kas Saat Ini</p>
          <h2 style={{ fontSize: "22px", margin: 0 }}>Rp {data.saldo.toLocaleString("id-ID")}</h2>
        </div>
        <button onClick={handleLogout} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", padding: "7px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
          <Unlock size={14} /> Kunci
        </button>
      </div>

      <div className="progress-card" style={{ marginBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", background: "#f8fafc", padding: "8px 10px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <button onClick={() => setSelectedSundayMs((ms) => ms - 7 * 86400000)} style={{ border: "1px solid #cbd5e1", background: "white", borderRadius: "8px", padding: "6px", cursor: "pointer" }}><ChevronLeft size={16} /></button>
          <button onClick={() => { setPickerYear(new Date(selectedSundayMs).getUTCFullYear()); setShowPicker(true); }} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "center", padding: "2px 8px" }}>
            <div style={{ fontWeight: 800, fontSize: "14px", color: "#064e3b", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px" }}><Calendar size={14} color="#059669" /> {sundayLabel}</div>
            <div style={{ fontSize: "11px", color: "#059669", fontWeight: 600 }}>Pekan ke-{weekNo} · Ketuk untuk pilih bulan</div>
          </button>
          <button onClick={() => setSelectedSundayMs((ms) => ms + 7 * 86400000)} style={{ border: "1px solid #cbd5e1", background: "white", borderRadius: "8px", padding: "6px", cursor: "pointer" }}><ChevronRight size={16} /></button>
        </div>

        <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: excludeCash ? "#fef3c7" : "#f8fafc", border: excludeCash ? "1px solid #fcd34d" : "1px solid #e2e8f0", padding: "9px 12px", borderRadius: "10px", marginBottom: "12px", cursor: "pointer", fontSize: "12px", fontWeight: 700, color: excludeCash ? "#92400e" : "#475569" }}>
          <span>Mode Tanpa Masuk Kas (Hanya Tandai Tanggal)</span>
          <input type="checkbox" checked={excludeCash} onChange={(e) => setExcludeCash(e.target.checked)} style={{ width: "16px", height: "16px", accentColor: "#d97706", cursor: "pointer" }} />
        </label>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {data.members.map((m: any) => {
            const dueRecord: any = paidMap.get(m.name);
            const isPaid = Boolean(dueRecord);
            const isZeroCash = isPaid && dueRecord.amount === 0;
            return (
              <div key={m._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "12px", background: isPaid ? "#ecfdf5" : "#f8fafc", border: "1px solid #e2e8f0" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>
                    {m.name}
                    {isZeroCash && <span style={{ fontSize: "10px", fontWeight: 700, background: "#fef3c7", color: "#b45309", padding: "2px 6px", borderRadius: "6px", marginLeft: "6px" }}>Tanpa Kas</span>}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Terakhir: {m.lastPaidInfo || "Belum ada"}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {!m.lastPaidInfo && (
                    <button onClick={() => { const val = prompt(`Setel tanda terakhir bayar untuk ${m.name}:`, sundayLabel); if (val !== null) setLastPaidSilent({ username: auth.user, password: auth.pass, memberId: m._id, infoText: val }); }} style={{ fontSize: "10px", background: "white", border: "1px solid #cbd5e1", borderRadius: "6px", padding: "4px 6px", color: "#475569", cursor: "pointer" }}>
                      Tandai Awal
                    </button>
                  )}
                  <button onClick={() => toggleDue({ username: auth.user, password: auth.pass, memberId: m._id, memberName: m.name, year: isoYear, weekNumber: weekNo, excludeFromCash: excludeCash })} style={{ background: "none", border: "none", cursor: "pointer", color: isPaid ? "#059669" : "#94a3b8", display: "flex", alignItems: "center" }}>
                    {isPaid ? <CheckSquare size={24} /> : <Square size={24} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="progress-card" style={{ marginBottom: 0 }}>
        <div className="section-title"><PlusCircle size={14} color="#dc2626" /> Catat Uang Keluar</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <input type="text" placeholder="Keterangan (misal: Beli perlengkapan)" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} className="note-input" />
          <div style={{ display: "flex", gap: "8px" }}>
            <input type="number" placeholder="Nominal (Rp)" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="note-input" />
            <button onClick={async () => { if (!expTitle || !expAmount) return; await addExpense({ username: auth.user, password: auth.pass, title: expTitle, amount: Number(expAmount) }); setExpTitle(""); setExpAmount(""); }} className="btn-absen" style={{ background: "#dc2626", whiteSpace: "nowrap" }}>Simpan</button>
          </div>
        </div>
      </div>

      <div className="progress-card" style={{ marginBottom: 0 }}>
        <div className="section-title"><Settings size={14} /> Atur Saldo Awal Kas (Saat Ini: Rp {data.initialBalance.toLocaleString("id-ID")})</div>
        <div style={{ display: "flex", gap: "8px" }}>
          <input type="number" placeholder="Nominal saldo awal..." value={initAmount} onChange={(e) => setInitAmount(e.target.value)} className="note-input" />
          <button onClick={async () => { if (!initAmount) return; await setInitialBalance({ username: auth.user, password: auth.pass, amount: Number(initAmount) }); setInitAmount(""); }} className="btn-absen">Setel</button>
        </div>
      </div>
    </div>
  );
}
