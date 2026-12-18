import { actions, hats, species, defaultLook, niaActions } from "./model"
it("keeps the collection complete and gives each pet its own starting palette", () => {
  expect(new Set(species).size).toBe(18)
  expect(new Set(actions).size).toBe(18)
  expect(new Set(hats).size).toBe(8)
  expect(new Set(species.map((id) => defaultLook(id).hue)).size).toBe(18)
  expect(defaultLook("cat")).toEqual({ species: "cat", hat: "none", hue: 35 })
  expect(niaActions).toEqual(expect.arrayContaining(["walk", "sleeping", "working", "review"]))
})
