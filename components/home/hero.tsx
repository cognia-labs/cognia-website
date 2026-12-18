import { DownloadCta } from "@web/components/download-cta"
import { formatIndex } from "@web/components/section"
import { WorkspaceArt } from "@web/components/workspace-art"
import { SplitReveal } from "@web/components/split-reveal"
import { HeroTaskTicket } from "@web/components/home/hero-task-ticket"
import { HeroWorkbench } from "@web/components/home/hero-workbench"
import { ProductVideo } from "@web/components/product-video"
import type { SiteCopy } from "@web/content/types"
import type { ReleaseState } from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { findVideo } from "@web/lib/product-videos"

interface HeroProps {
  locale: Locale
  copy: SiteCopy
  releaseState: ReleaseState
  docsOrigin?: string
  /** One-based position on the page, rendered as the eyebrow's index tag. */
  index?: number
}

/**
 * The hero loop's bottom band: the app's own bottom chrome, which the camera
 * keeps in every shot. Measured on the render (912 of 1000 rows are picture).
 */
const HERO_LOOP_CROP = 0.088

/**
 * The illustrated introduction and the recording share one dark stage. Keep
 * the real workbench beside its ticket and label the reconstruction when a
 * recording is unavailable. All three entrances run from CSS on first paint.
 */
export function Hero({ locale, copy, releaseState, docsOrigin, index }: HeroProps) {
  const { hero } = copy.home
  const loop = findVideo("hero-loop", locale)

  return (
    <section
      id="hero"
      className="stage-scope relative overflow-hidden border-b border-hairline bg-stage"
    >
      <div className="hero-intro relative isolate overflow-hidden border-b border-hairline">
        <div aria-hidden className="stage-grid pointer-events-none absolute inset-0 opacity-40" />
        <WorkspaceArt scene="hero" />
        <div className="relative mx-auto max-w-shell px-5 lg:px-8">
          <div className="hero-copy">
            <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-muted">
              {index !== undefined ? (
                <span
                  data-slot="section-index"
                  className="index-tick flex items-center gap-3 tabular-nums text-action"
                >
                  {formatIndex(index)}
                </span>
              ) : (
                <span aria-hidden className="size-1.5 rounded-full bg-action" />
              )}
              <span>{hero.eyebrow}</span>
            </p>

            {/* `mount`: the first screen's headline rises on first paint, from CSS
             * alone, so it never waits on hydration. */}
            <SplitReveal
              as="h1"
              trigger="mount"
              text={hero.title}
              breakBefore={locale === "zh" ? "AI" : undefined}
              className="hero-title mt-5 text-balance font-medium tracking-tight text-ink lg:mt-7"
            />

            <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-muted xl:text-xl">
              {hero.subtitle}
            </p>

            <div className="mt-7 lg:mt-8">
              <DownloadCta
                locale={locale}
                copy={copy.common}
                state={releaseState}
                docsOrigin={docsOrigin}
              />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-shell items-start gap-6 px-5 pb-12 pt-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:px-8">
        <div className="enter-stage min-w-0">
          {loop ? (
            <ProductVideo
              mode="ambient"
              video={loop}
              cropBottom={HERO_LOOP_CROP}
              narrowAspect={4 / 3}
              label={hero.stageAlt}
              caption={hero.stageCaption}
              note={copy.footage.recordingNote}
            />
          ) : (
            <HeroWorkbench
              copy={copy.reconstruction}
              alt={hero.stageAlt}
              caption={hero.stageCaption}
            />
          )}
        </div>

        <HeroTaskTicket
          className="enter-fade [--enter-delay:240ms]"
          copy={hero.ticket}
          reconstruction={copy.reconstruction}
        />
      </div>
    </section>
  )
}
