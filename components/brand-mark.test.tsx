import { render } from "@testing-library/react"
import { BrandMark } from "./brand-mark"

describe("BrandMark", () => {
  it.each([18, 32, 144])("reserves a square at %dpx for the product portrait", (size) => {
    const { container } = render(<BrandMark size={size} />)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("width", String(size))
    expect(image).toHaveAttribute("height", String(size))
    expect(image).toHaveAttribute("src", "/apple-icon.png")
  })

  it("keeps the wordmark's accessible name and renders one portrait for both themes", () => {
    const { container } = render(<BrandMark />)
    expect(container.querySelectorAll("img")).toHaveLength(1)
    const image = container.querySelector("img")
    expect(image).toHaveAttribute("aria-hidden", "true")
    expect(image).toHaveAttribute("alt", "")
    expect(container.querySelector("svg, picture, source")).toBeNull()
  })

  it("passes the caller's className through", () => {
    const { container } = render(<BrandMark className="text-ink" />)
    expect(container.querySelector("img")).toHaveClass("text-ink")
  })
})
