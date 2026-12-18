import { render } from "@testing-library/react"
import { NiaArt, niaCell } from "./nia-art"
import { defaultLook, atlasRows } from "./model"

const start = { look: defaultLook("nia"), action: "idle", phase: 0 } as const
it("keeps the original sprite directions and all 16 gaze cells in order", () => {
  atlasRows.forEach(([action, count], row) => {
    for (let i = 0; i < count; i++)
      expect(niaCell({ ...start, action, mirrored: row === 2, phase: i / count })).toBe(row * 8 + i)
  })
  for (let i = 0; i < 16; i++) expect(niaCell({ ...start, gaze: i })).toBe(72 + i)
  expect(niaCell({ ...start, action: "sleeping" })).toBe(6)
})
it("embeds just the requested frame and tints its blue details separately from the hat", () => {
  const { container, rerender } = render(
    <NiaArt {...start} source={(i) => "data:image/png;base64," + i} />
  )
  expect(container.querySelector("image")).toHaveAttribute("href", "data:image/png;base64,0")
  expect(container.querySelector("filter")).toBeNull()
  rerender(
    <NiaArt
      {...start}
      source={String}
      look={{ ...start.look, hue: 24, hat: "beanie" }}
      action="walk"
      mirrored
    />
  )
  expect(container.querySelector("image")).toHaveAttribute("href", "16")
  expect(container.querySelector("filter")).toBeInTheDocument()
  expect(container.querySelector("[data-hat=beanie]")).toBeInTheDocument()
})

it("adds a drifting star to the sleeping pose without moving the hat", () => {
  const pose = { ...start, action: "sleeping" as const, source: String }
  const { container, rerender } = render(<NiaArt {...pose} />)
  const frame = container.innerHTML
  rerender(<NiaArt {...pose} phase={0.65} />)
  expect(container.innerHTML).not.toBe(frame)
  expect(container.querySelector("image")).toHaveAttribute("href", "6")
})
