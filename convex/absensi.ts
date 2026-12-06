import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

// Mengambil stempel waktu awal pekan (Senin 00:00 WIB) dari sebuah timestamp
function getMondayStartWIB(timestamp: number) {
  const wibOffset = 7 * 60 * 60 * 1000;
  const d = new Date(timestamp + wibOffset);
  const day = d.getUTCDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  const diffToMonday = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diffToMonday);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime() - wibOffset;
}

export const getDashboard = query({
  handler: async (ctx) => {
    const members = await ctx.db.query("members").collect();
    const recentLogs = await ctx.db.query("logs").order("desc").take(12);
    const latestLog = recentLogs[0] || null;

    // Cek apakah absen terakhir dilakukan pada pekan kalender yang sama (Senin - Minggu WIB)
    const currentMonday = getMondayStartWIB(Date.now());
    const isThisWeekDone = latestLog
      ? getMondayStartWIB(latestLog.timestamp) === currentMonday
      : false;

    return { members, latestLog, isThisWeekDone, recentLogs };
  },
});

export const initMembers = mutation({
  handler: async (ctx) => {
    const existing = await ctx.db.query("members").collect();
    if (existing.length > 0) return;

    const names = ["Mas Mir", "Mas Is", "Mbak El", "Saya", "Dek Za", "Dek Na"];
    for (const name of names) {
      await ctx.db.insert("members", {
        name,
        hasAttendedInCycle: false,
      });
    }
  },
});

export const submitAbsen = mutation({
  args: {
    memberId: v.id("members"),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member) throw new Error("Anggota tidak ditemukan");
    if (member.hasAttendedInCycle) {
      throw new Error(`${member.name} sudah absen di putaran ini!`);
    }

    const now = Date.now();
    const allLogs = await ctx.db.query("logs").collect();
    const currentCycle = Math.floor(allLogs.length / 6) + 1;

    await ctx.db.insert("logs", {
      memberName: member.name,
      cycleNumber: currentCycle,
      note: args.note,
      timestamp: now,
    });

    await ctx.db.patch(member._id, {
      hasAttendedInCycle: true,
      lastAttendedAt: now,
    });

    const allMembers = await ctx.db.query("members").collect();
    const isCycleComplete = allMembers.every((m) =>
      m._id === member._id ? true : m.hasAttendedInCycle
    );

    if (isCycleComplete) {
      for (const m of allMembers) {
        await ctx.db.patch(m._id, { hasAttendedInCycle: false });
      }
    }
  },
});

export const cancelAbsen = mutation({
  args: {
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    const member = await ctx.db.get(args.memberId);
    if (!member || !member.hasAttendedInCycle) return;

    await ctx.db.patch(member._id, {
      hasAttendedInCycle: false,
      lastAttendedAt: undefined,
    });

    const logs = await ctx.db.query("logs").order("desc").collect();
    const lastMemberLog = logs.find((l) => l.memberName === member.name);
    if (lastMemberLog) {
      await ctx.db.delete(lastMemberLog._id);
    }
  },
});
