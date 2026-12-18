import { render, screen } from "@testing-library/react"
import { HOME_SECTIONS } from "@web/content/types"
import { WorkspaceArt } from "./workspace-art"

describe("WorkspaceArt", () => {
  it.each(HOME_SECTIONS)("reserves space and keeps %s out of the accessibility tree", (scene) => {
    const { container } = render(<WorkspaceArt scene={scene} />)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("alt", "")
    expect(image).toHaveAttribute("width")
    expect(image).toHaveAttribute("height")
    expect(image).toHaveAttribute("src", `/artwork/${scene}.webp`)
    expect(screen.queryByRole("img")).toBeNull()
  })

  it("loads the guide illustration immediately and hides the registration marks from assistive technology", () => {
    const { container } = render(<WorkspaceArt scene="workflows" pageHeader />)
    expect(container.querySelector("img")).toHaveAttribute("loading", "eager")
    expect(container.querySelector('[aria-hidden="true"] .art-registration')).toBeInTheDocument()
  })

  it("defers the closing panorama and provides a smaller source", () => {
    const { container } = render(<WorkspaceArt scene="start" />)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("loading", "lazy")
    expect(image?.getAttribute("srcset")).toContain("start-small.webp 880w")
    expect(image).toHaveAttribute("sizes")
  })
})
