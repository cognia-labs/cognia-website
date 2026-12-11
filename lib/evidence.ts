/**
 * Typed selectors over the build-time evidence snapshot (ADR-0092 §6).
 *
 * `scripts/build-evidence.mjs` does the I/O and writes
 * `content/generated/evidence.json`. Everything that involves a judgement
 * — is there a release, which asset belongs to which platform, how do entries
 * group in UTC, how unreleased items reconcile with published releases, is a
 * source stale — lives here so it can be unit-tested.
 */

export type Platform = "macos" | "windows" | "linux" | "android"

export type Bump = "major" | "minor" | "patch"

export interface ReleaseAsset {
  name: string
  url: string
  size: number
}

export interface LocalizedReleaseBody {
  en: string | null
  zh: string | null
}

export interface Release {
  tagName: string
  name: string
  prerelease: boolean
  publishedAt: string | null
  htmlUrl: string
  body: string | null
  bodyLocalized?: LocalizedReleaseBody
  assets: ReleaseAsset[]
}

export interface CuratedReleaseHighlight {
  id: string
  category: string
  title: { en: string; zh: string }
  description: { en: string; zh: string }
  platforms?: string[]
}

export interface CuratedReleaseRecord {
  version: string
  channel: string
  releasedAt: string
  status: string
  platforms: string[]
  criticality?: string
  title: { en: string; zh: string }
  summary: { en: string; zh: string }
  highlights: CuratedReleaseHighlight[]
  provenance?: {
    tag?: string
    previousTag?: string
    changesetIds?: string[]
  }
}

export interface ChangesetEntry {
  id: string
  bump: Bump
  summary: string
  date: string | null
  packages?: string[]
  commit?: string | null
  pr?: number | null
  uncommitted?: boolean
}

export interface SourceFreshness {
  ok: boolean
  lastGoodReadAt: string | null
  error: string | null
}

export const INVENTORY_KEYS = [
  "plugins",
  "connectors",
  "workflowNodeKinds",
  "crates",
  "packages",
  "adrs",
  "testFiles",
] as const

export type InventoryKey = (typeof INVENTORY_KEYS)[number]

export type Inventory = Record<InventoryKey, number>

export interface Evidence {
  readAt: string
  lastGoodReadAt: string | null
  errors: string[]
  sources?: {
    repo?: SourceFreshness
    contributors?: SourceFreshness
    releases?: SourceFreshness
  }
  repo: { stars: number | null; license: string | null; description: string | null }
  contributors: number | null
  releases: Release[]
  curatedReleaseNotes?: CuratedReleaseRecord[]
  changesets: ChangesetEntry[]
  inventory: Inventory
}

export function inventoryFigure(inventory: Inventory, key: InventoryKey): number | null {
  const value = inventory[key]
  return Number.isInteger(value) && value > 0 ? value : null
}

/**
 * Non-installer release attachments: signatures, checksums, update manifests,
 * macOS updater-only tarballs (`.app.tar.gz`), Android crash mappings, and
 * CLI/host companion archives (W13).
 */
const NON_INSTALLER_PATTERNS: RegExp[] = [
  /(\.sig$|^latest\.json$|\.sha256$|\.asc$|^checksums\.txt$|\.metadata\.json$|android-mapping\.txt$)/i,
  /\.app\.tar\.gz$/i,
  /^cognia-agent-/i,
  /^cognia-host-/i,
  /^cognia-(?:aarch64|x86_64)-(?:apple-darwin|unknown-linux-gnu|pc-windows-msvc)\.tar\.gz$/i,
]

export function isInstallerAsset(name: string): boolean {
  return !NON_INSTALLER_PATTERNS.some((pattern) => pattern.test(name))
}

/**
 * Strict installer extension matching per platform (W13).
 * Only genuine end-user application installers match; updater tarballs and
 * CLI/host archives are excluded by `isInstallerAsset` and never leak here.
 */
const PLATFORM_PATTERNS: Array<[Platform, RegExp]> = [
  ["macos", /\.dmg$/i],
  ["windows", /\.(?:msi|exe)$/i],
  ["linux", /\.(?:appimage|deb|rpm)$/i],
  ["android", /\.apk$/i],
]

