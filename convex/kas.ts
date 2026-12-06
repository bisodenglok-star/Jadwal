import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

const ADMIN_USER = "admin";
const ADMIN_PASS = "123456";

function verifyAdmin(username: string, password: string) {
  if (username.trim().toLowerCase() !== ADMIN_USER || password !== ADMIN_PASS) {
    throw new Error("Username atau Password bendahara salah!");
  }
}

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

export const checkLogin = mutation({
  args: { username: v.string(), password: v.string() },
  handler: async (_, args) => {
    verifyAdmin(args.username, args.password);
    return true;
  },
});

export const getKasData = query({
  args: { year: v.number(), weekNumber: v.number() },
  handler: async (ctx, args) => {
    const members = await ctx.db.query("members").collect();
    const weekDues = await ctx.db
      .query("dues")
      .withIndex("by_year_week", (q) => q.eq("year", args.year).eq("weekNumber", args.weekNumber))
      .collect();

    const initialSetting = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "initial_balance"))
      .unique();
    const initialBalance = initialSetting?.numberValue || 0;

    const allDues = await ctx.db.query("dues").order("desc").collect();
    const allExpenses = await ctx.db.query("expenses").order("desc").collect();

    const totalMasuk = allDues.reduce((sum, d) => sum + d.amount, 0);
    const totalKeluar = allExpenses.reduce((sum, e) => sum + e.amount, 0);
    const saldo = initialBalance + totalMasuk - totalKeluar;

    return {
      members,
      weekDues,
      initialBalance,
      totalMasuk,
      totalKeluar,
      saldo,
      recentDues: allDues.slice(0, 24),
      recentExpenses: allExpenses.slice(0, 24),
    };
  },
});

export const setInitialBalance = mutation({
  args: { username: v.string(), password: v.string(), amount: v.number() },
  handler: async (ctx, args) => {
    verifyAdmin(args.username, args.password);
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "initial_balance"))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { numberValue: args.amount });
    } else {
      await ctx.db.insert("settings", { key: "initial_balance", numberValue: args.amount });
    }
  },
});

export const setLastPaidSilent = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    memberId: v.id("members"),
    infoText: v.string(),
  },
  handler: async (ctx, args) => {
    verifyAdmin(args.username, args.password);
    await ctx.db.patch(args.memberId, {
      lastPaidInfo: args.infoText.trim() || undefined,
    });
  },
});

export const toggleDue = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    memberId: v.id("members"),
    memberName: v.string(),
    year: v.number(),
    weekNumber: v.number(),
    excludeFromCash: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    verifyAdmin(args.username, args.password);

    const existing = await ctx.db
      .query("dues")
      .withIndex("by_year_week", (q) => q.eq("year", args.year).eq("weekNumber", args.weekNumber))
      .collect();

    const found = existing.find((d) => d.memberName === args.memberName);
    if (found) {
      await ctx.db.delete(found._id);
    } else {
      const dueAmount = args.excludeFromCash ? 0 : 10000;

      await ctx.db.insert("dues", {
        memberName: args.memberName,
        weekNumber: args.weekNumber,
        year: args.year,
        amount: dueAmount,
        paidAt: Date.now(),
      });

      const sundayLabel = getSundayDateLabel(args.year, args.weekNumber);
      await ctx.db.patch(args.memberId, {
        lastPaidInfo: sundayLabel,
      });
    }
  },
});

export const addExpense = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    title: v.string(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    verifyAdmin(args.username, args.password);
    if (!args.title.trim()) throw new Error("Keterangan pengeluaran wajib diisi.");
    if (args.amount <= 0) throw new Error("Nominal harus lebih dari 0.");

    await ctx.db.insert("expenses", {
      title: args.title.trim(),
      amount: args.amount,
      timestamp: Date.now(),
    });
  },
});

export const deleteExpense = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    expenseId: v.id("expenses"),
  },
  handler: async (ctx, args) => {
    verifyAdmin(args.username, args.password);
    await ctx.db.delete(args.expenseId);
  },
});
