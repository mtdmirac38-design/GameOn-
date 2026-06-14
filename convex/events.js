import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getEvents = query({
  args: {},
  handler: async ({ db }) => {
    return await db.query("events").order("desc").collect();
  },
});

export const createEvent = mutation({
  args: {
    title: v.string(),
    sport: v.string(),
    date: v.string(),
    time: v.string(),
    location: v.string(),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    maxPlayers: v.number(),
    description: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    creatorId: v.string(),
    requiredSkillLevel: v.optional(v.string()),
  },
  handler: async ({ db }, args) => {
    const now = new Date().toISOString();
    const eventData = {
      ...args,
      createdAt: now,
      participants: [args.creatorId], 
    };

    if (eventData.description === null) delete eventData.description;
    if (eventData.imageUrl === null) delete eventData.imageUrl;

    const id = await db.insert("events", eventData);
    return await db.get(id);
  },
});

export const joinEvent = mutation({
  args: {
    eventId: v.id("events"),
    userId: v.string(),
  },
  handler: async ({ db }, { eventId, userId }) => {
    const event = await db.get(eventId);
    if (!event) throw new Error("Event not found.");

    const participants = event.participants || [];
    if (participants.includes(userId)) return event;

    if (event.maxPlayers && participants.length >= event.maxPlayers) {
      throw new Error("Event is full.");
    }

    await db.patch(eventId, { participants: [...participants, userId] });
    return await db.get(eventId);
  },
});

export const getEventDetail = query({
  args: { eventId: v.id("events") },
  handler: async ({ db }, { eventId }) => {
    const event = await db.get(eventId);
    if (!event) return null;

    const participants = event.participants || [];
    const participantDetails = await Promise.all(
      participants.map(async (uid) => {
        try {
          const user = await db.get(uid);
          return {
            id: uid,
            name: user?.name || "Player",
            avatarUrl: user?.avatarUrl || null,
            skillLevels: user?.skillLevels || {},
            badges: user?.badges || [],
          };
        } catch (e) {
          return { id: uid, name: "Player", avatarUrl: null };
        }
      })
    );

    const comments = await db.query("comments")
      .filter(q => q.eq(q.field("eventId"), eventId))
      .collect();

    const enrichedComments = await Promise.all(comments.map(async (c) => {
      const user = await db.get(c.userId);
      return { ...c, userName: user?.name || "Player", avatarUrl: user?.avatarUrl || null };
    }));

    const votes = await db.query("votes")
      .filter(q => q.eq(q.field("eventId"), eventId))
      .collect();

    return {
      ...event,
      participantDetails,
      comments: enrichedComments,
      votes,
    };
  },
});

export const updateEvent = mutation({
  args: {
    eventId: v.id("events"),
    userId: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    date: v.optional(v.string()),
    time: v.optional(v.string()),
    location: v.optional(v.string()),
    maxPlayers: v.optional(v.number()),
    requiredSkillLevel: v.optional(v.string()),
  },
  handler: async ({ db }, { eventId, userId, ...fields }) => {
    const event = await db.get(eventId);
    if (!event) throw new Error("Event not found.");
    if (String(event.creatorId) !== String(userId)) throw new Error("Only the creator can edit this event.");

    const patch = {};
    if (fields.title !== undefined) patch.title = fields.title;
    if (fields.description !== undefined) patch.description = fields.description;
    if (fields.date !== undefined) patch.date = fields.date;
    if (fields.time !== undefined) patch.time = fields.time;
    if (fields.location !== undefined) patch.location = fields.location;
    if (fields.maxPlayers !== undefined) patch.maxPlayers = fields.maxPlayers;
    if (fields.requiredSkillLevel !== undefined) patch.requiredSkillLevel = fields.requiredSkillLevel;

    await db.patch(eventId, patch);
    return await db.get(eventId);
  },
});

export const deleteEvent = mutation({
  args: {
    eventId: v.id("events"),
    userId: v.string(),
  },
  handler: async ({ db }, { eventId, userId }) => {
    const event = await db.get(eventId);
    if (!event) throw new Error("Event not found.");
    if (event.creatorId !== userId) throw new Error("Only the creator can delete this event.");

    await db.delete(eventId);
    return { success: true };
  },
});

export const leaveEvent = mutation({
  args: {
    eventId: v.id("events"),
    userId: v.string(),
  },
  handler: async ({ db }, { eventId, userId }) => {
    const event = await db.get(eventId);
    if (!event) throw new Error("Event not found.");

    const participants = event.participants || [];
    if (!participants.includes(userId)) return event;

    const updatedParticipants = participants.filter((id) => id !== userId);
    await db.patch(eventId, { participants: updatedParticipants });
    return await db.get(eventId);
  },
});

// V2 Comment Mutations
export const addComment = mutation({
  args: {
    eventId: v.id("events"),
    userId: v.string(),
    text: v.string(),
  },
  handler: async ({ db }, { eventId, userId, text }) => {
    const now = new Date().toISOString();
    await db.insert("comments", { eventId, userId, text, createdAt: now });
  },
});

// V2 Voting Mutations
export const castVote = mutation({
  args: {
    eventId: v.id("events"),
    voterId: v.string(),
    votedId: v.string(),
    type: v.string(),
  },
  handler: async ({ db }, { eventId, voterId, votedId, type }) => {
    const existing = await db.query("votes")
      .filter(q => q.and(
        q.eq(q.field("eventId"), eventId),
        q.eq(q.field("voterId"), voterId),
        q.eq(q.field("type"), type)
      ))
      .first();

    if (existing) throw new Error("You already voted for this category in this event.");

    const now = new Date().toISOString();
    await db.insert("votes", { eventId, voterId, votedId, type, createdAt: now });

    // Update voted user's reliabilityScore
    try {
      const votedUser = await db.get(votedId);
      if (votedUser) {
        const currentScore = votedUser.reliabilityScore ?? 100;
        const newScore = Math.min(100, currentScore + 2);
        const currentBadges = votedUser.badges || [];

        // Count total MVP votes this user has received
        const mvpVotes = await db.query("votes")
          .filter(q => q.and(
            q.eq(q.field("votedId"), votedId),
            q.eq(q.field("type"), "MVP")
          ))
          .collect();

        const newBadges = [...currentBadges];
        if (type === "MVP" && mvpVotes.length >= 2 && !newBadges.includes("MVP")) {
          newBadges.push("MVP");
        }

        await db.patch(votedId, {
          reliabilityScore: newScore,
          badges: newBadges,
        });
      }
    } catch (_) {}
  },
});

export const checkAndAwardBadges = mutation({
  args: { userId: v.string() },
  handler: async ({ db }, { userId }) => {
    const user = await db.get(userId);
    if (!user) return;

    const allEvents = await db.query("events").collect();
    const joined = allEvents.filter(e =>
      (e.participants || []).some(p => String(p) === String(userId))
    );
    const created = allEvents.filter(e => String(e.creatorId) === String(userId));

    const badges = new Set(user.badges || []);

    if (joined.length >= 1) badges.add("RELIABLE");
    if (joined.length >= 5) badges.add("IRON_MAN");
    if (created.length >= 1) badges.add("PRO");

    const createdAt = user.createdAt ? new Date(user.createdAt) : new Date();
    const monthsActive = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30);
    if (monthsActive >= 12) badges.add("VETERAN");

    await db.patch(userId, { badges: [...badges] });
  },
});