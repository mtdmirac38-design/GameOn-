import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    hashedPassword: v.optional(v.string()), 
    city: v.optional(v.string()),           
    avatarUrl: v.optional(v.string()),      
    createdAt: v.optional(v.string()),      
    lastLoginAt: v.optional(v.string()),
    
    // V2 Fields
    skillLevels: v.optional(v.any()), // e.g., { football: 'Pro', running: 'Beginner' }
    badges: v.optional(v.array(v.string())),
    reliabilityScore: v.optional(v.number()), // 0-100
  }),
  events: defineTable({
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
    participants: v.optional(v.array(v.string())), 
    createdAt: v.optional(v.string()),
    
    // V2 Fields
    requiredSkillLevel: v.optional(v.string()), // Beginner, Intermediate, Pro
  }),
  comments: defineTable({
    eventId: v.id("events"),
    userId: v.string(),
    text: v.string(),
    createdAt: v.string(),
  }),
  votes: defineTable({
    eventId: v.id("events"),
    voterId: v.string(),
    votedId: v.string(), // The user who received the vote
    type: v.string(), // e.g., "MVP", "SPORTSMANSHIP"
    createdAt: v.string(),
  }),
});