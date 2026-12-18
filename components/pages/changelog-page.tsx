import Link from "next/link"
import changelogManifestData from "@web/content/generated/changelog-manifest.json"
import { Section } from "@web/components/section"
import { RouteSignal } from "@web/components/site-boot"
import { SiteShell, evidence } from "@web/components/site-shell"
import { format, getCopy } from "@web/content"
import { publishedDisplayReleases } from "@web/lib/changelog-releases"
import type { Bump, ChangesetEntry } from "@web/lib/evidence"
import {
  CHANGELOG_PAGE_SIZE,
  bumpCounts,
  formatDate,
  formatMonth,
  groupChangelog,
  monthAnchor,
  reconcileUnreleasedChangesets,
  sourceFreshness,
} from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { localePath } from "@web/lib/locale"
import { parseBlocks } from "@web/lib/markdown-inline"
import { docsUrl } from "@web/lib/site"
import { ChangelogMarkdown } from "./changelog-markdown"
import { ChangelogMonth, type LazyMonthMeta } from "./changelog-month"
import { ChangelogSearch } from "./changelog-search"
import { PageHeader } from "./page-header"

const BUMP_ORDER: Bump[] = ["major", "minor", "patch"]

const BUMP_FILL: Record<Bump, string> = {
  major: "bg-destructive",
  minor: "bg-action",
  patch: "bg-hairline-strong",
}

interface ChangelogManifest {
  schemaVersion: number
  totalEntries: number
  bumpCounts: Record<Bump, number>
  packages: string[]
  months: LazyMonthMeta[]
}

const staticManifest = changelogManifestData as ChangelogManifest

/**
 * `/changelog` and `/zh/changelog`.
 *
 * Keeps initial HTML and RSC payloads small (P01) by reading the compact
 * `changelog-manifest.json` (which carries only the newest month's first page)
 * while loading older month chunks and the search index on demand from
 * `/data/changelog/`.
 */
