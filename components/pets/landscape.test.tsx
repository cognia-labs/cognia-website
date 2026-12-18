import { render } from "@testing-library/react"
import { Landscape, Habitat } from "./landscape"

it.each(["grove", "coast", "sky"] as const)(
  "keeps the %s scenery decorative and gradients unique",
  (terrain) => {
    const { container } = render(
      <>
        <Landscape terrain={terrain} />
        <Landscape terrain={terrain} />
        <Habitat terrain={terrain} />
      </>
    )
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(3)
    const ids = Array.from(container.querySelectorAll("defs [id]"), (n) => n.id)
    expect(ids.length).toBeGreaterThan(1)
    expect(new Set(ids).size).toBe(ids.length)
    expect(container.querySelector("[data-terrain]")).toHaveAttribute("data-terrain", terrain)
  }
)
