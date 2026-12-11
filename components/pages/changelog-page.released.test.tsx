import { render, screen } from "@testing-library/react"
import { en } from "@web/content/en"
import { zh } from "@web/content/zh"

jest.mock("next-themes", () => ({ useTheme: () => ({ theme: "system", setTheme: jest.fn() }) }))

jest.mock("@web/content/generated/evidence.json", () => ({
  ...jest.requireActual("@web/content/generated/evidence.json"),
  releases: [
    {
      tagName: "v0.2.0",
      name: "Cognia 0.2.0",
      prerelease: false,
      publishedAt: "2026-07-01T00:00:00Z",
      htmlUrl: "https://example.test/releases/v0.2.0",
      body: "### Added\n\n- Ships the **notice** area with [docs](https://docs.cognia.app).",
      bodyLocalized: {
        en: "### Added\n\n- Ships the **notice** area with [docs](https://docs.cognia.app).",
        zh: "### 新增\n\n- 推出 **通知中心** 与完整文档。",
      },
      assets: [],
    },
    {
      tagName: "v0.3.0-rc.1",
      name: "Cognia 0.3.0 RC1",
      prerelease: true,
      publishedAt: "2026-07-10T00:00:00Z",
      htmlUrl: "https://example.test/releases/v0.3.0-rc.1",
      body: "Not history yet.",
      assets: [],
    },
    {
      tagName: "v0.1.0",
      name: "Cognia 0.1.0",
      prerelease: false,
      publishedAt: null,
      htmlUrl: "https://example.test/releases/v0.1.0",
      body: null,
      assets: [],
    },
  ],
}))

import { ChangelogPage } from "./changelog-page"

describe("ChangelogPage with a tagged release", () => {
  it("shows released history, renders Markdown (not raw markers), and links GitHub & per-release pages (W06, W11)", () => {
    const { container } = render(<ChangelogPage locale="en" />)
    expect(screen.getByText(en.changelog.releasedTitle)).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Cognia 0.2.0" })).toBeInTheDocument()
    expect(container.querySelector("strong")).toHaveTextContent("notice")
    expect(screen.getByRole("link", { name: "docs" })).toHaveAttribute(
      "href",
      "https://docs.cognia.app"
    )
    expect(screen.getAllByRole("link", { name: en.changelog.viewOnGithub })[0]).toHaveAttribute(
      "href",
      "https://example.test/releases/v0.2.0"
    )
    expect(screen.getAllByRole("link", { name: en.changelog.viewReleasePage })[0]).toHaveAttribute(
      "href",
      "/changelog/v0.2.0"
    )
  })

  it("leaves prereleases out of the released history", () => {
    render(<ChangelogPage locale="en" />)
    expect(screen.queryByRole("heading", { name: "Cognia 0.3.0 RC1" })).toBeNull()
    expect(screen.queryByText("Not history yet.")).toBeNull()
  })

  it("replaces contradictory first-tag copy once a release exists (W04)", () => {
    render(<ChangelogPage locale="en" />)
    expect(screen.getByText(en.changelog.unreleasedNotePostRelease)).toBeInTheDocument()
    expect(screen.queryByText(en.changelog.unreleasedNote)).toBeNull()
  })

  it("renders localized Chinese release notes when available on /zh/changelog (W10)", () => {
    render(<ChangelogPage locale="zh" />)
    expect(screen.getByText("通知中心")).toBeInTheDocument()
    expect(screen.getByText(zh.changelog.unreleasedNotePostRelease)).toBeInTheDocument()
  })
})
