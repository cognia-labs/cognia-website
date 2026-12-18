import { fireEvent, render, screen, within } from "@testing-library/react"
import { getCopy } from "@web/content"
import { species, actions, hats } from "@web/components/pets/model"
import { PetsPage } from "./pets-page"

jest.mock("next-themes", () => ({ useTheme: () => ({ theme: "system", setTheme: jest.fn() }) }))

it.each(["zh", "en"] as const)(
  "lets visitors pose, dress, recolor and reset a pet in %s",
  (locale) => {
    const copy = getCopy(locale).pets
    render(<PetsPage locale={locale} />)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(copy.title)
    const group = (name: string) => within(screen.getByRole("group", { name }))
    const catalog = group(copy.roster)
    const poses = group(copy.action)
    const clothes = group(copy.outfit)
    const looks = group(copy.hat)
    const colors = group(copy.color)
    expect(catalog.getAllByRole("button")).toHaveLength(species.length + 1)
    for (const pet of [...species, "nia"] as const)
      expect(catalog.getByRole("button", { name: copy.names[pet] })).toBeVisible()
    expect(poses.getAllByRole("button")).toHaveLength(actions.length)
    expect(looks.getAllByRole("button")).toHaveLength(hats.length)
    const pick = (name: string) => fireEvent.click(catalog.getByRole("button", { name }))
    pick(copy.names.cat)
    fireEvent.click(poses.getByRole("button", { name: copy.actions.wave }))
    fireEvent.click(looks.getByRole("button", { name: copy.hats.wizard }))
    fireEvent.click(clothes.getByRole("button", { name: copy.outfits.cape }))
    fireEvent.click(colors.getByRole("button", { name: copy.colors.lagoon }))
    const stage = () =>
      screen.getByRole("img", { name: copy.names.cat + " · " + copy.actions.wave })
    expect(stage().querySelector('[data-outfit="cape"]')).toBeInTheDocument()
    expect(stage().querySelector('[data-hat="wizard"]')).toBeInTheDocument()
    expect(stage().querySelector('[fill="oklch(0.82 0.13 213)"]')).toBeInTheDocument()
    pick(copy.names.fox)
    expect(looks.getByRole("button", { pressed: true })).toHaveAccessibleName(copy.hats.none)
    pick(copy.names.cat)
    expect(looks.getByRole("button", { pressed: true })).toHaveAccessibleName(copy.hats.wizard)
    fireEvent.change(colors.getByRole("slider"), { target: { value: "90" } })
    expect(stage().querySelector('[fill="oklch(0.82 0.13 90)"]')).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: copy.reset }))
    expect(looks.getByRole("button", { pressed: true })).toHaveAccessibleName(copy.hats.none)
    expect(colors.getByRole("slider")).toHaveValue("35")
    expect(clothes.getByRole("button", { pressed: true })).toHaveAccessibleName(
      copy.outfits.classic
    )
  }
)
