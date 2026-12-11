import { fireEvent, render, screen } from "@testing-library/react"
import { en } from "@web/content/en"
import { zh } from "@web/content/zh"
import { FOLD_CHARACTERS } from "@web/lib/markdown-inline"
import { ChangelogEntry } from "./changelog-entry"

const short = {
  id: "notice-area",
  bump: "minor" as const,
  summary: "Ships the **notice** area.",
  date: "2026-07-26T00:00:00Z",
  packages: ["cognia-next"],
  pr: 42,
  commit: "abcdef1234567890abcdef1234567890abcdef12",
}

const long = {
  id: "remote-sessions",
  bump: "patch" as const,
  summary: `${"Stopping a run now says so. ".repeat(3)}\n\n**On upgrade:** ${"x".repeat(FOLD_CHARACTERS)}`,
  date: null,
}

describe("ChangelogEntry", () => {
  it("labels the severity in words and glyph, dates the entry, and links PR/commit provenance (W07)", () => {
    render(
      <ul>
        <ChangelogEntry entry={short} copy={en.changelog} />
      </ul>
    )
    expect(screen.getByText(en.changelog.bumpLabels.minor)).toBeInTheDocument()
    expect(screen.getByText("2026-07-26")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "PR #42" })).toHaveAttribute(
      "href",
      "https://github.com/cognia-labs/cognia/pull/42"
    )
    expect(screen.getByRole("link", { name: "Commit abcdef1" })).toHaveAttribute(
      "href",
      "https://github.com/cognia-labs/cognia/commit/abcdef1234567890abcdef1234567890abcdef12"
    )
    expect(screen.getByText("cognia-next")).toBeInTheDocument()
  })

  it("renders the body from its Markdown", () => {
    const { container } = render(
      <ul>
        <ChangelogEntry entry={short} copy={en.changelog} />
      </ul>
    )
    expect(container.querySelector("strong")).toHaveTextContent("notice")
    expect(container.textContent).not.toContain("**")
  })

  it("shows a short entry in full with no toggle", () => {
    const { container } = render(
      <ul>
        <ChangelogEntry entry={short} copy={en.changelog} />
      </ul>
    )
    expect(screen.queryByRole("button")).toBeNull()
    expect(container.querySelector("[data-folded]")).toBeNull()
  })

  it("defers mounting secondary blocks while folded and renders them on expand (P02, W12)", () => {
    const { container } = render(
      <ul>
        <ChangelogEntry entry={long} copy={en.changelog} />
      </ul>
    )
    expect(container.querySelector("[data-folded]")).toBeInTheDocument()
    // Secondary block is NOT mounted in DOM until expanded.
    expect(screen.queryByText("On upgrade:")).toBeNull()

    const toggle = screen.getByRole("button", { name: en.changelog.expandEntry })
    expect(toggle).toHaveAttribute("aria-expanded", "false")

    fireEvent.click(toggle)
    expect(container.querySelector("[data-folded]")).toBeNull()
    expect(screen.getByText("On upgrade:")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: en.changelog.collapseEntry })).toHaveAttribute(
      "aria-expanded",
      "true"
    )
  })

  it("shows an undated entry without inventing a date", () => {
    render(
      <ul>
        <ChangelogEntry entry={long} copy={en.changelog} />
      </ul>
    )
    expect(screen.getByText("—")).toBeInTheDocument()
  })

  it("localises the toggle and tags English body with lang=en on Chinese page (W10)", () => {
    const { container } = render(
      <ul>
        <ChangelogEntry entry={long} copy={zh.changelog} locale="zh" />
      </ul>
    )
    expect(screen.getByRole("button", { name: zh.changelog.expandEntry })).toBeInTheDocument()
    expect(container.querySelector('[lang="en"]')).toBeInTheDocument()
  })
})
