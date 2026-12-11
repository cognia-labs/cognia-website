/**
 * Canonical release-note selector shared by `/changelog`, `/changelog/[version]`,
 * and `sitemap.ts` (W06, W10, W11).
 */

import type { CuratedReleaseRecord, Evidence, Release, ReleaseAsset } from "./evidence"
import type { Locale } from "./locale"
import { RELEASES_URL } from "./site"

export interface DisplayRelease {
  tagName: string
  version: string
  name: string
  publishedAt: string | null
  htmlUrl: string
  body: string | null
  /** True when the rendered body is English-only on the Chinese page (W10). */
  englishFallbackOnZh: boolean
  assets: ReleaseAsset[]
  /** True when this record came from a live GitHub Release vs offline curated baseline. */
  fromGithubRelease: boolean
}

function renderCuratedBody(record: CuratedReleaseRecord, locale: Locale): string {
  const isZh = locale === "zh"
  const lines: string[] = [isZh ? record.summary.zh : record.summary.en, ""]
  for (const item of record.highlights) {
    const title = isZh ? item.title.zh : item.title.en
    const desc = isZh ? item.description.zh : item.description.en
    lines.push(`- **${title}** — ${desc}`)
  }
  return lines.join("\n").trim()
}

/**
 * Resolve all published GitHub releases (non-prerelease) with localized bodies,
 * preferring structured `bodyLocalized.zh` or matching curated Chinese records on `/zh/changelog`.
 */
export function publishedDisplayReleases(evidence: Evidence, locale: Locale): DisplayRelease[] {
  const curatedByVersion = new Map<string, CuratedReleaseRecord>()
  for (const record of evidence.curatedReleaseNotes ?? []) {
    curatedByVersion.set(record.version.replace(/^v/i, ""), record)
  }

  return evidence.releases
    .filter((release) => !release.prerelease)
    .sort((a, b) => {
      const at = a.publishedAt ? Date.parse(a.publishedAt) : 0
      const bt = b.publishedAt ? Date.parse(b.publishedAt) : 0
      return bt - at
    })
    .map((release: Release) => {
      const version = release.tagName.replace(/^v/i, "")
      const curated = curatedByVersion.get(version)
      let body: string | null = null
      let englishFallbackOnZh = false

      if (locale === "zh") {
        if (release.bodyLocalized?.zh) {
          body = release.bodyLocalized.zh
        } else if (curated) {
          body = renderCuratedBody(curated, "zh")
        } else if (release.bodyLocalized?.en || release.body) {
          body = release.bodyLocalized?.en || release.body
          englishFallbackOnZh = true
        }
      } else {
        body =
          release.bodyLocalized?.en ||
          release.body ||
          (curated ? renderCuratedBody(curated, "en") : null)
      }

      return {
        tagName: release.tagName,
        version,
        name:
          locale === "zh" && curated?.title?.zh
            ? curated.title.zh
            : release.name || release.tagName,
        publishedAt: release.publishedAt ?? curated?.releasedAt ?? null,
        htmlUrl: release.htmlUrl || `${RELEASES_URL}/tag/${encodeURIComponent(release.tagName)}`,
        body,
        englishFallbackOnZh,
        assets: release.assets,
        fromGithubRelease: true,
      }
    })
}

/**
 * All release versions that should get static detail pages (`/changelog/[version]`),
 * combining live GitHub stable releases and curated published baselines.
 */
export function staticReleaseDetailList(evidence: Evidence, locale: Locale): DisplayRelease[] {
  const live = publishedDisplayReleases(evidence, locale)
  const seen = new Set(live.map((r) => r.tagName))
  const extras: DisplayRelease[] = []

  for (const record of evidence.curatedReleaseNotes ?? []) {
    if (record.status !== "published") continue
    const tagName = record.provenance?.tag ?? `v${record.version}`
    if (seen.has(tagName)) continue
    seen.add(tagName)
    extras.push({
      tagName,
      version: record.version,
      name: locale === "zh" ? record.title.zh : record.title.en,
      publishedAt: record.releasedAt,
      htmlUrl: `${RELEASES_URL}/tag/${encodeURIComponent(tagName)}`,
      body: renderCuratedBody(record, locale),
      englishFallbackOnZh: false,
      assets: [],
      fromGithubRelease: false,
    })
  }

  return [...live, ...extras]
}

export function findReleaseByParam(
  evidence: Evidence,
  locale: Locale,
  param: string
): DisplayRelease | null {
  const decoded = decodeURIComponent(param).trim()
  const normalized = decoded.replace(/^v/i, "")
  return (
    staticReleaseDetailList(evidence, locale).find(
      (r) => r.tagName === decoded || r.version === normalized
    ) ?? null
  )
}
