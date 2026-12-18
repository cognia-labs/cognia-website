import Link from "next/link"
import { Section } from "@web/components/section"
import { RouteSignal } from "@web/components/site-boot"
import { WorkspaceArt } from "@web/components/workspace-art"
import { Icon } from "@web/components/icon"
import { SiteShell } from "@web/components/site-shell"
import { getCopy } from "@web/content"
import type { DisplayRelease } from "@web/lib/changelog-releases"
import { formatDate } from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { localePath } from "@web/lib/locale"
import { parseBlocks } from "@web/lib/markdown-inline"
import { ChangelogMarkdown } from "./changelog-markdown"

/**
 * Dedicated static page per published release (`/changelog/[version]` and
 * `/zh/changelog/[version]`) for shareable deep links, SEO, and no-JS reading (W06, W10, W11).
 */
export function ChangelogReleasePage({
  locale,
  release,
}: {
  locale: Locale
  release: DisplayRelease
}) {
  const copy = getCopy(locale)
  const changelogHref = localePath(locale, "/changelog")

  return (
    <SiteShell locale={locale} route={`/changelog/${encodeURIComponent(release.tagName)}`}>
      <article aria-labelledby="release-title" className="overflow-clip [overflow-wrap:anywhere]">
        <Section tone="paper" density="flush">
          <div className="page-intro">
            <div>
              <Link
                href={changelogHref}
                className="font-mono text-xs text-muted underline decoration-hairline-strong underline-offset-4 hover:text-ink"
              >
                ← {copy.changelog.backToChangelog}
                <RouteSignal />
              </Link>

              <h1
                id="release-title"
                className="page-title mt-6 text-balance font-semibold tracking-tight"
              >
                {release.name}
              </h1>
              <div className="mt-6 flex flex-wrap items-baseline gap-4">
                <span className="font-mono text-xs text-muted">{release.tagName}</span>
                <span className="font-mono text-xs text-muted">
                  {formatDate(release.publishedAt)}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-4 font-mono text-xs">
                <a
                  href={release.htmlUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
                >
                  {copy.changelog.viewOnGithub}{" "}
                  <Icon name="external" size={14} className="inline" />
                </a>
              </div>

              {release.englishFallbackOnZh ? (
                <p className="mt-6 font-mono text-xs text-muted">
                  {copy.changelog.englishOnlyNotice}
                </p>
              ) : null}
            </div>
            <WorkspaceArt pageHeader scene="task" />
          </div>
        </Section>
        {release.body ? (
          <Section tone="surface" density="tight">
            <div
              lang={release.englishFallbackOnZh ? "en" : undefined}
              className="mx-auto max-w-3xl"
            >
              <ChangelogMarkdown
                blocks={parseBlocks(release.body)}
                className="text-sm md:text-base"
              />
            </div>
          </Section>
        ) : null}
      </article>
    </SiteShell>
  )
}
