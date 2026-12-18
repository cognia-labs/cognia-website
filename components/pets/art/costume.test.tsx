import { render } from "@testing-library/react"
import { PetArt } from "./index"
import { NiaArt } from "../nia-art"
import { species, defaultLook } from "../model"

it.each(["bow", "scarf", "cape"] as const)(
  "fits a %s under each face and leaves headwear intact",
  (outfit) => {
    const { container } = render(
      <>
        {species.map((id) => (
          <PetArt
            key={id}
            look={{ ...defaultLook(id), hat: "crown", outfit }}
            action="walk"
            phase={0.55}
          />
        ))}
        <NiaArt
          source={String}
          look={{ ...defaultLook("nia"), hat: "crown", outfit }}
          action="review"
          phase={0.25}
        />
      </>
    )
    expect(container.querySelectorAll('[data-hat="crown"]')).toHaveLength(19)
    expect(container.querySelectorAll('[data-outfit="' + outfit + '"]')).toHaveLength(19)
    expect(container.innerHTML).not.toMatch(/NaN|undefined/)
    const snail = container.querySelector('[data-species="snail"] [data-outfit]')
    expect(snail?.getAttribute("transform")).toContain("translate(68 ")
  }
)

it("replaces the fox's red scarf and restores it with the classic outfit", () => {
  const look = defaultLook("fox")
  const { container, rerender } = render(
    <PetArt look={{ ...look, outfit: "cape" }} action="wave" phase={0.35} />
  )
  expect(container.querySelector('[fill="#e44c5a"]')).toBeNull()
  rerender(<PetArt look={look} action="wave" phase={0.35} />)
  expect(container.querySelector('[fill="#e44c5a"]')).toBeInTheDocument()
})
