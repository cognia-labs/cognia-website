import { DownloadCta } from "@web/components/download-cta"
import { Section, SectionHeading } from "@web/components/section"
import { CopyButton } from "@web/components/copy-button"
import { PlatformHint } from "@web/components/platform-hint"
import { RevealGroup, RevealItem } from "@web/components/reveal-group"
import { SiteShell, evidence } from "@web/components/site-shell"
import { format, getCopy } from "@web/content"
import { type Platform, formatDate, releaseState } from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { RELEASES_URL, docsUrl } from "@web/lib/site"
import { FeatureShowcase } from "./feature-showcase"
import { NiaPreview } from "./nia-preview"
import { PageHeader } from "./page-header"

/**
 * `/download`.
 *
 * The page every download CTA on the site points at, and the one place the
 * "there is no release yet" state has to be fully honest rather than merely
 * quiet: it leads with build-from-source instructions, lists the real
 * prerequisites, and only shows per-platform installers once the release
 * manifest actually holds them.
 */
export function DownloadPage({ locale }: { locale: Locale }) {
  const copy = getCopy(locale)
  const docsOrigin = docsUrl()
  const state = releaseState(evidence, RELEASES_URL)
  const platforms: Array<{ key: Platform; label: string }> = [
    { key: "macos", label: copy.common.download.platformMacos },
    { key: "windows", label: copy.common.download.platformWindows },
    { key: "linux", label: copy.common.download.platformLinux },
    { key: "android", label: copy.common.download.platformAndroid },
  ]

  return (
    <SiteShell locale={locale} route="/download">
      <PageHeader
        artwork="download"
        copy={copy.download.header}
        common={copy.common}
        locale={locale}
        docsOrigin={docsOrigin}
        meta={
          <>
            <DownloadCta
              onDownloadPage
              locale={locale}
              copy={copy.common}
              state={state}
              docsOrigin={docsOrigin}
            />
            <div className="mt-4">
              <PlatformHint common={copy.common} copy={copy.download.platformHint} />
              <a
                href="#nia"
                className="mt-3 inline-flex min-h-10 items-center text-sm underline underline-offset-4"
              >
                {copy.download.nia.jump}
              </a>
            </div>
          </>
        }
      />
      {state.hasRelease ? (
        <Section id="installers" tone="paper" density="tight" className="scroll-mt-16">
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted">
            {copy.download.platformsTitle}
          </h2>
          <p className="mt-4 font-mono text-xs text-muted">
            {copy.common.download.version} {state.version} · {copy.common.download.published}{" "}
            {formatDate(state.publishedAt)}
          </p>
          <div className="mt-8 grid gap-px bg-hairline md:grid-cols-2 lg:grid-cols-4">
            {platforms.map((platform) => {
              const assets = state.byPlatform[platform.key]
              const platformVersion = state.platformVersions[platform.key]
              const fromEarlier =
                platformVersion && state.version && platformVersion !== state.version
              return (
                <div key={platform.key} className="bg-paper p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium text-ink">{platform.label}</p>
                    {fromEarlier ? (
                      <span className="font-mono text-[11px] text-muted">
                        {format(copy.common.download.platformFromVersion, {
                          version: platformVersion,
                        })}
                      </span>
                    ) : null}
                  </div>
                  {assets.length > 0 ? (
                    <ul className="mt-4 flex flex-col gap-2">
                      {assets.map((asset) => (
                        <li key={asset.name}>
                          <a
                            href={asset.url}
                            className="font-mono text-xs text-ink underline decoration-hairline-strong underline-offset-4"
                          >
                            {asset.name}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-xs text-muted">
                      {copy.common.download.platformUnavailable}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
          <p className="mt-6 font-mono text-xs text-muted">
            <a
              href={state.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="text-ink underline decoration-hairline-strong underline-offset-4"
            >
              {copy.common.download.allPlatforms}
            </a>
          </p>
        </Section>
      ) : null}

      <Section id="build" tone="stage" density="tight" className="stage-scope scroll-mt-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          <SectionHeading
            title={copy.download.buildFromSource.title}
            subtitle={copy.download.buildFromSource.body}
          />
          <RevealGroup
            as="ol"
            count={copy.download.buildFromSource.steps.length}
            className="flex min-w-0 flex-col gap-6"
          >
            {copy.download.buildFromSource.steps.map((step, index) => (
              <RevealItem key={step.command} as="li">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-mono text-xs uppercase tracking-widest text-muted">
                    {format("{index}", { index: String(index + 1).padStart(2, "0") })} ·{" "}
                    {step.label}
                  </p>
                  <CopyButton
                    value={step.command}
                    copyLabel={copy.common.copyCommand}
                    copiedLabel={copy.common.copiedCommand}
                  />
                </div>
                <pre className="mt-2 whitespace-pre-wrap rounded-control border border-hairline bg-surface px-4 py-3 [overflow-wrap:anywhere]">
                  <code className="font-mono text-sm text-ink">{step.command}</code>
                </pre>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </Section>

      <Section tone="paper" density="tight">
        <SectionHeading title={copy.download.requirements.title} />
        <RevealGroup
          as="ul"
          count={copy.download.requirements.items.length}
          className="mt-10 grid gap-x-16 md:grid-cols-2"
        >
          {copy.download.requirements.items.map((item) => (
            <RevealItem
              key={item}
              as="li"
              className="border-t border-hairline py-5 leading-relaxed text-muted"
            >
              {item}
            </RevealItem>
          ))}
        </RevealGroup>
      </Section>

      <NiaPreview copy={copy.download.nia} galleryLocale={locale} />

      <FeatureShowcase
        copy={copy.download.showcase}
        learnMore={copy.common.learnMore}
        locale={locale}
        docsOrigin={docsOrigin}
      />
    </SiteShell>
  )
}
