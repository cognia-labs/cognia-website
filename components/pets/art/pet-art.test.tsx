import { render } from "@testing-library/react"
import { Joint, Movement, Pair, sample } from "./pet-art"
import { jointTracks } from "./joint-spec"

it("eases between authored keys and keeps both endpoints", () => {
  const steps = [0, 10, 0]
  expect([0, 0.125, 0.5, 0.75, 1].map((phase) => sample(steps, phase))).toEqual([
    0, 1.5625, 10, 5, 0,
  ])
  expect(sample([9], 0.5)).toBe(9)
})

it("moves the paired paws independently around their mirrored pivots", () => {
  const { container } = render(
    <svg>
      <Movement value={{ tracks: jointTracks("cat", "walk"), phase: 0.25 }}>
        <Pair part="foot" x={36} y={80}>
          <circle r={1} />
        </Pair>
        <Joint part="rotor" x={0} y={-15}>
          <path d="M-2 0h4" />
        </Joint>
      </Movement>
    </svg>
  )
  expect(container.querySelector('[data-joint="footL"]')).toHaveAttribute(
    "transform",
    "translate(40 76.5) rotate(-12) scale(1 1) translate(-36 -80)"
  )
  expect(container.querySelector('[data-joint="footR"]')).toHaveAttribute(
    "transform",
    "translate(60 81.8) rotate(6) scale(1 1) translate(-64 -80)"
  )
  expect(container.querySelector('[data-joint="rotor"]')).toHaveAttribute(
    "transform",
    expect.stringContaining("scale(0 1)")
  )
})
