import { render, fireEvent, screen } from "@testing-library/react"
import { zh } from "@web/content/zh"
import { PetStudio } from "./pet-studio"

jest.mock("@web/hooks/use-reduced-motion", () => ({ useReducedMotion: () => true }))
it("holds still by default, allows playback and stepping through each companion", () => {
  render(<PetStudio copy={zh.pets} />)
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }))
  click("播放")
  click("暂停")
  click("下一只")
  expect(screen.getByRole("img")).toHaveAccessibleName(/^龙 · /)
  click("上一只")
  expect(screen.getByRole("img")).toHaveAccessibleName(/^狐狸 · /)
  click("星愿蛋")
  expect(screen.getByRole("img").querySelector('[data-pet-part="egg"]')).toBeInTheDocument()
  click("皇冠")
  expect(screen.getByRole("img").querySelector('[data-hat="crown"]')).toBeInTheDocument()
})
