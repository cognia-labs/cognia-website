import { Hairline } from "@web/components/hairline"
import { Icon } from "@web/components/icon"
import { ProductStage } from "@web/components/product-stage"
import { MemoryReconstruction } from "@web/components/product/memory-reconstruction"
import { Reveal } from "@web/components/reveal"
import { RevealGroup, RevealItem } from "@web/components/reveal-group"
import { Section, SectionHeading } from "@web/components/section"
import { SiteShell } from "@web/components/site-shell"
import { getCopy } from "@web/content"
import type { UseCasePageCopy } from "@web/content/types"
import type { Locale } from "@web/lib/locale"
import { docsUrl } from "@web/lib/site"
import { CapabilityGrid } from "./capability-grid"
import { FeatureShowcase } from "./feature-showcase"
import { PageHeader } from "./page-header"
import { PageClose } from "./page-close"

interface UseCasePageProps {
  locale: Locale
  variant: "development" | "research"
}

/**
 * `/use-cases/development` and `/use-cases/research`.
 *
 * Structured as a reproducible script, not a customer story: numbered steps,
 * each naming the capability it uses and linking to that capability's
 * documentation. The provenance line above the script says outright whether it
 * is dogfooding or a capability walkthrough — the spec forbids fabricated
 * testimonials, and the honest way to satisfy that is to state what the page is.
 */
export function UseCasePage({ locale, variant }: UseCasePageProps) {
  const copy = getCopy(locale)
  const page: UseCasePageCopy = copy.useCases[variant]
  const route = `/use-cases/${variant}`
  const docsOrigin = docsUrl()

  return (
    <SiteShell locale={locale} route={route}>
      <PageHeader
        artwork={variant}
        meta={
          <a href="#walkthrough" className="chapter-link w-fit">
            {page.scriptTitle}
            <Icon name="external" size={16} className="rotate-90" />
          </a>
        }
        copy={page.header}
        common={copy.common}
        locale={locale}
        docsOrigin={docsOrigin}
      />

      <Section tone="surface" id="walkthrough" density="tight" className="scroll-mt-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-14">
          <div>
            <p className="flex max-w-3xl items-start gap-3 border-l-2 border-hairline-strong pl-4 text-sm leading-relaxed text-muted">
              <Icon name="info" size={16} className="mt-0.5" />
              {page.provenance}
            </p>

            <h2 className="mt-9 text-3xl font-medium tracking-tight text-ink md:text-4xl">
              {page.scriptTitle}
            </h2>

            {/* A rail rather than a stack of rows: the steps are a sequence, and
             * the drawn line is what says so. Same vocabulary as the signature
             * demo's rail, so the two pages read as one system. */}
            <div className="relative mt-8">
              <div aria-hidden className="absolute bottom-0 left-0 top-0 w-px">
                <Hairline orientation="y" tone="hairline-strong" />
              </div>

              <RevealGroup
                as="ol"
                count={page.steps.length}
                className="flex flex-col divide-y divide-hairline"
              >
                {page.steps.map((step, index) => (
                  <RevealItem
                    key={step.rail}
                    as="li"
                    className="trace relative grid min-w-0 gap-3 py-6 pl-6 md:pl-8"
                  >
                    <span
                      aria-hidden
                      className="absolute -left-1 top-7 size-2 rounded-full bg-action"
                    />
                    <div className="flex items-center gap-3">
                      <span aria-hidden className="chapter-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="font-mono text-xs uppercase tracking-widest text-muted">
                        {step.rail}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xl font-medium leading-snug text-ink">{step.title}</h3>
                      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{step.body}</p>
                      <p className="mt-4 font-mono text-xs text-muted [overflow-wrap:anywhere]">
                        {step.detail}
                      </p>
                    </div>
                  </RevealItem>
                ))}
              </RevealGroup>
            </div>
          </div>
          <div className="min-w-0 lg:sticky lg:top-24">
            <Reveal variant="scale">
              {variant === "research" ? (
                <figure aria-label={page.stageAlt} className="[overflow-wrap:anywhere]">
                  <MemoryReconstruction copy={copy.reconstruction} />
                  <figcaption className="mt-3 text-sm leading-relaxed text-muted">
                    {page.stageCaption}
                  </figcaption>
                </figure>
              ) : (
                <ProductStage
                  section="workbench"
                  locale={locale}
                  alt={page.stageAlt}
                  caption={page.stageCaption}
                />
              )}
            </Reveal>
          </div>
        </div>
      </Section>

      <FeatureShowcase
        copy={page.showcase}
        learnMore={copy.common.learnMore}
        locale={locale}
        docsOrigin={docsOrigin}
      />

      <Section tone="surface">
        <SectionHeading title={page.capabilities.title} subtitle={page.capabilities.subtitle} />
        <div className="mt-14">
          <CapabilityGrid
            entries={page.capabilities.entries}
            learnMore={copy.common.learnMore}
            locale={locale}
            tone="surface"
            docsOrigin={docsOrigin}
          />
        </div>
      </Section>
      <PageClose locale={locale} docsOrigin={docsOrigin} />
    </SiteShell>
  )
}
