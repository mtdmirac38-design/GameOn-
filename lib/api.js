import { ConvexHttpClient } from 'convex/browser'
import { api } from '../convex/_generated/api'

const DEFAULT_CONVEX_URL = 'http://localhost:3000'
const CONVEX_URL = process.env.EXPO_PUBLIC_CONVEX_URL || DEFAULT_CONVEX_URL
const client = new ConvexHttpClient(CONVEX_URL)

function safeResult(result) {
  return result == null ? null : result
}

/**
 * Note: These mutation wrappers are still used by some components
 * that have not fully transitioned to useMutation hook or for 
 * background/non-component logic.
 */

export async function createEvent(payload) {
  return safeResult(await client.mutation(api.events.createEvent, payload))
}

export async function joinEvent(eventId, userId) {
  return safeResult(await client.mutation(api.events.joinEvent, { eventId, userId }))
}

export async function leaveEvent(eventId, userId) {
  return safeResult(await client.mutation(api.events.leaveEvent, { eventId, userId }))
}

export async function deleteEvent(eventId, userId) {
  return safeResult(await client.mutation(api.events.deleteEvent, { eventId, userId }))
}

export async function upsertUser(user) {
  return safeResult(await client.mutation(api.users.upsertUser, user))
}

export async function register(payload) {
  return safeResult(await client.mutation(api.users.register, payload))
}

export async function login(payload) {
  return safeResult(await client.mutation(api.users.login, payload))
}

export function refreshAuthToken() {
  throw new Error('Token refresh is not used in Convex auth mode.')
}

export function logoutAuth() {
  return Promise.resolve()
}
