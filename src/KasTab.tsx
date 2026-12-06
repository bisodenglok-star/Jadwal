import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { Lock, Unlock, CheckSquare, Square, PlusCircle, ChevronLeft, ChevronRight, Settings } from "lucide-react";

const api = anyApi;

// Menghitung tanggal hari Ahad yang sebenarnya dari Tahun & Pekan yang dipilih
function getSundayDateLabel(year: number, week: number) {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dayNum = jan4.getUTCDay() || 7;
  const mondayWeek1 = new Date(jan4.getTime() - (dayNum - 1) * 86400000);
  const sunday = new Date(mondayWeek1.getTime() + (week - 1) * 7 * 86400000 + 6 * 86400000);

  return sunday.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function KasTab({ currentWeek, currentYear, onError }: { currentWeek: number; currentYear: number; onError: (msg: string) => void }) {
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedWeek, setSelectedWeek] = useState(currentWeek);
  const [auth, setAuth] = useState<{ user: string; pass: string } | null>(null);
  const [userInput, setUserInput] = useState("");
  const [passInput, setPassInput] = useState("");
  const [initAmount, setInitAmount] = useState("");
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");

  const data = useQuery(api.kas.getKasData, { year: selectedYear, weekNumber: selectedWeek });
  const checkLogin = useMutation(api.kas.checkLogin);
  const toggleDue = useMutation(api.kas.toggleDue);
  const setInitialBalance = useMutation(api.kas.setInitialBalance);
  const setLastPaidSilent = useMutation(api.kas.setLastPaidSilent);
  const addExpense = useMutation(api.kas.addExpense);

  if (!data) return <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>Memuat data kas...</div>;

  const sundayLabel = `Ahad, ${getSundayDateLabel(selectedYear, selectedWeek)}`;

  const handlePrevWeek = () => {
    if (selectedWeek === 1) {
      setSelectedYear((y) => y - 1);
      setSelectedWeek(52);
    } else {
      setSelectedWeek((w) => w - 1);
    }
  };

  const handleNextWeek = () => {
    if (selectedWeek >= 52) {
      setSelectedYear((y) => y + 1);
      setSelectedWeek(1);
    } else {
      setSelectedWeek((w) => w + 1);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await checkLogin({ username: userInput, password: passInput });
      setAuth({ user: userInput, pass: passInput });
    } catch {
      onError("Username atau Password bendahara salah!");
    }
  };

  if (!auth) {
    return (
      <div className="progress-card" style={{ textAlign: "center", padding: "28px 20px" }}>
        <div style={{ width: "48px", height: "48px", background: "#d1fae5", color: "#059669", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
          <Lock size={24} />
        </div>
        <h2 style={{ fontSize: "17px", fontWeight: 800, marginBottom: "4px" }}>Akses Bendahara</h2>
        <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "18px" }}>
          Login untuk mencentang iuran Rp 10.000, atur saldo awal, atau catat uang keluar.
        </p>
        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <input type="text" placeholder="Username" value={userInput} onChange={(e) => setUserInput(e.target.value)} className="note-input" required />
          <input type="password" placeholder="Password" value={passInput} onChange={(e) => setPassInput(e.target.value)} className="note-input" required />
          <button type="submit" className="btn-absen" style={{ padding: "12px", marginTop: "4px" }}>Buka Kunci Kas</button>
        </form>
      </div>
    );
  }

  const paidNames = new Set(data.weekDues.map((d: any) => d.memberName));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Info Saldo & Logout */}
      <div className="banner done" style={{ marginBottom: 0, justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p style={{ fontSize: "12px", opacity: 0.9 }}>Total Saldo Kas Saat Ini</p>
          <h2 style={{ fontSize: "22px", margin: 0 }}>Rp {data.saldo.toLocaleString("id-ID")}</h2>
        </div>
        <button onClick={() => setAuth(null)} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", padding: "7px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
          <Unlock size={14} /> Kunci
        </button>
      </div>

      {/* Centang Iuran 10k Per Ahad */}
      <div className="progress-card" style={{ marginBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", background: "#f8fafc", padding: "8px 10px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <button onClick={handlePrevWeek} style={{ border: "1px solid #cbd5e1", background: "white", borderRadius: "8px", padding: "6px", cursor: "pointer" }}>
            <ChevronLeft size={16} />
          </button>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontWeight: 800, fontSize: "14px", color: "#064e3b" }}>
              {sundayLabel}
            </div>
            <div style={{ fontSize: "11px", color: "#059669", fontWeight: 600 }}>
              Pekan ke-{selectedWeek} · Tahun {selectedYear}
            </div>
          </div>
          <button onClick={handleNextWeek} style={{ border: "1px solid #cbd5e1", background: "white", borderRadius: "8px", padding: "6px", cursor: "pointer" }}>
            <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {data.members.map((m: any) => {
            const isPaid = paidNames.has(m.name);
            return (
              <div key={m._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: "12px", background: isPaid ? "#ecfdf5" : "#f8fafc", border: "1px solid #e2e8f0" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>{m.name}</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>Terakhir: {m.lastPaidInfo || "Belum ada"}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    onClick={() => {
                      const val = prompt(`Setel tanda terakhir bayar untuk ${m.name} (tanpa masuk laporan/saldo):`, sundayLabel);
                      if (val !== null) setLastPaidSilent({ username: auth.user, password: auth.pass, memberId: m._id, infoText: val });
                    }}
                    style={{ fontSize: "10px", background: "white", border: "1px solid #cbd5e1", borderRadius: "6px", padding: "4px 6px", color: "#475569", cursor: "pointer" }}
                  >
                    Tandai Awal
                  </button>
                  <button
                    onClick={() => toggleDue({ username: auth.user, password: auth.pass, memberId: m._id, memberName: m.name, year: selectedYear, weekNumber: selectedWeek })}
                    style={{ background: "none", border: "none", cursor: "pointer", color: isPaid ? "#059669" : "#94a3b8", display: "flex", alignItems: "center" }}
                  >
                    {isPaid ? <CheckSquare size={24} /> : <Square size={24} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Catat Uang Keluar */}
      <div className="progress-card" style={{ marginBottom: 0 }}>
        <div className="section-title"><PlusCircle size={14} color="#dc2626" /> Catat Uang Keluar</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <input type="text" placeholder="Keterangan (misal: Beli perlengkapan)" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} className="note-input" />
          <div style={{ display: "flex", gap: "8px" }}>
            <input type="number" placeholder="Nominal (Rp)" value={expAmount} onChange={(e) => setExpAmount(e.target.value)} className="note-input" />
            <button
              onClick={async () => {
                if (!expTitle || !expAmount) return;
                await addExpense({ username: auth.user, password: auth.pass, title: expTitle, amount: Number(expAmount) });
                setExpTitle("");
                setExpAmount("");
              }}
              className="btn-absen"
              style={{ background: "#dc2626", whiteSpace: "nowrap" }}
            >
              Simpan
            </button>
          </div>
        </div>
      </div>

      {/* Atur Saldo Awal */}
      <div className="progress-card" style={{ marginBottom: 0 }}>
        <div className="section-title"><Settings size={14} /> Atur Saldo Awal Kas (Saat Ini: Rp {data.initialBalance.toLocaleString("id-ID")})</div>
        <div style={{ display: "flex", gap: "8px" }}>
          <input type="number" placeholder="Nominal saldo awal..." value={initAmount} onChange={(e) => setInitAmount(e.target.value)} className="note-input" />
          <button
            onClick={async () => {
              if (!initAmount) return;
              await setInitialBalance({ username: auth.user, password: auth.pass, amount: Number(initAmount) });
              setInitAmount("");
            }}
            className="btn-absen"
          >
            Setel
          </button>
        </div>
      </div>
    </div>
  );
}
