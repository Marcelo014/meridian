import fs from 'node:fs'
import path from 'node:path'

// Optional brand assets. Drop a file into public/ and it is picked up on
// the next build (or dev request); if it is missing the UI falls back.
// Server-only: import from server components / metadata, never from
// 'use client' files.

const PUBLIC_DIR = path.join(process.cwd(), 'public')

function exists(publicPath) {
  try {
    return fs.statSync(path.join(PUBLIC_DIR, publicPath)).isFile()
  } catch {
    return false
  }
}

export const OG_IMAGE_PATH = '/images/brand/og-image.png'

/** '/images/brand/og-image.png' if present, else null. */
export function getOgImage() {
  return exists(OG_IMAGE_PATH) ? OG_IMAGE_PATH : null
}
