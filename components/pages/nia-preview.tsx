"use client"

import { useState } from "react"
import { ArrowRight, Download, Orbit } from "lucide-react"
import { Section } from "@web/components/section"
import { SiteLink } from "@web/components/site-link"
import { Button } from "@web/components/ui/button"
import type { DownloadPageCopy } from "@web/content/types"
import type { Locale } from "@web/lib/locale"
import styles from "./nia-preview.module.css"

const poses = ["wave", "run", "work", "read", "sleep"] as const

export function NiaPreview({
  copy,
  galleryLocale,
}: {
  copy: DownloadPageCopy["nia"]
  galleryLocale?: Locale
}) {
  const [pose, setPose] = useState<(typeof poses)[number]>("wave")
  const [replay, setReplay] = useState(0)
  return (
    <Section id="nia" tone="stage" density="tight" className="stage-scope scroll-mt-16">
      <div className={styles.layout}>
        <div>
          <p className="flex items-center gap-2 font-mono text-xs tracking-widest uppercase">
            <Orbit className="size-4 text-action" aria-hidden />
            {copy.label}
          </p>
          <h2 className="mt-5 text-4xl font-medium tracking-tight sm:text-6xl">{copy.title}</h2>
          <p className="mt-5 max-w-md text-base leading-relaxed text-pretty">{copy.body}</p>
        </div>
        <div className={styles.stage}>
          <div className={styles.sky} data-scene={pose}>
            <span key={`trail-${replay}`} className={styles.trail} aria-hidden />
            <div
              key={replay}
              className={styles.pet}
              role="img"
              aria-label={copy.actions[pose]}
              data-pose={pose}
            />
          </div>
          <div className={styles.controls} role="group" aria-label={copy.label}>
            {poses.map((action) => (
              <button
                key={action}
                type="button"
                aria-pressed={action === pose}
                onClick={() => {
                  setPose(action)
                  setReplay((value) => value + 1)
                }}
              >
                {copy.actions[action]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button asChild variant="stage" size="lg" className={styles.download}>
              <a href="/pets/nia/cognia-nia.zip" download>
                <Download aria-hidden />
                {copy.download}
              </a>
            </Button>
            {galleryLocale && (
              <SiteLink
                target={{ label: copy.gallery, route: "/pets" }}
                locale={galleryLocale}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
              >
                {copy.gallery}
                <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
              </SiteLink>
            )}
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-pretty text-on-stage-muted">
            {copy.instructions}
          </p>
        </div>
      </div>
    </Section>
  )
}