/** Which platform an app installer targets, or null when not an app installer. */
export function assetPlatform(name: string): Platform | null {
  if (!isInstallerAsset(name)) return null
  for (const [platform, pattern] of PLATFORM_PATTERNS) {
    if (pattern.test(name)) return platform
  }
  return null
}

function stableReleasesNewestFirst(evidence: Evidence): Release[] {
  return evidence.releases
    .filter((release) => !release.prerelease)
    .sort((a, b) => {
      const at = a.publishedAt ? Date.parse(a.publishedAt) : 0
      const bt = b.publishedAt ? Date.parse(b.publishedAt) : 0
      return bt - at
    })
}

/** The newest non-prerelease release, or null when none has been published. */
export function latestRelease(evidence: Evidence): Release | null {
  return stableReleasesNewestFirst(evidence)[0] ?? null
}

export interface ReleaseState {
  hasRelease: boolean
  version: string | null
  publishedAt: string | null
  htmlUrl: string
  /** Installer assets grouped by platform (falling back per platform to an earlier stable if needed). */
  byPlatform: Record<Platform, ReleaseAsset[]>
  /** Which release tag supplied each platform's installers (differs from `version` on partial-platform releases). */
  platformVersions: Record<Platform, string | null>
}

const EMPTY_BY_PLATFORM: () => Record<Platform, ReleaseAsset[]> = () => ({
  macos: [],
  windows: [],
  linux: [],
  android: [],
})

const EMPTY_PLATFORM_VERSIONS: () => Record<Platform, string | null> = () => ({
  macos: null,
  windows: null,
  linux: null,
  android: null,
})

function collectInstallersForRelease(release: Release): Record<Platform, ReleaseAsset[]> {
  const byPlatform = EMPTY_BY_PLATFORM()
  for (const asset of release.assets) {
    const platform = assetPlatform(asset.name)
    if (platform) byPlatform[platform].push(asset)
  }
  return byPlatform
}

/**
 * The download surface's entire input (W13).
 *
 * Uses the latest stable release as primary, and when that release omits a
 * platform (e.g. a macOS-only hotfix or missing Linux build), falls back per
 * platform to the newest earlier stable release that ships a real installer
 * for that OS, recording `platformVersions[platform]` honestly.
 */
export function releaseState(evidence: Evidence, releasesUrl: string): ReleaseState {
  const stables = stableReleasesNewestFirst(evidence)
  if (stables.length === 0) {
    return {
      hasRelease: false,
      version: null,
      publishedAt: null,
      htmlUrl: releasesUrl,
      byPlatform: EMPTY_BY_PLATFORM(),
      platformVersions: EMPTY_PLATFORM_VERSIONS(),
    }
  }

  const byPlatform = EMPTY_BY_PLATFORM()
  const platformVersions = EMPTY_PLATFORM_VERSIONS()
  let primaryRelease: Release | null = null

  for (const rel of stables) {
    const grouped = collectInstallersForRelease(rel)
    const relHasAny = Object.values(grouped).some((list) => list.length > 0)
    if (relHasAny && !primaryRelease) primaryRelease = rel
    for (const platform of Object.keys(byPlatform) as Platform[]) {
      if (byPlatform[platform].length === 0 && grouped[platform].length > 0) {
        byPlatform[platform] = grouped[platform]
        platformVersions[platform] = rel.tagName
      }
    }
  }

  const hasInstaller = Object.values(byPlatform).some((assets) => assets.length > 0)
  const chosen = primaryRelease ?? stables[0]

  return {
    hasRelease: hasInstaller,
    version: chosen.tagName,
    publishedAt: chosen.publishedAt,
    htmlUrl: chosen.htmlUrl || releasesUrl,
    byPlatform,
    platformVersions,
  }
}

export interface ChangelogGroup {
  /** `YYYY-MM` in UTC, or `undated` for entries git could not date. */
  key: string
  entries: ChangesetEntry[]
}

export function bumpCounts(entries: ChangesetEntry[]): Record<Bump, number> {
  const counts: Record<Bump, number> = { major: 0, minor: 0, patch: 0 }
  for (const entry of entries) {
    if (entry.bump in counts) counts[entry.bump] += 1
  }
  return counts
}

