"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { format } from "@web/content"
import type { ChangelogPageCopy } from "@web/content/types"
import type { ChangesetEntry, ChangelogGroup } from "@web/lib/evidence"
import { CHANGELOG_PAGE_SIZE, formatMonth, monthAnchor } from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { ChangelogEntry } from "./changelog-entry"

export interface LazyMonthMeta {
  key: string
  count: number
  chunkUrl: string
  initialEntries: ChangesetEntry[]
}

interface ChangelogMonthProps {
  /** Direct inline group (used by unit tests or small inline lists). */
  group?: ChangelogGroup
  /** Compact manifest metadata with on-demand chunk URL (used by /changelog for P01). */
  month?: LazyMonthMeta
  copy: ChangelogPageCopy
  locale: Locale
  /** The newest month opens by default. Older ones open on demand or hash jump. */
  defaultOpen?: boolean
}

const PAGE_SIZE = CHANGELOG_PAGE_SIZE

/**
 * One month of unreleased entries as a progressive disclosure with lazy chunk
 * loading (P01), automatic hash-jump opening (W11), and accessible focus +
 * live-region announcements when appending pages (W12).
 */
export function ChangelogMonth({
  group,
  month,
  copy,
  locale,
  defaultOpen = false,
}: ChangelogMonthProps) {
  const monthKey = month?.key ?? group?.key ?? "undated"
  const totalCount = month?.count ?? group?.entries.length ?? 0
  const chunkUrl = month?.chunkUrl
  const initialEntries = month?.initialEntries ?? group?.entries ?? []
  const anchorId = monthAnchor(monthKey)

  const [isOpen, setIsOpen] = useState(defaultOpen)
  const [entries, setEntries] = useState<ChangesetEntry[]>(initialEntries)
  const [loadedFull, setLoadedFull] = useState(initialEntries.length >= totalCount)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [announcement, setAnnouncement] = useState("")
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const pendingFocusNodeRef = useRef<HTMLLIElement | null>(null)

  const fetchChunk = useCallback(async (): Promise<ChangesetEntry[] | null> => {
    if (loadedFull || !chunkUrl) return entries
    setLoading(true)
    setLoadError(false)
    try {
      const response = await fetch(chunkUrl)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const full = (await response.json()) as ChangesetEntry[]
      setEntries(full)
      setLoadedFull(true)
      return full
    } catch {
      setLoadError(true)
      return null
    } finally {
      setLoading(false)
    }
  }, [chunkUrl, entries, loadedFull])

  // W11: Automatically open this month when the user clicks its index anchor or
  // arrives via a direct `#month-YYYY-MM` URL hash.
  useEffect(() => {
    const syncHash = () => {
      if (typeof window === "undefined") return
      if (window.location.hash === `#${anchorId}`) {
        setIsOpen(true)
        if (!loadedFull && chunkUrl) void fetchChunk()
        detailsRef.current?.scrollIntoView?.({ block: "start" })
      }
    }
    syncHash()
    window.addEventListener("hashchange", syncHash)
    return () => window.removeEventListener("hashchange", syncHash)
  }, [anchorId, chunkUrl, fetchChunk, loadedFull])

  // W12: When the final "Show more" click removes the button, transfer keyboard
  // focus to the first newly appended entry instead of dropping focus to <body>.
  useEffect(() => {
    if (focusIndex !== null && pendingFocusNodeRef.current) {
      pendingFocusNodeRef.current.focus()
      setFocusIndex(null)
    }
  }, [focusIndex, shown, entries.length])

  const handleToggle = () => {
    const nextOpen = Boolean(detailsRef.current?.open)
    setIsOpen(nextOpen)
    if (nextOpen && !loadedFull && chunkUrl) {
      void fetchChunk()
    }
  }

  const handleShowMore = async () => {
    const previousShown = Math.min(shown, entries.length)
    let list = entries
    if (!loadedFull && chunkUrl && shown + PAGE_SIZE > entries.length) {
      const fetched = await fetchChunk()
      if (!fetched) return
      list = fetched
    }
    const nextShown = Math.min(totalCount, shown + PAGE_SIZE)
    const added = Math.max(0, Math.min(nextShown, list.length) - previousShown)
    setShown(nextShown)
    if (added > 0) {
      setAnnouncement(
        format(copy.loadedMoreAnnouncement, {
          count: added,
          shown: Math.min(nextShown, list.length),
          total: totalCount,
        })
      )
      // Focus the first newly revealed entry if the button will disappear on this page.
      if (nextShown >= totalCount) {
        setFocusIndex(previousShown)
      }
    }
  }

  const visible = isOpen ? entries.slice(0, shown) : []
  const remaining = Math.max(0, totalCount - visible.length)

  return (
    <details
      ref={detailsRef}
      id={anchorId}
      open={isOpen}
      onToggle={handleToggle}
      className="group/month scroll-mt-24"
    >
      <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 border-b border-hairline-strong pb-3 [&::-webkit-details-marker]:hidden">
        <h3 className="font-mono text-xs uppercase tracking-widest text-ink">
          {formatMonth(monthKey, locale)}
        </h3>
        <span className="flex items-center gap-3 font-mono text-xs text-muted">
          {format(copy.entryCount, { count: totalCount })}
          <span
            aria-hidden
            className="inline-block transition-transform group-open/month:rotate-180"
          >
            ⌄
          </span>
        </span>
      </summary>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      {isOpen && loading && visible.length === 0 ? (
        <p role="status" className="loading-signal py-6 font-mono text-xs text-muted">
          {copy.loadingMonth}
        </p>
      ) : null}

      {isOpen && loadError ? (
        <p className="py-4 text-xs text-destructive">{copy.loadMonthFailed}</p>
      ) : null}

      {isOpen && visible.length > 0 ? (
        <ul className="flex flex-col">
          {visible.map((entry, index) => (
            <ChangelogEntry
              key={entry.id}
              entry={entry}
              copy={copy}
              locale={locale}
              focusRef={
                focusIndex === index
                  ? (node) => {
                      pendingFocusNodeRef.current = node
                    }
                  : undefined
              }
            />
          ))}
        </ul>
      ) : null}

      {isOpen && remaining > 0 && !(loading && visible.length === 0) ? (
        <button
          type="button"
          disabled={loading}
          data-loading={loading || undefined}
          onClick={() => void handleShowMore()}
          className="mt-6 inline-flex h-10 items-center rounded-control border border-hairline-strong px-4 text-sm text-ink transition-colors hover:bg-surface disabled:opacity-60"
        >
          {loading
            ? copy.loadingMonth
            : format(copy.showMoreEntries, { count: Math.min(remaining, PAGE_SIZE) })}
        </button>
      ) : null}
    </details>
  )
}
