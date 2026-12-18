import { render } from "@testing-library/react"
import { Accents } from "./accents"

it.each([
  ["love", "heart", 3],
  ["petted", "heart", 2],
  ["legend", "mote", 5],
  ["sleeping", "zzz", 2],
  ["fed", "crumb", 3],
  ["surprised", "exclaim", 1],
  ["land", "dust", 4],
  ["levelUp", "levelup-ring", 2],
  ["hatch", "sparkle", 3],
  ["evolving", "sparkle", 5],
] as const)("animates the hand-drawn accents for %s alongside its body", (action, part, n) => {
  const { container, rerender } = render(
    <svg>
      <Accents action={action} phase={0.35} />
    </svg>
  )
  const elements = container.querySelectorAll(`[data-pet-vfx="${part}"]`)
  expect(elements).toHaveLength(n)
  const frame = container.innerHTML
  rerender(
    <svg>
      <Accents action={action} phase={0.62} />
    </svg>
  )
  expect(container.innerHTML).not.toEqual(frame)
  rerender(
    <svg>
      <Accents action="idle" phase={0.62} />
    </svg>
  )
  expect(container.querySelector("svg")).toBeEmptyDOMElement()
})
