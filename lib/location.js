const KNOWN_LOCATIONS = {
  'Legia Fields': { latitude: 52.2202, longitude: 21.04 },
  'Vistula Courts': { latitude: 52.2322, longitude: 21.0175 },
  'Indoor Arena 4': { latitude: 52.2135, longitude: 20.9871 },
  'West Ham Powerleague': { latitude: 51.5362, longitude: 0.0346 },
  'Central Park, North Trail': { latitude: 40.7851, longitude: -73.9683 },
}

export function findKnownLocation(name = '') {
  const key = String(name).trim()
  if (!key) return null
  return KNOWN_LOCATIONS[key] || null
}

export function parseLatLngText(value = '') {
  const text = String(value).trim()
  const match = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
  if (!match) return null
  const latitude = Number(match[1])
  const longitude = Number(match[2])
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null
  return { latitude, longitude }
}

export function toEventCoordinates(event) {
  if (Number.isFinite(event?.latitude) && Number.isFinite(event?.longitude)) {
    return { latitude: event.latitude, longitude: event.longitude }
  }

  const parsed = parseLatLngText(event?.location || '')
  if (parsed) return parsed

  return findKnownLocation(event?.location || '')
}

export function distanceKm(a, b) {
  if (!a || !b) return null

  const toRad = (d) => (d * Math.PI) / 180
  const r = 6371
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2)

  return 2 * r * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function withDistance(event, origin) {
  const coords = toEventCoordinates(event)
  const km = coords && origin ? distanceKm(origin, coords) : null
  return {
    ...event,
    latitude: coords?.latitude ?? event?.latitude,
    longitude: coords?.longitude ?? event?.longitude,
    distanceKm: km,
  }
}
