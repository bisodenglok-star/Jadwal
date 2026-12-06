import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

function getMondayStartWIB(timestamp: number) {
  const wibOffset = 7 * 60 * 60 * 1000;
  const d = new Date(timestamp + wibOffset);
  const day = d.getUTCDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diffToMonday);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime() - wibOffset;
}

export const getDashboard = query({
  handler: async (ctx) => {
    const members = await ctx.db.query("members").collect();
    // Ambil maksimal 18 riwayat terbaru (3 putaran penuh)
    const recentLogs = await ctx.db.query("logs").order("desc").take(18);
    const latestLog = recentLogs[0] || null;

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
    const recentLogs = await ctx.db.query("logs").order("desc").take(18);
    const allMembers = await ctx.db.query("members").collect();
    const completedBefore = allMembers.filter((m) => m.hasAttendedInCycle).length;

    // Hitung nomor putaran berdasarkan log terakhir agar tetap naik meski log lama dihapus
    const lastCycle = recentLogs[0]?.cycleNumber || 1;
    const currentCycle = completedBefore === 0 && recentLogs.length > 0 ? lastCycle + 1 : lastCycle;

    await ctx.db.insert("logs", {
      memberName: member.name,
      cycleNumber: currentCycle,
      note: args.note,
      timestamp: now,
    });

    await ctx.db.patch(member._id, {
      hasAttendedInCycle: true,
      lastAttendedAt: now,
      bookedForWeek: undefined,
    });

    // AUTO-CLEANUP: Hapus riwayat lama jika total lebih dari 18 catatan (3 putaran)
    const allLogsAsc = await ctx.db.query("logs").order("asc").collect();
    if (allLogsAsc.length > 18) {
      const toDelete = allLogsAsc.slice(0, allLogsAsc.length - 18);
      for (const oldLog of toDelete) {
        await ctx.db.delete(oldLog._id);
      }
    }

    // Cek apakah semua (6 orang) sudah lengkap di putaran ini
    const isCycleComplete = allMembers.every((m) =>
      m._id === member._id ? true : m.hasAttendedInCycle
    );

    if (isCycleComplete) {
      for (const m of allMembers) {
        await ctx.db.patch(m._id, { hasAttendedInCycle: false, bookedForWeek: undefined });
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

export const bookWeek = mutation({
  args: {
    memberId: v.id("members"),
    targetWeek: v.number(),
  },
  handler: async (ctx, args) => {
    const allMembers = await ctx.db.query("members").collect();
    const alreadyBooked = allMembers.find((m) => m.bookedForWeek === args.targetWeek);
    if (alreadyBooked) {
      throw new Error(`Pekan ke-${args.targetWeek} sudah diambil oleh ${alreadyBooked.name}!`);
    }

    await ctx.db.patch(args.memberId, {
      bookedForWeek: args.targetWeek,
    });
  },
});

export const cancelBook = mutation({
  args: {
    memberId: v.id("members"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.memberId, {
      bookedForWeek: undefined,
    });
  },
});
