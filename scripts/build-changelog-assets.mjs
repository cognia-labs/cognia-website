#!/usr/bin/env node
/**
 * Generate static changelog chunks, lazy search index, and RSS 2.0 feeds from
 * `content/generated/evidence.json` (P01, P02, W04, W09, W11).
 *
 * Keeps the initial `/changelog` and `/zh/changelog` HTML/RSC payload tiny by
 * emitting only the newest month's first page in `changelog-manifest.json` and
 * placing full per-month entries + search index under `public/data/changelog/`.
 */

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")

export const PAGE_SIZE = 20
export const DEFAULT_SITE_ORIGIN = "https://cognia.cn"

function parseUtcMs(iso) {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

function utcMonthKey(iso) {
  const ms = parseUtcMs(iso)
  return ms === null ? "undated" : new Date(ms).toISOString().slice(0, 7)
}

function formatUtcDate(iso) {
  const ms = parseUtcMs(iso)
  return ms === null ? null : new Date(ms).toISOString().slice(0, 10)
}

function reconcileUnreleased(changesets, releases, curatedReleaseNotes = []) {
  const published = new Set(
    (releases ?? []).filter((r) => !r.prerelease).map((r) => String(r.tagName).replace(/^v/i, ""))
  )
  const shipped = new Set()
  for (const note of curatedReleaseNotes ?? []) {
    const version = String(note.version ?? "").replace(/^v/i, "")
    if (!published.has(version)) continue
    for (const id of note.provenance?.changesetIds ?? []) shipped.add(id)
  }
  if (shipped.size === 0) return [...(changesets ?? [])]
  return (changesets ?? []).filter((entry) => !shipped.has(entry.id))
}

export function groupEntriesUtc(entries) {
  const map = new Map()
  for (const entry of entries) {
    const key = utcMonthKey(entry.date)
    const bucket = map.get(key)
    if (bucket) bucket.push(entry)
    else map.set(key, [entry])
  }
  for (const bucket of map.values()) {
    bucket.sort((a, b) => {
      const am = parseUtcMs(a.date)
      const bm = parseUtcMs(b.date)
      if (am !== null && bm !== null && am !== bm) return bm - am
      if (am !== null && bm === null) return -1
      if (am === null && bm !== null) return 1
      return String(a.id).localeCompare(String(b.id))
    })
  }
  return [...map.entries()]
    .sort(([a], [b]) => {
      if (a === "undated") return 1
      if (b === "undated") return -1
      return b.localeCompare(a)
    })
    .map(([key, bucket]) => ({ key, entries: bucket }))
}

function escapeXml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

function stripMarkdownSnippet(raw, maxLen = 220) {
  const plain = String(raw ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_#>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
  return plain.length <= maxLen ? plain : `${plain.slice(0, maxLen - 1).trimEnd()}…`
}

/** Build static manifest, per-month chunks, search index, and bilingual RSS feeds from evidence. */
export function buildChangelogData(evidence, { origin = DEFAULT_SITE_ORIGIN } = {}) {
  const cleanOrigin = origin.replace(/\/+$/, "")
  const pending = reconcileUnreleased(
    evidence.changesets ?? [],
    evidence.releases ?? [],
    evidence.curatedReleaseNotes ?? []
  )
  const groups = groupEntriesUtc(pending)
  const bumpCounts = { major: 0, minor: 0, patch: 0 }
  const packageSet = new Set()

  for (const entry of pending) {
    if (entry.bump in bumpCounts) bumpCounts[entry.bump] += 1
    for (const pkg of entry.packages ?? []) packageSet.add(pkg)
  }

  const months = groups.map((group, index) => ({
    key: group.key,
    count: group.entries.length,
    chunkUrl: `/data/changelog/months/${group.key}.json`,
    // P01: Embed only the newest month's first page in the initial RSC payload.
    initialEntries: index === 0 ? group.entries.slice(0, PAGE_SIZE) : [],
  }))

  const monthChunks = Object.fromEntries(groups.map((group) => [group.key, group.entries]))

  const searchIndex = groups.flatMap((group) =>
    group.entries.map((entry) => ({
      id: entry.id,
      bump: entry.bump,
      date: formatUtcDate(entry.date),
      monthKey: group.key,
      packages: entry.packages ?? [],
      pr: entry.pr ?? null,
      commit: entry.commit ?? null,
      uncommitted: Boolean(entry.uncommitted),
      snippet: stripMarkdownSnippet(entry.summary, 240),
      searchText:
        `${entry.id} ${(entry.packages ?? []).join(" ")} ${stripMarkdownSnippet(entry.summary, 500)}`.toLowerCase(),
    }))
  )

  const manifest = {
    schemaVersion: 1,
    totalEntries: pending.length,
    bumpCounts,
    packages: [...packageSet].sort(),
    months,
  }

  const rssEn = buildRssFeed({ evidence, groups, locale: "en", origin: cleanOrigin })
  const rssZh = buildRssFeed({ evidence, groups, locale: "zh", origin: cleanOrigin })

  return { manifest, monthChunks, searchIndex, rssEn, rssZh }
}

export function buildRssFeed({ evidence, groups, locale, origin }) {
  const isZh = locale === "zh"
  const pageUrl = `${origin}${isZh ? "/zh/changelog" : "/changelog"}`
  const feedUrl = `${pageUrl}/rss.xml`
  const title = isZh ? "Cognia 变更日志" : "Cognia Changelog"
  const description = isZh
    ? "Cognia 正式版本发布说明与最新开发变更。"
    : "Published Cognia release notes and recent product changes."

  const stableReleases = (evidence.releases ?? []).filter((r) => !r.prerelease)
  const items = []

  if (stableReleases.length > 0) {
    for (const rel of stableReleases.slice(0, 30)) {
      const link = `${pageUrl}/${encodeURIComponent(rel.tagName)}`
      const body = (isZh ? rel.bodyLocalized?.zh : rel.bodyLocalized?.en) || rel.body || rel.name
      const pubDate = rel.publishedAt
        ? new Date(rel.publishedAt).toUTCString()
        : new Date().toUTCString()
      items.push(
        [
          "    <item>",
          `      <title>${escapeXml(rel.name || rel.tagName)}</title>`,
          `      <link>${escapeXml(link)}</link>`,
          `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
          `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
          `      <description>${escapeXml(stripMarkdownSnippet(body, 600))}</description>`,
          "    </item>",
        ].join("\n")
      )
    }
  } else {
    const recent = groups.flatMap((g) => g.entries).slice(0, 30)
    for (const entry of recent) {
      const link = `${pageUrl}#entry-${encodeURIComponent(entry.id)}`
      const pubDate = entry.date ? new Date(entry.date).toUTCString() : new Date().toUTCString()
      items.push(
        [
          "    <item>",
          `      <title>${escapeXml(`[${entry.bump}] ${entry.id}`)}</title>`,
          `      <link>${escapeXml(link)}</link>`,
          `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
          `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
          `      <description>${escapeXml(stripMarkdownSnippet(entry.summary, 400))}</description>`,
          "    </item>",
        ].join("\n")
      )
    }
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(pageUrl)}</link>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(description)}</description>`,
    `    <language>${isZh ? "zh-CN" : "en-US"}</language>`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n")
}

export function writeChangelogAssets(root = WEB_ROOT) {
  const evidencePath = join(root, "content", "generated", "evidence.json")
  if (!existsSync(evidencePath)) {
    throw new Error(`Missing ${evidencePath}; run pnpm evidence:update first`)
  }
  const evidence = JSON.parse(readFileSync(evidencePath, "utf8"))
  const origin =
    process.env.NEXT_PUBLIC_WEB_SITE_URL?.trim() ||
    process.env.CF_PAGES_URL?.trim() ||
    DEFAULT_SITE_ORIGIN
  const { manifest, monthChunks, searchIndex, rssEn, rssZh } = buildChangelogData(evidence, {
    origin,
  })

  const manifestPath = join(root, "content", "generated", "changelog-manifest.json")
  const monthsDir = join(root, "public", "data", "changelog", "months")
  const searchPath = join(root, "public", "data", "changelog", "search-index.json")
  const rssEnPath = join(root, "public", "changelog", "rss.xml")
  const rssZhPath = join(root, "public", "zh", "changelog", "rss.xml")

  mkdirSync(dirname(manifestPath), { recursive: true })
  rmSync(monthsDir, { recursive: true, force: true })
  mkdirSync(monthsDir, { recursive: true })
  mkdirSync(dirname(rssEnPath), { recursive: true })
  mkdirSync(dirname(rssZhPath), { recursive: true })

  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8")
  for (const [key, entries] of Object.entries(monthChunks)) {
    writeFileSync(join(monthsDir, `${key}.json`), JSON.stringify(entries), "utf8")
  }
  writeFileSync(searchPath, JSON.stringify(searchIndex), "utf8")
  writeFileSync(rssEnPath, rssEn, "utf8")
  writeFileSync(rssZhPath, rssZh, "utf8")

  return {
    totalEntries: manifest.totalEntries,
    months: manifest.months.length,
    manifestBytes: Buffer.byteLength(JSON.stringify(manifest)),
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const stats = writeChangelogAssets(WEB_ROOT)
  console.log(
    `[changelog-assets] ${stats.totalEntries} entries across ${stats.months} month chunk(s); manifest ${(stats.manifestBytes / 1024).toFixed(1)} kB`
  )
}
