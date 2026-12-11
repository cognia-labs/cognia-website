"use client"

import { useId, useMemo, useState } from "react"
import { Icon, type IconName } from "@web/components/icon"
import { format } from "@web/content"
import type { ChangelogPageCopy } from "@web/content/types"
import type { Bump, ChangesetEntry } from "@web/lib/evidence"
import { formatDate } from "@web/lib/evidence"
import type { Locale } from "@web/lib/locale"
import { parseBlocks, shouldFold } from "@web/lib/markdown-inline"
import { REPO_URL } from "@web/lib/site"
import { ChangelogMarkdown } from "./changelog-markdown"

interface ChangelogEntryProps {
  entry: ChangesetEntry
  copy: ChangelogPageCopy
  locale?: Locale
  focusRef?: (node: HTMLLIElement | null) => void
}

const BUMP_ICON: Record<Bump, IconName> = {
  major: "bumpMajor",
  minor: "bumpMinor",
  patch: "bumpPatch",
}

const BUMP_CLASS: Record<Bump, string> = {
  major: "text-destructive",
  minor: "text-action",
  patch: "text-muted",
}

/**
 * One changeset entry with memoized Markdown parsing, true DOM folding (P02),
 * provenance links (PR / commit / packages, W07), entry permalink (W11), and
 * honest language tagging on Chinese pages (W10).
 */
export function ChangelogEntry({ entry, copy, locale = "en", focusRef }: ChangelogEntryProps) {
  const blocks = useMemo(() => parseBlocks(entry.summary), [entry.summary])
  const foldable = useMemo(() => shouldFold(blocks), [blocks])
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  const folded = foldable && !open
  // P02 & W12: When folded, mount only the first preview block instead of the full DOM.
  const renderedBlocks = folded ? blocks.slice(0, 1) : blocks
  const entryAnchor = `entry-${entry.id}`

  return (
    <li
      id={entryAnchor}
      ref={focusRef}
      tabIndex={focusRef ? -1 : undefined}
      className="scroll-mt-24 border-b border-hairline py-6 outline-none focus-visible:ring-1 focus-visible:ring-ink"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-ink">
          <Icon name={BUMP_ICON[entry.bump]} size={14} className={BUMP_CLASS[entry.bump]} />
          {copy.bumpLabels[entry.bump]}
        </span>
        <span className="font-mono text-xs text-muted">{formatDate(entry.date)}</span>
        {entry.pr ? (
          <a
            href={`${REPO_URL}/pull/${entry.pr}`}
            target="_blank"
            rel="noreferrer noopener"
            className="font-mono text-[11px] text-muted underline decoration-hairline-strong underline-offset-4 hover:text-ink"
          >
            {format(copy.prLabel, { pr: entry.pr })}
          </a>
        ) : null}
        {entry.commit ? (
          <a
            href={`${REPO_URL}/commit/${entry.commit}`}
            target="_blank"
            rel="noreferrer noopener"
            className="font-mono text-[11px] text-muted underline decoration-hairline-strong underline-offset-4 hover:text-ink"
          >
            {format(copy.commitLabel, { sha: entry.commit.slice(0, 7) })}
          </a>
        ) : null}
        {entry.uncommitted ? (
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
            {copy.uncommittedLabel}
          </span>
        ) : null}
        <a
          href={`#${entryAnchor}`}
          aria-label={`${copy.permalinkLabel}: ${entry.id}`}
          className="ml-auto truncate font-mono text-[10px] text-muted hover:text-ink hover:underline"
        >
          {entry.id}
        </a>
      </div>

      {entry.packages && entry.packages.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {entry.packages.map((pkg) => (
            <span
              key={pkg}
              className="rounded-control border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted"
            >
              {pkg}
            </span>
          ))}
        </div>
      ) : null}

      <div
        id={bodyId}
        lang={locale === "zh" ? "en" : undefined}
        data-folded={folded ? "" : undefined}
        className={`relative mt-3 max-w-3xl ${folded ? "max-h-[4.5rem] overflow-hidden" : ""}`}
      >
        <ChangelogMarkdown blocks={renderedBlocks} className="text-sm md:text-base" />
        {folded ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-b from-transparent to-paper"
          />
        ) : null}
      </div>

      {foldable ? (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={bodyId}
          className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
        >
          <Icon name="chevronDown" size={14} className={open ? "rotate-180" : undefined} />
          {open ? copy.collapseEntry : copy.expandEntry}
        </button>
      ) : null}
    </li>
  )
}
