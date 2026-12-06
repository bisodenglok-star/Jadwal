import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  members: defineTable({
    name: v.string(),
    hasAttendedInCycle: v.boolean(),
    lastAttendedAt: v.optional(v.number()),
    bookedForWeek: v.optional(v.number()),
  }),
  logs: defineTable({
    memberName: v.string(),
    cycleNumber: v.number(),
    note: v.optional(v.string()),
    timestamp: v.number(),
  }),
});