export function ChangelogPage({ locale }: { locale: Locale }) {
  const copy = getCopy(locale)
  const released = publishedDisplayReleases(evidence, locale)
  const releasesStatus = sourceFreshness(evidence, "releases")

  // Use the prebuilt compact manifest when evidence matches it (production/default),
  // falling back to reconciling `evidence.changesets` dynamically when tests mock evidence.
  const reconciledFallback = reconcileUnreleasedChangesets(
    evidence.changesets,
    evidence.releases,
    evidence.curatedReleaseNotes
  )
  const useManifest = staticManifest.totalEntries === reconciledFallback.length
  const total = useManifest ? staticManifest.totalEntries : reconciledFallback.length
  const counts = useManifest ? staticManifest.bumpCounts : bumpCounts(reconciledFallback)
  const packages = useManifest ? staticManifest.packages : []
  const months: LazyMonthMeta[] = useManifest
    ? staticManifest.months
    : groupChangelog(reconciledFallback).map((group, index) => ({
        key: group.key,
        count: group.entries.length,
        chunkUrl: `/data/changelog/months/${group.key}.json`,
        initialEntries:
          index === 0 ? group.entries.slice(0, CHANGELOG_PAGE_SIZE) : ([] as ChangesetEntry[]),
      }))

  const rssHref = locale === "zh" ? "/zh/changelog/rss.xml" : "/changelog/rss.xml"

  return (
    <SiteShell locale={locale} route="/changelog">
      <PageHeader
        artwork="changelog"
        copy={copy.changelog.header}
        common={copy.common}
        locale={locale}
        docsOrigin={docsUrl()}
      />

      {released.length > 0 ? (
        <Section tone="surface" density="tight">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
              {copy.changelog.releasedTitle}
            </h2>
            {releasesStatus.date ? (
              <p className="font-mono text-xs text-muted">
                {releasesStatus.stale
                  ? format(copy.changelog.releasesStaleNotice, {
                      date: formatDate(releasesStatus.date),
                    })
                  : format(copy.changelog.releasesFreshLabel, {
                      date: formatDate(releasesStatus.date),
                    })}
              </p>
            ) : null}
          </div>
          <ol className="mt-6 divide-y divide-hairline">
            {released.map((release) => (
              <li
                key={release.tagName}
                className="py-6 first:pt-0 last:pb-0 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="text-balance text-3xl font-medium tracking-tight text-ink [overflow-wrap:anywhere] md:text-4xl">
                      <Link
                        href={localePath(
                          locale,
                          `/changelog/${encodeURIComponent(release.tagName)}`
                        )}
                        className="hover:underline"
                      >
                        {release.name}
                        <RouteSignal />
                      </Link>
                    </h3>
                    <p className="font-mono text-xs text-muted">
                      {formatDate(release.publishedAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                    <Link
                      href={localePath(locale, `/changelog/${encodeURIComponent(release.tagName)}`)}
                      className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
                    >
                      {copy.changelog.viewReleasePage}
                      <RouteSignal />
                    </Link>
                    <a
                      href={release.htmlUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-muted underline decoration-hairline-strong underline-offset-4 hover:text-ink"
                    >
                      {copy.changelog.viewOnGithub}
                    </a>
                  </div>
                </div>
                {release.body ? (
                  <div
                    lang={release.englishFallbackOnZh ? "en" : undefined}
                    className="mt-6 min-w-0 max-w-3xl lg:mt-0"
                  >
                    <ChangelogMarkdown
                      blocks={parseBlocks(release.body)}
                      className="text-sm md:text-base"
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      <Section tone="paper" density="tight">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,16rem)] lg:gap-16">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
                {copy.changelog.unreleasedTitle}
              </h2>
              <div className="flex items-center gap-4 font-mono text-xs text-muted">
                <span>{format(copy.changelog.entryCount, { count: total })}</span>
                <a
                  href={rssHref}
                  className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
                >
                  {copy.changelog.rssLabel}
                </a>
              </div>
            </div>
            <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted">
              {released.length > 0
                ? copy.changelog.unreleasedNotePostRelease
                : copy.changelog.unreleasedNote}
            </p>

            {locale === "zh" ? (
              <p className="mt-3 max-w-2xl font-mono text-xs text-muted">
                {copy.changelog.englishOnlyNotice}
              </p>
            ) : null}

            {releasesStatus.stale && releasesStatus.date && released.length === 0 ? (
              <p className="mt-3 max-w-2xl font-mono text-xs text-muted">
                {format(copy.changelog.releasesStaleNotice, {
                  date: formatDate(releasesStatus.date),
                })}
              </p>
            ) : null}

            {months.length > 0 ? (
              <ChangelogSearch packages={packages} copy={copy.changelog} />
            ) : null}

            {months.length === 0 ? (
              <p className="mt-12 text-muted">{copy.changelog.emptyState}</p>
            ) : (
              <div className="mt-10 flex flex-col gap-12">
                {months.map((month, index) => (
                  <ChangelogMonth
                    key={month.key}
                    month={month}
                    copy={copy.changelog}
                    locale={locale}
                    defaultOpen={index === 0}
                  />
                ))}
              </div>
            )}
          </div>

          {months.length > 0 ? (
            <aside className="mt-12 border-t border-hairline pt-6 lg:sticky lg:top-24 lg:mt-0 lg:self-start lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <p className="font-mono text-xs uppercase tracking-widest text-muted">
                {copy.changelog.distributionLabel}
              </p>
              <div
                role="img"
                aria-label={BUMP_ORDER.map(
                  (bump) => `${copy.changelog.bumpLabels[bump]} ${counts[bump]}`
                ).join(", ")}
                className="mt-4 flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-hairline"
              >
                {BUMP_ORDER.map((bump) =>
                  counts[bump] > 0 ? (
                    <span
                      key={bump}
                      className={`h-full ${BUMP_FILL[bump]}`}
                      style={{ width: `${(counts[bump] / Math.max(total, 1)) * 100}%` }}
                    />
                  ) : null
                )}
              </div>
              <dl className="mt-4 flex flex-col gap-px bg-hairline">
                {BUMP_ORDER.map((bump) => (
                  <div key={bump} className="flex items-center gap-3 bg-paper py-2">
                    <span aria-hidden className={`size-1.5 rounded-full ${BUMP_FILL[bump]}`} />
                    <dt className="font-mono text-xs uppercase tracking-widest text-muted">
                      {copy.changelog.bumpLabels[bump]}
                    </dt>
                    <dd className="ml-auto font-mono text-xs tabular-nums text-ink">
                      {counts[bump]}
                    </dd>
                  </div>
                ))}
              </dl>

              <nav aria-label={copy.changelog.monthIndexLabel} className="mt-10">
                <p className="font-mono text-xs uppercase tracking-widest text-muted">
                  {copy.changelog.monthIndexLabel}
                </p>
                <ul className="mt-4 flex flex-col gap-px bg-hairline">
                  {months.map((month) => (
                    <li key={month.key} className="bg-paper">
                      <a
                        href={`#${monthAnchor(month.key)}`}
                        className="trace flex items-baseline justify-between gap-3 py-2.5 text-sm text-ink transition-colors hover:text-muted"
                      >
                        {formatMonth(month.key, locale)}
                        <span className="font-mono text-xs tabular-nums text-muted">
                          {month.count}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
          ) : null}
        </div>
      </Section>
    </SiteShell>
  )
}
