#!/usr/bin/env node
/**
 * Build-time evidence collection (ADR-0092 §6).
 *
 * A static export has no request-time runtime, so everything the site claims
 * about releases, the changelog and the repository is materialised here, through
 * `pnpm evidence:update`, and stamped with the moment it was read.
 *
 * Failure policy (W05):
 *   - Non-OK HTTP or malformed JSON (including a non-array 200 for `/releases`)
 *     throws so the previous committed snapshot for that source is preserved
 *     and recorded in `errors`.
 *   - Each network source (`repo`, `contributors`, `releases`) carries its own
 *     freshness record (`sources.<key>.lastGoodReadAt`) so one failing source
 *     never masks the real freshness of another source that succeeded.
 *   - All three network requests run concurrently (P03).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..")
const OUT_DIR = join(WEB_ROOT, "content", "generated")
const OUT_FILE = join(OUT_DIR, "evidence.json")

export const OWNER = "cognia-labs"
export const REPO = "cognia"
export const API = `https://api.github.com/repos/${OWNER}/${REPO}`
export const MAX_RELEASE_PAGES = 10

/** GitHub rejects unidentified clients; a token lifts the 60/hour anonymous cap. */
function headers() {
  const base = {
    Accept: "application/vnd.github+json",
    "User-Agent": `${REPO}-website-build`,
    "X-GitHub-Api-Version": "2022-11-28",
  }
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  return token ? { ...base, Authorization: `Bearer ${token}` } : base
}

export const FETCH_TIMEOUT_MS = 15_000

/** A `fetch` that gives up after {@link FETCH_TIMEOUT_MS}. */
export function fetchWithTimeout(url, init = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
}

