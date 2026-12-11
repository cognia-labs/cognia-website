import Link from "next/link"
import { Section } from "@web/components/section"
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
      <Section tone="paper" density="tight">
        <div className="max-w-3xl">
          <Link
            href={changelogHref}
            className="font-mono text-xs text-muted underline decoration-hairline-strong underline-offset-4 hover:text-ink"
          >
            ← {copy.changelog.backToChangelog}
          </Link>

          <div className="mt-6 flex flex-wrap items-baseline gap-4">
            <h1 className="text-3xl font-medium tracking-tight text-ink md:text-4xl">
              {release.name}
            </h1>
            <span className="font-mono text-xs text-muted">{release.tagName}</span>
            <span className="font-mono text-xs text-muted">{formatDate(release.publishedAt)}</span>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 font-mono text-xs">
            <a
              href={release.htmlUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
            >
              {copy.changelog.viewOnGithub}
            </a>
          </div>

          {release.englishFallbackOnZh ? (
            <p className="mt-6 font-mono text-xs text-muted">{copy.changelog.englishOnlyNotice}</p>
          ) : null}

          {release.body ? (
            <div lang={release.englishFallbackOnZh ? "en" : undefined} className="mt-8">
              <ChangelogMarkdown
                blocks={parseBlocks(release.body)}
                className="text-sm md:text-base"
              />
            </div>
          ) : null}
        </div>
      </Section>
    </SiteShell>
  )
}
