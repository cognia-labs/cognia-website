import type { HomeSectionId } from "@web/content/types"
import { cn } from "@web/lib/utils"

export type ChapterArt = Exclude<HomeSectionId, "hero" | "start">

export type PageArt =
  ChapterArt | "development" | "research" | "workflows" | "download" | "changelog"

interface WorkspaceArtProps {
  scene: HomeSectionId | PageArt
  pageHeader?: boolean
  className?: string
}

/** Decorative, text-free illustrations. Only the two wide scenes need a mobile source. */
export function WorkspaceArt({ scene, className, pageHeader = false }: WorkspaceArtProps) {
  const hero = scene === "hero"
  const panorama = scene === "start"
  const src = `/artwork/${scene}.webp`
  const [width, height] = hero ? [1672, 941] : panorama ? [1821, 864] : [896, 505]
  return (
    <div
      aria-hidden
      data-art={scene}
      className={cn("workspace-art", pageHeader && "page-art", className)}
    >
      {!hero && !panorama ? (
        <span className="dot-field absolute -inset-4 -z-10 opacity-50" />
      ) : null}
      {pageHeader ? (
        <span className="art-registration absolute inset-0 -z-10">
          <span className="absolute inset-x-0 top-0 flex justify-between" />
          <span className="absolute inset-x-0 bottom-0 flex justify-between" />
        </span>
      ) : null}
      {/* Static export ships pre-encoded WebP files at their final sizes. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        srcSet={
          hero || panorama ? `/artwork/${scene}-small.webp 880w, ${src} ${width}w` : undefined
        }
        sizes={
          hero ? "(min-width: 48rem) min(66vw, 63.5rem), 100vw" : panorama ? "100vw" : undefined
        }
        width={width}
        height={height}
        alt=""
        loading={hero || pageHeader ? "eager" : "lazy"}
        fetchPriority={hero || pageHeader ? "high" : undefined}
        decoding="async"
        className="block h-auto w-full"
      />
    </div>
  )
}
