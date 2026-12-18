import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { en } from "@web/content/en"
import { ChangelogSearch } from "./changelog-search"

describe("ChangelogSearch (W11, P01)", () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it("loads the search index lazily only on interaction and filters by text, bump, and package", async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => [
        {
          id: "sdk-fix",
          bump: "patch",
          date: "2026-08-01",
          monthKey: "2026-08",
          packages: ["@cognia/agent"],
          pr: 101,
          commit: null,
          snippet: "Fix agent streaming timeout.",
          searchText: "sdk-fix @cognia/agent fix agent streaming timeout.",
        },
        {
          id: "canvas-feat",
          bump: "minor",
          date: "2026-08-02",
          monthKey: "2026-08",
          packages: ["cognia-next"],
          pr: null,
          commit: null,
          snippet: "Add collaborative canvas cursor.",
          searchText: "canvas-feat cognia-next add collaborative canvas cursor.",
        },
      ],
    }))
    globalThis.fetch = fetchMock as unknown as typeof fetch

    render(<ChangelogSearch packages={["@cognia/agent", "cognia-next"]} copy={en.changelog} />)
    // Zero network requests before the user interacts.
    expect(fetchMock).not.toHaveBeenCalled()

    const input = screen.getByRole("searchbox", { name: en.changelog.searchLabel })
    fireEvent.change(input, { target: { value: "streaming" } })
    expect(screen.getByRole("status")).toHaveTextContent(en.changelog.searchingLabel)
    expect(screen.getByRole("status")).toHaveClass("loading-signal")

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/data/changelog/search-index.json"))
    await waitFor(() =>
      expect(screen.getByText("Fix agent streaming timeout.")).toBeInTheDocument()
    )
    expect(screen.queryByText("Add collaborative canvas cursor.")).toBeNull()
    expect(screen.getByRole("search", { name: en.changelog.searchLabel })).toContainElement(input)
    expect(screen.getByRole("status")).toHaveTextContent("1")
    expect(screen.getByRole("status")).not.toHaveClass("loading-signal")

    fireEvent.click(screen.getByRole("button", { name: en.changelog.clearFilters }))
    expect(input).toHaveValue("")
  })
})
