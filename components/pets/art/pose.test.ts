import { actions, niaActions, species } from "../model"
import { poseAt } from "./pose"

it("loops every pose seamlessly, with a single spin for evolution", () => {
  for (const kind of species) {
    for (const action of [...actions, ...niaActions]) {
      const start = poseAt(kind, action, 0)
      const end = poseAt(kind, action, 1)
      expect(end.transform.replace("rotate(360)", "rotate(0)")).toBe(start.transform)
      expect(end.shadow).toBe(start.shadow)
    }
  }
})

it("blinks while breathing and opens wide when lifted", () => {
  const blink = poseAt("ghost", "idle", 0.83)
  expect(blink.blink).toBe(0.08)
  const held = poseAt("ghost", "held", 0.83)
  expect(held.eyes).toBe("wide")
  expect(held.blink).toBe(1)
  expect(held.shadow).toBeLessThan(blink.shadow)
})

it("uses two weight transfers and a bigger hop for a rabbit than a turtle", () => {
  const start = poseAt("rabbit", "walk", 0)
  const hop = poseAt("rabbit", "walk", 0.25)
  expect(hop.shadow).toBeLessThan(poseAt("turtle", "walk", 0.25).shadow)
  expect(hop).toEqual(poseAt("rabbit", "walk", 0.75))
  expect(start).toEqual(poseAt("rabbit", "walk", 0.5))
})
