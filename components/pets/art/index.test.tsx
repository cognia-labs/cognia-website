import { render } from "@testing-library/react"
import { actions, hats, species, type Look } from "../model"
import { HatArt, PetArt } from "./index"

const look: Look = { species: "cat", hue: 35, hat: "wizard" }

it("renders a stand-alone SVG for each animal, with local, collision-free gradients", () => {
  const { container } = render(
    <>
      {species.map((kind) => (
        <PetArt key={kind} look={{ ...look, species: kind }} action="idle" phase={0} />
      ))}
    </>
  )
  const ids = new Set<string>()
  const shapes = new Set<string | null | undefined>()
  const images = container.querySelectorAll("svg")
  expect(images).toHaveLength(18)
  for (const svg of images) {
    expect(svg).toHaveAttribute("xmlns", "http://www.w3.org/2000/svg")
    expect(svg.querySelector('[data-hat="wizard"]')).toBeInTheDocument()
    shapes.add(svg.querySelector('[data-pet-part="torso"]')?.getAttribute("d"))
    for (const gradient of svg.querySelectorAll("defs [id]")) {
      expect(ids.has(gradient.id)).toBe(false)
      expect(svg.querySelector(`[fill="url(#${gradient.id})"]`)).toBeInTheDocument()
      ids.add(gradient.id)
    }
    expect(svg.querySelector("image, animate, script")).toBeNull()
  }
  expect(shapes.size).toBe(images.length)
  expect(ids.size).toBe(images.length * 2)
})

it.each(hats)("uses the same %s headdress and accent in the swatch and pet", (hat) => {
  const { container } = render(
    <>
      <HatArt hat={hat} hue={340} />
      <PetArt look={{ ...look, hat, hue: 340 }} action="idle" phase={0} />
    </>
  )
  const [swatch, pet] = container.querySelectorAll("svg")
  expect(swatch.querySelector("path")).toBeInTheDocument()
  if (hat === "none") {
    expect(pet.querySelector("[data-hat]")).toBeNull()
  } else {
    const selector = `[data-hat="${hat}"]`
    expect(swatch.querySelector(selector)).toBeInTheDocument()
    expect(pet.querySelector(selector)?.innerHTML).toEqual(
      swatch.querySelector(selector)?.innerHTML
    )
  }
  expect(pet.querySelector('[fill="oklch(0.82 0.13 340)"]')).toBeInTheDocument()
  expect(pet.querySelector('[fill="oklch(0.6 0.17 8)"]')).toBeInTheDocument()
})

it("points the gaze in sixteen directions clockwise from the top, with the body stationary", () => {
  const { container, rerender } = render(<PetArt look={look} action="idle" phase={0} />)
  const svg = container.querySelector("svg")!
  const body = svg.querySelector('[data-pet-part="body"]')!.getAttribute("transform")
  const targets = Array.from({ length: 16 }, (_, gaze) => {
    rerender(<PetArt look={look} action="idle" phase={0} gaze={gaze} />)
    expect(svg.querySelector('[data-pet-part="body"]')?.getAttribute("transform")).toEqual(body)
    return svg.querySelector('[data-pet-part="gaze"]')!.getAttribute("transform")
  })
  expect(new Set(targets).size).toBe(16)
  expect(targets[0]).toBe("translate(0 -1.4)")
  expect(targets[4]).toBe("translate(2.2 0)")
  expect(targets[8]).toBe("translate(0 1.4)")
  expect(targets[12]).toBe("translate(-2.2 0)")
})

it.each(actions)("draws repeatable %s frames at the requested phase, with no clock", (action) => {
  const pet = (phase: number) => <PetArt look={look} action={action} phase={phase} />
  const { container, rerender } = render(pet(0))
  const start = container.innerHTML
  rerender(pet(0.34))
  expect(container.innerHTML).not.toEqual(start)
  expect(container.innerHTML).not.toMatch(/undefined|NaN|Infinity/)
  rerender(pet(0))
  expect(container.innerHTML).toEqual(start)
})

it("flips the entire walk around the vertical centre line", () => {
  const { container } = render(<PetArt look={look} action="walk" phase={0.25} mirrored />)
  expect(
    container.querySelector(
      'svg > g[transform="translate(100 0) scale(-1 1)"] [data-joint="footR"]'
    )
  ).toBeInTheDocument()
})

it("swaps in an enamel egg and restores the selected hat at hatching", () => {
  const { container, rerender } = render(<PetArt look={look} action="egg" phase={0.2} />)
  expect(container.querySelector('[data-pet-part="egg"]')).toBeInTheDocument()
  expect(container.querySelector("[data-hat]")).toBeNull()
  rerender(<PetArt look={look} action="hatch" phase={0.5} />)
  expect(container.querySelector('[data-pet-part="egg"]')).toBeNull()
  expect(container.querySelector('[data-hat="wizard"]')).toBeInTheDocument()
})
