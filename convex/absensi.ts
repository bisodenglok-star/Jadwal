import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const getDashboard = query({
  handler: async (ctx) => {
    const members = await ctx.db.query("members").collect();
    const recentLogs = await ctx.db.query("logs").order("desc").take(12);
    const latestLog = recentLogs[0] || null;

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const isThisWeekDone = latestLog
      ? Date.now() - latestLog.timestamp < sevenDaysMs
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
