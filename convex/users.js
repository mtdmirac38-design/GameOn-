import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import bcrypt from "bcryptjs";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

export const upsertUser = mutation({
  args: { 
    email: v.string(), 
    name: v.optional(v.string()), 
    city: v.optional(v.string()), 
    avatarUrl: v.optional(v.string()),
    skillLevels: v.optional(v.any()), // Map of sport -> level
    badges: v.optional(v.array(v.string())),
    reliabilityScore: v.optional(v.number()),
  },
  handler: async ({ db }, user) => {
    const email = normalizeEmail(user.email);
    const existing = await db.query("users").filter((q) => q.eq(q.field("email"), email)).first();

    const now = new Date().toISOString();
    const normalized = {
      name: String(user.name || "Player"),
      email,
      city: user.city || "",
      avatarUrl: user.avatarUrl || undefined, 
      createdAt: existing?.createdAt || now,
      lastLoginAt: now,
      skillLevels: user.skillLevels || existing?.skillLevels || {},
      badges: user.badges || existing?.badges || [],
      reliabilityScore: user.reliabilityScore ?? existing?.reliabilityScore ?? 100,
    };

    if (existing) {
      await db.patch(existing._id, normalized);
      return { ...normalized, id: existing._id, userId: existing._id };
    }

    const newId = await db.insert("users", normalized);
    return { ...normalized, id: newId, userId: newId };
  },
});

export const updateSkillLevel = mutation({
  args: {
    userId: v.id("users"),
    sport: v.string(),
    level: v.string(), // Beginner, Intermediate, Pro
  },
  handler: async ({ db }, { userId, sport, level }) => {
    const user = await db.get(userId);
    if (!user) throw new Error("User not found.");
    
    const currentLevels = user.skillLevels || {};
    await db.patch(userId, {
      skillLevels: {
        ...currentLevels,
        [sport.toLowerCase()]: level
      }
    });
  },
});

export const register = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.string(),
    password: v.string(),
    city: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async ({ db }, { name, email, password, city, avatarUrl }) => {
    const normalizedEmail = normalizeEmail(email);
    const existing = await db.query("users").filter((q) => q.eq(q.field("email"), normalizedEmail)).first();
    if (existing) throw new Error("Email already registered.");

    const hashedPassword = bcrypt.hashSync(password, 10);
    const now = new Date().toISOString();
    const finalName = name || normalizedEmail.split("@")[0];

    const id = await db.insert("users", {
      name: finalName,
      email: normalizedEmail,
      hashedPassword,
      city: city || "",
      avatarUrl: avatarUrl || undefined, 
      createdAt: now,
      lastLoginAt: now,
    });

    return { userId: id, name: finalName, email: normalizedEmail };
  },
});


export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async ({ db }, { email, password }) => {
    const normalizedEmail = normalizeEmail(email);
    const user = await db.query("users").filter((q) => q.eq(q.field("email"), normalizedEmail)).first();

    if (!user || !user.hashedPassword) throw new Error("Invalid credentials.");

    const match = bcrypt.compareSync(password, user.hashedPassword);
    if (!match) throw new Error("Invalid credentials.");

    const now = new Date().toISOString();
    await db.patch(user._id, { lastLoginAt: now });
    
    return { 
      userId: user._id, 
      name: user.name || "Player",
      email: user.email,
      city: user.city || "",
      avatarUrl: user.avatarUrl || null
    };
  },
});

export const getUserProfile = query({
  args: { userId: v.union(v.string(), v.null()) }, 
  handler: async ({ db }, { userId }) => {
    if (!userId) return null;
    try {
      
      const user = await db.get(userId);
      return user;
    } catch (e) {
      return null;
    }
  },
});

export const getUserEvents = query({
  args: { userId: v.union(v.string(), v.null()) },
  handler: async ({ db }, { userId }) => {
    if (!userId) return { created: [], joined: [] };

    const targetId = String(userId);
    const allEvents = await db.query("events").collect();
    
    const created = allEvents.filter(e => String(e.creatorId) === targetId);
    const joined = allEvents.filter(e => {
      const isCreator = String(e.creatorId) === targetId;
      const participants = Array.isArray(e.participants) ? e.participants : [];
      return !isCreator && participants.some(p => String(p) === targetId);
    });

    return { created, joined };
  },
});