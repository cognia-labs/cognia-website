"use client"

import { useCallback, useMemo, useState } from "react"
import { format } from "@web/content"
import type { ChangelogPageCopy } from "@web/content/types"
import type { Bump } from "@web/lib/evidence"
import { REPO_URL } from "@web/lib/site"
import { cn } from "@web/lib/utils"

interface SearchIndexRecord {
  id: string
  bump: Bump
  date: string | null
  monthKey: string
  packages: string[]
  pr: number | null
  commit: string | null
  uncommitted?: boolean
  snippet: string
  searchText: string
}

interface ChangelogSearchProps {
  packages: string[]
  copy: ChangelogPageCopy
  searchIndexUrl?: string
}

const MAX_RESULTS = 40

/**
 * Lazy-loaded search & bump/package filter for unreleased changelog entries (W11, P01).
 * Fetches `/data/changelog/search-index.json` only on first user interaction so
 * the initial HTML/RSC payload pays zero bytes for search data.
 */
export function ChangelogSearch({
  packages,
  copy,
  searchIndexUrl = "/data/changelog/search-index.json",
}: ChangelogSearchProps) {
  const [query, setQuery] = useState("")
  const [bump, setBump] = useState<Bump | "all">("all")
  const [pkg, setPkg] = useState<string>("all")
  const [records, setRecords] = useState<SearchIndexRecord[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  const ensureIndex = useCallback(async () => {
    if (records !== null || loading) return
    setLoading(true)
    setFailed(false)
    try {
      const response = await fetch(searchIndexUrl)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = (await response.json()) as SearchIndexRecord[]
      setRecords(data)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [loading, records, searchIndexUrl])

  const active = query.trim().length > 0 || bump !== "all" || pkg !== "all"

  const matches = useMemo(() => {
    if (!active || !records) return []
    const needle = query.trim().toLowerCase()
    return records.filter((item) => {
      if (bump !== "all" && item.bump !== bump) return false
      if (pkg !== "all" && !item.packages.includes(pkg)) return false
      if (needle && !item.searchText.includes(needle)) return false
      return true
    })
  }, [active, bump, pkg, query, records])

  return (
    <div
      role="search"
      aria-label={copy.searchLabel}
      className="mt-8 rounded-panel border border-hairline bg-surface p-3 sm:p-4 [overflow-wrap:anywhere]"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_auto]">
        <label className="block min-w-0 sm:col-span-2 xl:col-span-1">
          <span className="sr-only">{copy.searchLabel}</span>
          <input
            type="search"
            value={query}
            onFocus={() => void ensureIndex()}
            onChange={(event) => {
              setQuery(event.target.value)
              void ensureIndex()
            }}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchLabel}
            className="h-11 w-full rounded-control border border-hairline-strong bg-paper px-3 text-base text-ink placeholder:text-muted focus:border-ink"
          />
        </label>

        <select
          aria-label={copy.distributionLabel}
          value={bump}
          onChange={(event) => {
            setBump(event.target.value as Bump | "all")
            void ensureIndex()
          }}
          className="h-11 min-w-0 max-w-full rounded-control border border-hairline-strong bg-paper px-3 text-sm text-ink xl:max-w-56"
        >
          <option value="all">{copy.allBumpsLabel}</option>
          <option value="major">{copy.bumpLabels.major}</option>
          <option value="minor">{copy.bumpLabels.minor}</option>
          <option value="patch">{copy.bumpLabels.patch}</option>
        </select>

        {packages.length > 0 ? (
          <select
            aria-label={copy.allPackagesLabel}
            value={pkg}
            onChange={(event) => {
              setPkg(event.target.value)
              void ensureIndex()
            }}
            className="h-11 min-w-0 max-w-full rounded-control border border-hairline-strong bg-paper px-3 text-sm text-ink xl:max-w-56"
          >
            <option value="all">{copy.allPackagesLabel}</option>
            {packages.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {active ? (
        <div className="mt-4 border-t border-hairline pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p
              role="status"
              className={cn("font-mono text-xs text-muted", loading && "loading-signal")}
            >
              {loading
                ? copy.searchingLabel
                : failed
                  ? copy.loadMonthFailed
                  : format(copy.entryCount, { count: matches.length })}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("")
                setBump("all")
                setPkg("all")
              }}
              className="font-mono text-xs text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
            >
              {copy.clearFilters}
            </button>
          </div>

          {!loading && !failed && matches.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{copy.noMatches}</p>
          ) : null}

          {matches.length > 0 ? (
            <ul className="mt-3 divide-y divide-hairline">
              {matches.slice(0, MAX_RESULTS).map((item) => (
                <li key={item.id} className="py-3">
                  <div className="flex flex-wrap items-baseline gap-2 font-mono text-xs">
                    <span className="uppercase tracking-widest text-ink">
                      {copy.bumpLabels[item.bump]}
                    </span>
                    <span className="text-muted">{item.date ?? "—"}</span>
                    {item.pr ? (
                      <a
                        href={`${REPO_URL}/pull/${item.pr}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-muted underline decoration-hairline-strong underline-offset-4 hover:text-ink"
                      >
                        {format(copy.prLabel, { pr: item.pr })}
                      </a>
                    ) : null}
                    <a
                      href={`#month-${item.monthKey}`}
                      className="ml-auto text-[11px] text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
                    >
                      {item.id}
                    </a>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.snippet}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
