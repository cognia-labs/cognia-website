import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { en } from "@web/content/en"
import { zh } from "@web/content/zh"
import type { ChangesetEntry } from "@web/lib/evidence"
import { CHANGELOG_PAGE_SIZE as PAGE_SIZE, monthAnchor } from "@web/lib/evidence"
import { ChangelogMonth } from "./changelog-month"

function entries(count: number): ChangesetEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `entry-${index}`,
    bump: "patch" as const,
    summary: `Entry number ${index}.`,
    date: "2026-07-10T00:00:00Z",
  }))
}

describe("ChangelogMonth", () => {
  afterEach(() => {
    window.location.hash = ""
    jest.restoreAllMocks()
  })

  it("names the month and counts its entries", () => {
    render(
      <ChangelogMonth
        group={{ key: "2026-07", entries: entries(3) }}
        copy={en.changelog}
        locale="en"
      />
    )
    expect(screen.getByRole("heading", { level: 3, name: "July 2026" })).toBeInTheDocument()
    expect(screen.getByText("3 entries")).toBeInTheDocument()
  })

  it("carries the anchor the month index links to", () => {
    const { container } = render(
      <ChangelogMonth
        group={{ key: "2026-07", entries: entries(1) }}
        copy={en.changelog}
        locale="en"
      />
    )
    expect(container.querySelector(`#${monthAnchor("2026-07")}`)).toBeInTheDocument()
  })

  it("opens the newest month and leaves older ones closed with zero mounted entries (P01, P02)", () => {
    const { container, rerender } = render(
      <ChangelogMonth
        group={{ key: "2026-07", entries: entries(3) }}
        copy={en.changelog}
        locale="en"
        defaultOpen
      />
    )
    expect(container.querySelector("details")).toHaveAttribute("open")
    expect(screen.getAllByRole("listitem")).toHaveLength(3)

    rerender(
      <ChangelogMonth
        key="2026-06"
        group={{ key: "2026-06", entries: entries(3) }}
        copy={en.changelog}
        locale="en"
      />
    )
    expect(container.querySelector("details")).not.toHaveAttribute("open")
    expect(screen.queryAllByRole("listitem")).toHaveLength(0)
  })

  it("shows one page of entries, announces additions, and moves focus when button disappears (W12)", async () => {
    render(
      <ChangelogMonth
        group={{ key: "2026-07", entries: entries(PAGE_SIZE + 5) }}
        copy={en.changelog}
        locale="en"
        defaultOpen
      />
    )
    expect(screen.getAllByRole("listitem")).toHaveLength(PAGE_SIZE)
    const more = screen.getByRole("button", { name: "Show 5 more" })
    fireEvent.click(more)
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(PAGE_SIZE + 5))
    expect(screen.queryByRole("button", { name: /more/ })).toBeNull()
    expect(screen.getByText(/Loaded 5 more entries/)).toBeInTheDocument()
    // Focus moved to the first newly revealed entry instead of dropping to body.
    const firstNew = screen.getAllByRole("listitem")[PAGE_SIZE]
    expect(firstNew).toHaveFocus()
    expect(firstNew).toHaveAttribute("id", `entry-entry-${PAGE_SIZE}`)
  })

  it("auto-opens and fetches chunk when URL hash jumps to this month (W11, P01)", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => entries(2),
    }))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { container } = render(
      <ChangelogMonth
        month={{
          key: "2026-05",
          count: 2,
          chunkUrl: "/data/changelog/months/2026-05.json",
          initialEntries: [],
        }}
        copy={en.changelog}
        locale="en"
      />
    )
    expect(container.querySelector("details")).not.toHaveAttribute("open")

    act(() => {
      window.location.hash = "#month-2026-05"
      window.dispatchEvent(new HashChangeEvent("hashchange"))
    })
    expect(screen.getByRole("status")).toHaveClass("loading-signal")
    expect(screen.getAllByText(en.changelog.loadingMonth)).toHaveLength(1)

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/data/changelog/months/2026-05.json")
    )
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2))
    expect(screen.queryByRole("status")).toBeNull()
    expect(container.querySelector("details")).toHaveAttribute("open")
  })

  it("localises the month and the count", () => {
    render(
      <ChangelogMonth
        group={{ key: "2026-07", entries: entries(2) }}
        copy={zh.changelog}
        locale="zh"
      />
    )
    expect(screen.getByRole("heading", { level: 3 }).textContent).toMatch(/2026 年 7 月/)
    expect(screen.getByText("2 条")).toBeInTheDocument()
  })
})
