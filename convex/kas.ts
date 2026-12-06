import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

const ADMIN_USER = "admin";
const ADMIN_PASS = "123456";

function verifyAdmin(username: string, password: string) {
  if (username.trim().toLowerCase() !== ADMIN_USER || password !== ADMIN_PASS) {
    throw new Error("Username atau Password bendahara salah!");
  }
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

// Setel tanda terakhir bayar TANPA masuk laporan & TANPA menambah saldo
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

// Centang bayar iuran resmi Rp 10.000 (masuk saldo, laporan, & otomatis update info terakhir bayar)
export const toggleDue = mutation({
  args: {
    username: v.string(),
    password: v.string(),
    memberId: v.id("members"),
    memberName: v.string(),
    year: v.number(),
    weekNumber: v.number(),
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
      const now = Date.now();
      await ctx.db.insert("dues", {
        memberName: args.memberName,
        weekNumber: args.weekNumber,
        year: args.year,
        amount: 10000,
        paidAt: now,
      });

      const dateStr = new Date(now).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      });
      await ctx.db.patch(args.memberId, {
        lastPaidInfo: `Pekan #${args.weekNumber} (${dateStr})`,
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
