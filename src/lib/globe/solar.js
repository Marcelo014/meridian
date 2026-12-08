// Approximate subsolar point (good to about a degree: enough for a
// night-side shade and city lights). Declination from the day of year, longitude from
// UTC time. No equation-of-time correction.

const DAY_MS = 86_400_000

/** [lon, lat] in degrees of the point where the sun is directly overhead. */
export function subsolarPoint(date = new Date()) {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / DAY_MS)
  const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10))
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  let lon = -15 * (utcHours - 12)
  if (lon < -180) lon += 360
  if (lon > 180) lon -= 360
  return [lon, declination]
}

/** The opposite point: centre of the night hemisphere. */
export function antisolarPoint(date = new Date()) {
  const [lon, lat] = subsolarPoint(date)
  return [lon > 0 ? lon - 180 : lon + 180, -lat]
}
