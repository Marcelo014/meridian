import { geoOrthographic, geoPath, geoGraticule10, geoCircle } from 'd3-geo'

// Canvas renderer for the engraved orthographic globe on the home page.
// No React here: HomeGlobe owns the lifecycle and calls resize / set* / draw.
//
// Performance rules (see CLAUDE.md):
// - one projection, one path, one graticule, reused every frame;
// - places are pre-converted to unit vectors (Float32Array) and projected
//   with plain arithmetic into preallocated buffers: nothing is allocated
//   per point per frame;
// - city lights are crisp arcs on the DPR-scaled canvas, batched into
//   RADIUS_LEVELS × ALPHA_LEVELS buckets: one path and one fill per bucket.

const DEG = Math.PI / 180
const TAU = Math.PI * 2
const SPHERE = { type: 'Sphere' }
const GRATICULE = geoGraticule10()

// Dot buckets. Radius comes from population (static per place); opacity
// from population × twilight × limb fade (per frame).
const RADIUS_LEVELS = 4
const ALPHA_LEVELS = 3
const BUCKETS = RADIUS_LEVELS * ALPHA_LEVELS
const MIN_RADIUS = 0.6 // CSS px
const MAX_RADIUS = 2.4
const bucketRadius = i => MIN_RADIUS + ((MAX_RADIUS - MIN_RADIUS) * (i + 0.5)) / RADIUS_LEVELS
const bucketAlpha = i => 0.4 + (0.55 * (i + 1)) / ALPHA_LEVELS // 0.58, 0.77, 0.95

