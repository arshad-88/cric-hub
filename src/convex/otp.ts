import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

/** Rate limit OTP sends: 60s cooldown, max 5 per email per hour. */
export const checkAndRecord = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const now = Date.now();
    const key = email.trim().toLowerCase();
    const rows = await ctx.db
      .query("otpAttempts")
      .withIndex("by_email", (q) => q.eq("email", key))
      .collect();
    const recent = rows.filter((r) => now - r.sentAt < 60 * 60 * 1000);
    const last = recent.reduce((m, r) => Math.max(m, r.sentAt), 0);
    if (last && now - last < 60 * 1000) {
      throw new Error("Please wait a minute before requesting another code.");
    }
    if (recent.length >= 5) {
      throw new Error("Too many codes requested. Try again in an hour.");
    }
    // Prune old rows opportunistically.
    for (const r of rows) if (now - r.sentAt >= 60 * 60 * 1000) await ctx.db.delete(r._id);
    await ctx.db.insert("otpAttempts", { email: key, sentAt: now });
    return { ok: true };
  },
});
