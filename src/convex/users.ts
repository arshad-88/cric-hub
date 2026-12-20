import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import {
  careerForPlayerDocs,
  formForPlayerDocs,
  playerDocsByPhone,
  tournamentIdsForPlayerDocs,
  type CareerLine,
} from "./career";
import { getCurrentUserAny, normalizePhone } from "./helpers";

/**
 * Get the current signed in user. Returns null if the user is not signed in.
 * Usage: const signedInUser = await ctx.runQuery(api.authHelpers.currentUser);
 * THIS FUNCTION IS READ-ONLY. DO NOT MODIFY.
 */
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);

    if (user === null) {
      return null;
    }

    return user;
  },
});

/**
 * Use this function internally to get the current user data. Remember to handle the null user case.
 * @param ctx
 * @returns
 */
export const getCurrentUser = async (ctx: QueryCtx) => {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    return null;
  }
  return await ctx.db.get(userId);
};

/** Let a user set the name shown to organizers (and optionally their phone). */
export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, { name, phone }) => {
    const user = await getCurrentUserAny(ctx);
    if (!user) throw new ConvexError("Sign in to continue.");
    const normalized = phone !== undefined ? normalizePhone(phone) : undefined;
    if (normalized) {
      if (!/^\+\d{10,15}$/.test(normalized)) throw new ConvexError("Enter a valid phone number.");
      const clash = await ctx.db.query("users").withIndex("by_phone", (q) => q.eq("phone", normalized)).collect();
      if (clash.some((u) => u._id !== user._id)) {
        throw new ConvexError("That phone number is already linked to another account.");
      }
    }
    await ctx.db.patch(user._id, {
      name: name !== undefined ? (name.trim() || undefined) : user.name,
      phone: normalized !== undefined ? (normalized || undefined) : user.phone,
    });
    return user._id;
  },
});

export interface PhoneIdentity {
  name: string;
  phone: string;
  career: CareerLine;
  form: CareerLine;
  tournaments: string[];
}

/**
 * Roster autofill: given a phone number, return the registered account's
 * name (signed-in callers only) PLUS their career stats aggregated across
 * every tournament that phone has played in. Returns null when the number
 * is unknown — organizers can still enter a player manually.
 */
export const lookupByPhone = query({
  args: { phone: v.string() },
  handler: async (ctx, { phone }): Promise<PhoneIdentity | null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const normalized = normalizePhone(phone);
    if (!normalized) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", normalized))
      .first();
    if (!user) return null;
    const docs = await playerDocsByPhone(ctx, normalized);
    const [career, form, tournamentIds] = await Promise.all([
      careerForPlayerDocs(ctx, docs),
      formForPlayerDocs(ctx, docs),
      tournamentIdsForPlayerDocs(ctx, docs),
    ]);
    return {
      name: user.name ?? docs[0]?.name ?? "Player",
      phone: user.phone ?? normalized,
      career,
      form,
      tournaments: tournamentIds,
    };
  },
});

/**
 * Delete my account (Play Store requirement): removes personal data,
 * follows and push subscriptions, and removes me from organizer lists.
 * Tournament/match history stays (it belongs to the tournament), but my
 * name/phone/email are wiped. Creator-owned tournaments keep a deleted
 * creator id so co-organizers can still administer them.
 */
export const deleteAccount = mutation({
  args: { confirm: v.literal("DELETE") },
  handler: async (ctx) => {
    const user = await getCurrentUserAny(ctx);
    if (!user) throw new ConvexError("Sign in to continue.");
    const follows = await ctx.db.query("matchFollows").withIndex("by_user", (q) => q.eq("userId", user._id)).collect().catch(() => []);
    for (const f of follows) await ctx.db.delete(f._id);
    const subs = await ctx.db.query("pushSubscriptions").withIndex("by_user", (q) => q.eq("userId", user._id)).collect();
    for (const s of subs) await ctx.db.delete(s._id);
    const tournaments = await ctx.db.query("tournaments").collect();
    for (const t of tournaments) {
      if (t.organizers.includes(user._id) && t.organizers[0] !== user._id) {
        await ctx.db.patch(t._id, {
          organizers: t.organizers.filter((id) => id !== user._id),
          organizerRoles: (t.organizerRoles ?? []).filter((r) => r.userId !== user._id),
        });
      }
    }
    // Auth accounts/sessions for this user.
    const accounts = await ctx.db.query("authAccounts").collect();
    for (const a of accounts) if ((a as { userId?: string }).userId === user._id) await ctx.db.delete(a._id);
    const sessions = await ctx.db.query("authSessions").collect();
    for (const s of sessions) if ((s as { userId?: string }).userId === user._id) await ctx.db.delete(s._id);
    await ctx.db.delete(user._id);
    return { deleted: true };
  },
});