function hexToRgb(hex) {
  const h = hex.replace('#', '').trim()
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6)
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const rgba = (hex, a) => {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r},${g},${b},${a})`
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function unitVector(lon, lat, out, i) {
  const l = lon * DEG
  const p = lat * DEG
  const c = Math.cos(p)
  out[i] = c * Math.cos(l)
  out[i + 1] = c * Math.sin(l)
  out[i + 2] = Math.sin(p)
}

export function createGlobeRenderer(canvas) {
  const ctx = canvas.getContext('2d')
  const projection = geoOrthographic().clipAngle(90)
  const path = geoPath(projection, ctx)
  const night = geoCircle().radius(90)

  let size = 0
  let dpr = 1
  let land = null
  let colors = null

  // Places: xyz unit vectors, population weight (0–1) and radius bucket.
  let placeCount = 0
  let placeXYZ = new Float32Array(0)
  let placeWeight = new Float32Array(0)
  let placeRadiusBucket = new Uint8Array(0)
  // Per-frame scratch, sized once per setPlaces.
  let screenX = new Float32Array(0)
  let screenY = new Float32Array(0)
  let bucketMembers = new Uint16Array(0) // BUCKETS lists of placeCount slots
  const bucketCounts = new Uint16Array(BUCKETS)

  let nightPolygon = null
  const antisolar = new Float32Array(3)
  let exchanges = [] // { xyz: Float32Array(3), open: boolean, phase: number }

  return {
    resize(cssSize, devicePixelRatio) {
      size = cssSize
      dpr = Math.min(2, devicePixelRatio || 1)
      canvas.width = Math.round(size * dpr)
      canvas.height = Math.round(size * dpr)
      // Adaptive resampling tolerance in px: finer only where it shows.
      projection.scale(size * 0.46).translate([size / 2, size / 2]).precision(size >= 400 ? 0.9 : 1.8)
    },

    setLand(feature) {
      land = feature
    },

    /** places: array of [lon, lat, pop], largest first; limit for phones. */
    setPlaces(places, limit) {
      const list = places.slice(0, limit)
      placeCount = list.length
      placeXYZ = new Float32Array(placeCount * 3)
      placeWeight = new Float32Array(placeCount)
      placeRadiusBucket = new Uint8Array(placeCount)
      screenX = new Float32Array(placeCount)
      screenY = new Float32Array(placeCount)
      bucketMembers = new Uint16Array(BUCKETS * placeCount)
      for (let i = 0; i < placeCount; i++) {
        const [lon, lat, pop] = list[i]
        unitVector(lon, lat, placeXYZ, i * 3)
        const w = Math.min(1, Math.max(0, (Math.log10(pop) - 4.5) / 3))
        placeWeight[i] = w
        placeRadiusBucket[i] = Math.min(RADIUS_LEVELS - 1, Math.floor(w * RADIUS_LEVELS))
      }
    },

    /** colors: resolved theme tokens. */
    setColors(next) {
      colors = next
    },

    /** Antisolar point [lon, lat]: centre of the night hemisphere. */
    setNight([lon, lat]) {
      nightPolygon = night.center([lon, lat])()
      unitVector(lon, lat, antisolar, 0)
    },

    /** list: [{ lon, lat, open }] */
    setExchanges(list) {
      exchanges = list.map((ex, i) => {
        const xyz = new Float32Array(3)
        unitVector(ex.lon, ex.lat, xyz, 0)
        return { xyz, open: ex.open, phase: i * 0.37 }
      })
    },

    /** centerLon/tilt in degrees; time (ms) drives pulses; pulses=false shows steady rings. */
    draw({ centerLon, tilt, time, pulses }) {
      if (!colors || !size) return
      const c = size / 2
      const r = projection.scale()

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, size, size)
      ctx.globalAlpha = 1
      projection.rotate([-centerLon, -tilt])

      // Sphere
      ctx.beginPath()
      path(SPHERE)
      ctx.fillStyle = colors.sphere
      ctx.fill()

      // Graticule (10°)
      ctx.beginPath()
      path(GRATICULE)
      ctx.lineWidth = 0.5
      ctx.strokeStyle = rgba(colors.line, colors.ink ? 0.22 : 0.16)
      ctx.stroke()

      // Land: soft fill and a soft outline
      if (land) {
        ctx.beginPath()
        path(land)
        ctx.fillStyle = rgba(colors.land, colors.ink ? 0.55 : 0.6)
        ctx.fill()
        ctx.lineWidth = 0.6
        ctx.strokeStyle = rgba(colors.line, colors.ink ? 0.45 : 0.32)
        ctx.stroke()
      }

      // Night hemisphere, slightly darker
      if (nightPolygon) {
        ctx.beginPath()
        path(nightPolygon)
        ctx.fillStyle = colors.night
        ctx.fill()
      }

      // View basis (centre, east, north) for manual projection
      const l0 = centerLon * DEG
      const p0 = tilt * DEG
      const cl = Math.cos(l0), sl = Math.sin(l0), cp = Math.cos(p0), sp = Math.sin(p0)
      const cx = cp * cl, cy = cp * sl, cz = sp
      const ex = -sl, ey = cl
      const nx = -sp * cl, ny = -sp * sl, nz = cp
      const ax = antisolar[0], ay = antisolar[1], az = antisolar[2]

      // City lights: night side only, far side skipped, crisp bucketed dots
      if (placeCount) {
        bucketCounts.fill(0)
        for (let i = 0; i < placeCount; i++) {
          const j = i * 3
          const x = placeXYZ[j], y = placeXYZ[j + 1], z = placeXYZ[j + 2]
          const facing = x * cx + y * cy + z * cz
          if (facing <= 0.02) continue
          const nightness = x * ax + y * ay + z * az
          if (nightness <= 0) continue // day side: not drawn at all
          const alpha = (0.35 + 0.65 * placeWeight[i]) * smoothstep(0, 0.08, nightness) * smoothstep(0.02, 0.2, facing)
          if (alpha < 0.12) continue
          const a = Math.min(ALPHA_LEVELS - 1, Math.floor(alpha * ALPHA_LEVELS))
          const b = placeRadiusBucket[i] * ALPHA_LEVELS + a
          screenX[i] = c + r * (x * ex + y * ey)
          screenY[i] = c - r * (x * nx + y * ny + z * nz)
          bucketMembers[b * placeCount + bucketCounts[b]++] = i
        }
        ctx.fillStyle = colors.dot
        for (let b = 0; b < BUCKETS; b++) {
          const n = bucketCounts[b]
          if (!n) continue
          const rad = bucketRadius(Math.floor(b / ALPHA_LEVELS))
          ctx.globalAlpha = bucketAlpha(b % ALPHA_LEVELS)
          ctx.beginPath()
          const base = b * placeCount
          for (let k = 0; k < n; k++) {
            const i = bucketMembers[base + k]
            ctx.moveTo(screenX[i] + rad, screenY[i])
            ctx.arc(screenX[i], screenY[i], rad, 0, TAU)
          }
          ctx.fill()
        }
        ctx.globalAlpha = 1
      }

      // Exchanges: marker, plus a gentle pulse while open
      for (const exch of exchanges) {
        const [x, y, z] = exch.xyz
        if (x * cx + y * cy + z * cz <= 0.05) continue
        const px = c + r * (x * ex + y * ey)
        const py = c - r * (x * nx + y * ny + z * nz)
        ctx.beginPath()
        ctx.arc(px, py, 2.2, 0, TAU)
        ctx.fillStyle = exch.open ? colors.marker : rgba(colors.line, 0.6)
        ctx.fill()
        if (!exch.open) continue
        ctx.beginPath()
        if (pulses) {
          const t = (time / 2500 + exch.phase) % 1
          const eased = 1 - (1 - t) ** 2
          ctx.arc(px, py, 3 + 13 * eased, 0, TAU)
          ctx.strokeStyle = rgba(colors.marker, 0.55 * (1 - t) ** 1.5)
        } else {
          ctx.arc(px, py, 5.5, 0, TAU)
          ctx.strokeStyle = rgba(colors.marker, 0.5)
        }
        ctx.lineWidth = 1
        ctx.stroke()
      }

      // Sphere outline
      ctx.beginPath()
      path(SPHERE)
      ctx.lineWidth = 0.8
      ctx.strokeStyle = rgba(colors.emerald, 0.35)
      ctx.stroke()

      // The meridian: fixed vertical line; the globe turns beneath it
      ctx.beginPath()
      ctx.moveTo(c, c - r * 1.06)
      ctx.lineTo(c, c + r * 1.06)
      ctx.lineWidth = 1.2
      ctx.strokeStyle = rgba(colors.emerald, 0.85)
      ctx.stroke()
    },
  }
}