/** Parse an ISO timestamp into UTC epoch ms, or null when missing/invalid. */
export function parseUtcMs(iso: string | null | undefined): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

/** UTC month key `YYYY-MM` matching `formatDate` exactly (W09). */
export function utcMonthKey(iso: string | null | undefined): string {
  const ms = parseUtcMs(iso)
  if (ms === null) return "undated"
  return new Date(ms).toISOString().slice(0, 7)
}

/**
 * Reconcile unreleased changesets against already-published releases (W04).
 *
 * Excludes any changeset explicitly recorded as shipped in a published release's
 * provenance so a release transition never displays duplicate entries in both
 * the Released and Unreleased sections.
 */
export function reconcileUnreleasedChangesets(
  changesets: readonly ChangesetEntry[],
  releases: readonly Release[],
  curatedReleaseNotes: readonly CuratedReleaseRecord[] = []
): ChangesetEntry[] {
  const publishedTags = new Set(
    releases.filter((r) => !r.prerelease).map((r) => r.tagName.replace(/^v/i, ""))
  )
  const shippedIds = new Set<string>()
  for (const record of curatedReleaseNotes) {
    const version = record.version.replace(/^v/i, "")
    if (!publishedTags.has(version)) continue
    for (const id of record.provenance?.changesetIds ?? []) {
      shippedIds.add(id)
    }
  }
  if (shippedIds.size === 0) return [...changesets]
  return changesets.filter((entry) => !shippedIds.has(entry.id))
}

/**
 * Group unreleased entries by their UTC month (`YYYY-MM`), newest first (W09).
 * Both bucketing and intra-month sorting use parsed UTC timestamps so the month
 * heading and every displayed `YYYY-MM-DD` date always match identically.
 */
export function groupChangelog(entries: ChangesetEntry[]): ChangelogGroup[] {
  const groups = new Map<string, ChangesetEntry[]>()
  for (const entry of entries) {
    const key = utcMonthKey(entry.date)
    const bucket = groups.get(key)
    if (bucket) bucket.push(entry)
    else groups.set(key, [entry])
  }

  for (const bucket of groups.values()) {
    bucket.sort((a, b) => {
      const am = parseUtcMs(a.date)
      const bm = parseUtcMs(b.date)
      if (am !== null && bm !== null && am !== bm) return bm - am
      if (am !== null && bm === null) return -1
      if (am === null && bm !== null) return 1
      return a.id.localeCompare(b.id)
    })
  }

  return [...groups.entries()]
    .sort(([a], [b]) => {
      if (a === "undated") return 1
      if (b === "undated") return -1
      return b.localeCompare(a)
    })
    .map(([key, bucketEntries]) => ({ key, entries: bucketEntries }))
}

export function monthAnchor(key: string): string {
  return `month-${key}`
}

export const CHANGELOG_PAGE_SIZE = 20

export interface Freshness {
  date: string | null
  stale: boolean
}

export function freshness(evidence: Evidence): Freshness {
  const stale = evidence.errors.length > 0
  return { date: stale ? evidence.lastGoodReadAt : evidence.readAt, stale }
}

/** Per-source freshness selector so releases freshness is independent of unrelated errors (W05). */
export function sourceFreshness(
  evidence: Evidence,
  source: "repo" | "contributors" | "releases"
): Freshness {
  const info = evidence.sources?.[source]
  if (!info) return freshness(evidence)
  return {
    date: info.lastGoodReadAt,
    stale: !info.ok,
  }
}

/** `2026-07-26` in UTC — matches `utcMonthKey` and `groupChangelog` identically (W09). */
export function formatDate(iso: string | null): string {
  const ms = parseUtcMs(iso)
  if (ms === null) return "—"
  return new Date(ms).toISOString().slice(0, 10)
}

/** `2026-07` → a locale-appropriate month label. */
export function formatMonth(key: string, locale: "en" | "zh"): string {
  if (key === "undated") return locale === "zh" ? "无日期" : "Undated"
  const [year, month] = key.split("-")
  if (!year || !month) return key
  if (locale === "zh") return `${year} 年 ${Number(month)} 月`
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1))
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
}
