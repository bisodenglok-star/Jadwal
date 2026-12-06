import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  members: defineTable({
    name: v.string(),
    hasAttendedInCycle: v.boolean(),
    lastAttendedAt: v.optional(v.number()),
    bookedForWeek: v.optional(v.number()),
    lastPaidInfo: v.optional(v.string()), // Menyimpan info terakhir bayar (misal: "Pekan #49 (6 Des)")
  }),
  logs: defineTable({
    memberName: v.string(),
    cycleNumber: v.number(),
    note: v.optional(v.string()),
    timestamp: v.number(),
  }),
  dues: defineTable({
    memberName: v.string(),
    weekNumber: v.number(),
    year: v.number(),
    amount: v.number(), // 10000
    paidAt: v.number(),
  }).index("by_year_week", ["year", "weekNumber"]),
  expenses: defineTable({
    title: v.string(),
    amount: v.number(),
    timestamp: v.number(),
  }),
  settings: defineTable({
    key: v.string(),
    numberValue: v.number(),
  }).index("by_key", ["key"]),
});