async function getJsonResponse(url, fetchImpl = fetchWithTimeout) {
  const response = await fetchImpl(url, { headers: headers() })
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`)
  const data = await response.json()
  return { data, headers: response.headers }
}

/** Previously committed snapshot, used when a source is unreachable. */
function readPrevious() {
  if (!existsSync(OUT_FILE)) return null
  try {
    return JSON.parse(readFileSync(OUT_FILE, "utf8"))
  } catch {
    return null
  }
}

const BUMP_RANK = { patch: 1, minor: 2, major: 3 }

/**
 * Parse one changeset file (W08).
 *
 * Reads every package line in the YAML frontmatter, computes the highest bump
 * across all listed packages (`major > minor > patch`), records the affected
 * package list, and rejects entries with missing or invalid bumps instead of
 * silently fabricating `patch`.
 */
export function parseChangeset(id, raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw)
  if (!match) return null
  const [, frontmatter, body] = match
  const summary = body.trim()
  if (!summary) return null

  const lines = frontmatter
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) return null

  let highestBump = null
  const packages = []
  for (const line of lines) {
    const entry = /^"?([^":]+)"?\s*:\s*(major|minor|patch)\s*$/.exec(line)
    if (!entry) return null
    const [, pkg, bump] = entry
    packages.push(pkg.trim())
    if (!highestBump || BUMP_RANK[bump] > BUMP_RANK[highestBump]) {
      highestBump = bump
    }
  }
  if (!highestBump) return null

  return { id, bump: highestBump, packages, summary }
}

const ZH_NOTES_RE = /<!--\s*cognia-notes:zh:start\s*-->([\s\S]*?)<!--\s*cognia-notes:zh:end\s*-->/i
const ZH_DETAILS_RE = /<details>\s*<summary>[^<]*中文[^<]*<\/summary>[\s\S]*?<\/details>/gi

/** Extract bilingual release note bodies from structured GitHub release Markdown (W10). */
export function extractLocalizedReleaseBody(rawBody) {
  if (typeof rawBody !== "string" || !rawBody.trim()) return { en: null, zh: null }
  const zhMatch = ZH_NOTES_RE.exec(rawBody)
  const zh = zhMatch?.[1]?.trim() || null
  const en = rawBody.replace(ZH_DETAILS_RE, "").trim() || rawBody.trim()
  return { en, zh }
}

function nextLinkUrl(linkHeader) {
  if (!linkHeader) return null
  const match = /<([^>]+)>;\s*rel="next"/.exec(linkHeader)
  return match ? match[1] : null
}

async function collectRepo(fetchImpl = fetchWithTimeout) {
  const { data: repo } = await getJsonResponse(API, fetchImpl)
  if (!repo || typeof repo !== "object" || Array.isArray(repo)) {
    throw new Error("unexpected non-object repo payload")
  }
  return {
    stars: repo.stargazers_count ?? 0,
    license: repo.license?.spdx_id ?? null,
    description: repo.description || null,
  }
}

async function collectContributors(fetchImpl = fetchWithTimeout) {
  const response = await fetchImpl(`${API}/contributors?per_page=1&anon=false`, {
    headers: headers(),
  })
  if (!response.ok) throw new Error(`${response.status} for contributors`)
  const link = response.headers?.get?.("link")
  const last = link && /[?&]page=(\d+)>;\s*rel="last"/.exec(link)
  if (last) return Number(last[1])
  const body = await response.json()
  if (!Array.isArray(body)) throw new Error("unexpected non-array contributors payload")
  return body.length
}

/**
 * Paginate GitHub Releases (W03) and reject malformed non-array 200 payloads (W05).
 */
export async function collectReleases(fetchImpl = fetchWithTimeout, maxPages = MAX_RELEASE_PAGES) {
  const collected = []
  let nextUrl = `${API}/releases?per_page=100`
  let pages = 0

  while (nextUrl && pages < maxPages) {
    pages += 1
    const { data, headers: resHeaders } = await getJsonResponse(nextUrl, fetchImpl)
    if (!Array.isArray(data)) {
      throw new Error("unexpected non-array releases payload")
    }
    collected.push(...data)
    nextUrl = nextLinkUrl(resHeaders?.get?.("link"))
  }

  return collected
    .filter((release) => !release.draft)
    .map((release) => {
      const bodyLocalized = extractLocalizedReleaseBody(release.body)
      return {
        tagName: release.tag_name,
        name: release.name || release.tag_name,
        prerelease: Boolean(release.prerelease),
        publishedAt: release.published_at,
        htmlUrl: release.html_url,
        body: release.body || null,
        bodyLocalized,
        assets: (release.assets ?? []).map((asset) => ({
          name: asset.name,
          url: asset.browser_download_url,
          size: asset.size,
        })),
      }
    })
}

/** Collect all three GitHub sources concurrently while preserving per-source freshness (W05, P03). */
export async function collectNetworkSources({
  previous,
  readAt,
  offline = false,
  collectors = {
    repo: () => collectRepo(),
    contributors: () => collectContributors(),
    releases: () => collectReleases(),
  },
}) {
  const prevSources = previous?.sources ?? {}
  const prevFallbackDate = (key) =>
    prevSources[key]?.lastGoodReadAt ?? previous?.lastGoodReadAt ?? null

  const state = {
    repo: previous?.repo ?? { stars: null, license: null, description: null },
    contributors: previous?.contributors ?? null,
    releases: previous?.releases ?? [],
  }
  const sources = {
    repo: { ok: false, lastGoodReadAt: prevFallbackDate("repo"), error: null },
    contributors: { ok: false, lastGoodReadAt: prevFallbackDate("contributors"), error: null },
    releases: { ok: false, lastGoodReadAt: prevFallbackDate("releases"), error: null },
  }
  const errors = []

  if (offline) {
    const msg = "offline: kept the previous snapshot for every network source"
    errors.push(msg)
    for (const key of Object.keys(sources)) sources[key].error = msg
    return { ...state, sources, errors }
  }

  const keys = ["repo", "contributors", "releases"]
  const settled = await Promise.allSettled(keys.map((key) => collectors[key]()))
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i]
    const outcome = settled[i]
    if (outcome.status === "fulfilled") {
      state[key] = outcome.value
      sources[key] = { ok: true, lastGoodReadAt: readAt, error: null }
    } else {
      const reason =
        outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason)
      errors.push(`${key}: ${reason}`)
      sources[key] = { ok: false, lastGoodReadAt: prevFallbackDate(key), error: reason }
    }
  }

  return { ...state, sources, errors }
}

async function main() {
  const previous = readPrevious()
  const readAt = new Date().toISOString()

  // Builds use committed facts; only an explicit refresh reads the product checkout.
  const snapshot = JSON.parse(readFileSync(join(OUT_DIR, "product-source.json"), "utf8"))
  const { changesets, inventory, curatedReleaseNotes = [], changesetDiagnostics } = snapshot
  if (snapshot.schemaVersion !== 1 || !snapshot.provenance?.commit) {
    throw new Error(
      "Invalid product snapshot; run pnpm product:export --source-root /path/to/cognia-next"
    )
  }

  const offline = process.env.WEB_EVIDENCE_OFFLINE === "1"
  const { repo, contributors, releases, sources, errors } = await collectNetworkSources({
    previous,
    readAt,
    offline,
  })

  const evidence = {
    readAt,
    lastGoodReadAt: errors.length === 0 ? readAt : (previous?.lastGoodReadAt ?? null),
    errors,
    sources,
    repo,
    contributors,
    releases,
    curatedReleaseNotes,
    changesets,
    ...(changesetDiagnostics ? { changesetDiagnostics } : {}),
    inventory,
    productSource: snapshot.provenance,
  }

  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(OUT_FILE, `${JSON.stringify(evidence, null, 2)}\n`, "utf8")

  const summary = [
    `${changesets.length} changeset entries`,
    `${releases.length} release(s)`,
    repo.stars === null ? "stars unavailable" : `${repo.stars} stars`,
  ].join(" · ")
  console.log(`[evidence] ${summary}`)
  for (const error of errors) console.warn(`[evidence] kept previous value — ${error}`)
}

// Only run when invoked directly, so the helpers above can be imported by tests.
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  await main()
}
