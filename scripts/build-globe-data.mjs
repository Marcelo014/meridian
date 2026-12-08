// Builds public/data/globe-places.json for the home globe's night lights.
//
// Source: Natural Earth "populated places (simple)", 1:10m, public domain.
// https://www.naturalearthdata.com/ via github.com/nvkelso/natural-earth-vector
//
// Output: a compact array of [lon, lat, pop] (2-decimal coordinates),
// the ~3,000 most populous places by pop_max, largest first.
//
// Usage: npm run build:globe-data

import { writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const SOURCE =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson'
const LIMIT = 3000
const OUT = path.join(process.cwd(), 'public', 'data', 'globe-places.json')

const round2 = n => Math.round(n * 100) / 100

const res = await fetch(SOURCE)
if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`)
const geojson = await res.json()

const places = geojson.features
  .map(f => {
    const [lon, lat] = f.geometry?.coordinates ?? []
    const pop = Number(f.properties?.pop_max)
    return [lon, lat, pop]
  })
  .filter(([lon, lat, pop]) => Number.isFinite(lon) && Number.isFinite(lat) && pop > 0)
  .sort((a, b) => b[2] - a[2])
  .slice(0, LIMIT)
  .map(([lon, lat, pop]) => [round2(lon), round2(lat), Math.round(pop)])

await mkdir(path.dirname(OUT), { recursive: true })
await writeFile(OUT, JSON.stringify(places))
console.log(`Wrote ${places.length} of ${geojson.features.length} places to ${path.relative(process.cwd(), OUT)}`)
