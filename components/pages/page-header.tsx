import type { ReactNode } from "react"
import { Icon } from "@web/components/icon"
import { formatIndex } from "@web/components/section"
import { SiteLink } from "@web/components/site-link"
import { SplitReveal } from "@web/components/split-reveal"
import { WorkspaceArt, type PageArt } from "@web/components/workspace-art"
import type {
  CapabilitySection,
  CommonCopy,
  PageHeader as PageHeaderCopy,
} from "@web/content/types"
import type { Locale } from "@web/lib/locale"

interface PageHeaderProps {
  artwork?: PageArt
  copy: PageHeaderCopy
  common: CommonCopy
  locale: Locale
  /**
   * Sections to list in the in-page index. Only sections carrying an `id` can
   * be linked, so ones without are skipped rather than rendered as dead text.
   */
  sections?: CapabilitySection[]
  /** Actions or metadata that belong directly below the introduction. */
  meta?: ReactNode
  docsOrigin?: string
}

/**
 * The opening block of every sub-page. Carries the page's only `h1`, so a
 * reader arriving from search lands on a heading that names the page rather
 * than on the first section's heading.
 *
 * Chapter links form a separate strip so long headings keep the same measure
 * regardless of how many destinations the page has.
 *
 * The entrance runs from CSS, not from a motion component: this block is the
 * first screen, and anything that waits on an in-view trigger or on hydration
 * holds the page's `h1` at `opacity: 0` for a reader who never gets there.
 */
export function PageHeader({
  copy,
  common,
  locale,
  sections,
  meta,
  docsOrigin,
  artwork,
}: PageHeaderProps) {
  const anchored = (sections ?? []).filter((section) => section.id)

  return (
    <div className="page-opening overflow-clip bg-paper">
      <div className="mx-auto max-w-shell px-5 lg:px-8">
        <div className="page-intro">
          <div>
            {/* A single link home, not a `<nav>`: one link is not a navigation
             * region, and adding a second landmark would clutter the landmark
             * list every page already gets from the site header and footer. */}
            <p className="text-sm text-muted md:text-base">
              <SiteLink
                target={{ label: common.breadcrumbHome, route: "/" }}
                locale={locale}
                docsOrigin={docsOrigin}
                className="transition-colors hover:text-ink"
              />
              <span aria-hidden className="px-3 font-mono">
                /
              </span>
              <span className="text-ink">{copy.eyebrow}</span>
            </p>

            <SplitReveal
              as="h1"
              trigger="mount"
              text={copy.title}
              className="page-title mt-5 text-balance font-semibold tracking-tight text-ink md:mt-6"
            />
            <p className="enter-fade mt-5 max-w-3xl text-pretty text-base leading-relaxed text-muted md:text-lg xl:text-xl [--enter-delay:280ms]">
              {copy.subtitle}
            </p>
            {meta ? <div className="mt-6">{meta}</div> : null}
          </div>
          {artwork ? <WorkspaceArt scene={artwork} pageHeader /> : null}
        </div>

        {anchored.length > 0 ? (
          <nav aria-label={common.onThisPage} className="page-index">
            <p className="text-sm text-muted lg:text-base">{common.onThisPage}</p>
            <ul>
              {anchored.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="chapter-link">
                    <span aria-hidden className="chapter-number">
                      {formatIndex(index + 1)}
                    </span>
                    {section.title}
                    <Icon name="external" size={16} className="rotate-90" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </div>
  )
}
