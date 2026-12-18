import { Button } from "@web/components/ui/button"
import type { CommonCopy } from "@web/content/types"
import type { ReleaseState } from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { REPO_URL } from "@web/lib/site"
import { SiteLink } from "./site-link"

interface DownloadCtaProps {
  locale: Locale
  copy: CommonCopy
  state: ReleaseState
  /** `hero` renders the explanatory note; `compact` is the navigation button. */
  variant?: "hero" | "compact"
  onDownloadPage?: boolean
  docsOrigin?: string
}

/**
 * The site's primary call to action (ADR-0092 §7).
 *
 * There is no published release yet, so the honest primary action is "build
 * from source" — and the note beneath says why, with a link to watch releases.
 * When a release does exist the same component becomes a download button. The
 * unavailable branch is the one that ships today, so it is the default path
 * rather than a fallback nobody exercises.
 *
 * On the download page itself, link directly to the relevant section. The spec
 * forbids competing top-level CTAs, so "watch releases" is a note, not a third
 * button.
 */
export function DownloadCta({
  locale,
  copy,
  state,
  variant = "hero",
  onDownloadPage = false,
  docsOrigin,
}: DownloadCtaProps) {
  const label = state.hasRelease ? copy.download.available : copy.download.unavailable

  const primary = onDownloadPage ? (
    <a href={state.hasRelease ? "#installers" : "#build"}>{label}</a>
  ) : (
    <SiteLink target={{ label, route: "/download" }} locale={locale} docsOrigin={docsOrigin} />
  )

  if (variant === "compact") {
    return (
      <Button asChild size="md">
        {primary}
      </Button>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="download-actions flex flex-wrap items-center gap-3">
        <Button asChild size="lg" className="download-primary">
          {primary}
        </Button>
        <Button asChild variant="outline" size="lg">
          <SiteLink
            target={{ label: copy.viewSource, href: REPO_URL }}
            locale={locale}
            docsOrigin={docsOrigin}
          />
        </Button>
      </div>

      {state.hasRelease ? (
        <p className="font-mono text-xs text-muted">
          {copy.download.version} {state.version}
        </p>
      ) : (
        <p className="max-w-xl text-sm leading-relaxed text-muted">
          {copy.download.unavailableExplain}{" "}
          <a
            href={state.htmlUrl}
            target="_blank"
            rel="noreferrer"
            className="text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
          >
            {copy.download.unavailableSecondary}
          </a>
        </p>
      )}
    </div>
  )
}
