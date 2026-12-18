import { render, screen, fireEvent } from "@testing-library/react"
import { en } from "@web/content/en"
import { NiaPreview } from "./nia-preview"

it("shows each labeled pose without downloading or navigating", () => {
  const copy = en.download.nia
  render(<NiaPreview copy={copy} />)
  expect(screen.queryByRole("link", { name: copy.gallery })).toBeNull()
  expect(screen.getByRole("button", { name: "Wave" })).toHaveAttribute("aria-pressed", "true")
  for (const [action, label] of Object.entries(copy.actions)) {
    fireEvent.click(screen.getByRole("button", { name: label }))
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent(label)
    const sprite = screen.getByRole("img", { name: label })
    expect(sprite).toHaveAttribute("data-pose", action)
    expect(sprite.closest("[data-scene]")).toHaveAttribute("data-scene", action)
    fireEvent.click(screen.getByRole("button", { name: label }))
    expect(screen.getByRole("img", { name: label })).not.toBe(sprite)
  }
})
