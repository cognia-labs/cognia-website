#!/usr/bin/env node
/**
 * Static-export payload budget gate for `/changelog` and `/zh/changelog` (P01, P06).
 *
 * Ensures the initial HTML and RSC Flight payloads never regress back to
 * embedding the entire multi-megabyte changelog history in the initial response.
 */

import { existsSync, readFileSync, statSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")

/** Hard ceilings well below the pre-fix 1.84 MB HTML / 1.55 MB RSC / 593 kB gzip payloads. */
export const CHANGELOG_BUDGETS = Object.freeze({
  maxHtmlBytes: 250 * 1024,
  maxHtmlGzipBytes: 80 * 1024,
  maxRscBytes: 150 * 1024,
})

export function checkChangelogExportBudgets(
  outDir = join(WEB_ROOT, "out"),
  budgets = CHANGELOG_BUDGETS
) {
  const failures = []
  const measurements = []

  const htmlFiles = ["changelog.html", "zh/changelog.html"]
  for (const rel of htmlFiles) {
    const abs = join(outDir, rel)
    if (!existsSync(abs)) {
      failures.push(`Missing static export artifact: ${rel}`)
      continue
    }
    const buf = readFileSync(abs)
    const rawBytes = buf.byteLength
    const gzipBytes = gzipSync(buf).byteLength
    measurements.push({ file: rel, rawBytes, gzipBytes })
    if (rawBytes > budgets.maxHtmlBytes) {
      failures.push(`${rel} raw size ${rawBytes} B exceeds budget ${budgets.maxHtmlBytes} B`)
    }
    if (gzipBytes > budgets.maxHtmlGzipBytes) {
      failures.push(`${rel} gzip size ${gzipBytes} B exceeds budget ${budgets.maxHtmlGzipBytes} B`)
    }
  }

  for (const rel of ["changelog.txt", "zh/changelog.txt"]) {
    const abs = join(outDir, rel)
    if (!existsSync(abs)) continue
    const rawBytes = statSync(abs).size
    measurements.push({ file: rel, rawBytes })
    if (rawBytes > budgets.maxRscBytes) {
      failures.push(`${rel} RSC payload ${rawBytes} B exceeds budget ${budgets.maxRscBytes} B`)
    }
  }

  for (const rel of ["changelog/rss.xml", "zh/changelog/rss.xml"]) {
    const abs = join(outDir, rel)
    if (!existsSync(abs)) {
      failures.push(`Missing RSS feed in static export: ${rel}`)
    }
  }

  return { ok: failures.length === 0, failures, measurements }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const result = checkChangelogExportBudgets()
  for (const m of result.measurements) {
    const gzip = m.gzipBytes ? ` (gzip ${(m.gzipBytes / 1024).toFixed(1)} kB)` : ""
    console.log(`[changelog-budget] ${m.file}: ${(m.rawBytes / 1024).toFixed(1)} kB${gzip}`)
  }
  if (!result.ok) {
    for (const failure of result.failures) console.error(`[changelog-budget] FAIL: ${failure}`)
    process.exit(1)
  }
  console.log("[changelog-budget] all static changelog payload budgets passed")
}
