import { render, screen } from "@testing-library/react"
import { en } from "@web/content/en"
import { ChangelogReleasePage } from "./changelog-release-page"

jest.mock("next-themes", () => ({ useTheme: () => ({ theme: "system", setTheme: jest.fn() }) }))

describe("ChangelogReleasePage (W06, W11)", () => {
  it("renders release title, formatted date, Markdown body, GitHub link, and back navigation", () => {
    render(
      <ChangelogReleasePage
        locale="en"
        release={{
          tagName: "v0.1.0",
          version: "0.1.0",
          name: "Cognia 0.1.0",
          publishedAt: "2026-05-30",
          htmlUrl: "https://github.com/cognia-labs/cognia/releases/tag/v0.1.0",
          body: "Initial release with **plugin system**.",
          englishFallbackOnZh: false,
          assets: [],
          fromGithubRelease: false,
        }}
      />
    )
    expect(screen.getByRole("heading", { level: 1, name: "Cognia 0.1.0" })).toBeInTheDocument()
    expect(screen.getByText("2026-05-30")).toBeInTheDocument()
    expect(screen.getByRole("article")).toHaveTextContent("plugin system")
    expect(document.querySelector('main [data-art="task"] img')).toHaveAttribute("alt", "")
    expect(screen.getByRole("link", { name: en.changelog.viewOnGithub })).toHaveAttribute(
      "href",
      "https://github.com/cognia-labs/cognia/releases/tag/v0.1.0"
    )
    expect(
      screen.getByRole("link", { name: new RegExp(en.changelog.backToChangelog) })
    ).toHaveAttribute("href", "/changelog")
  })
})
