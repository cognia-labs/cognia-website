import { fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { zh } from "@web/content/zh"
import { PetPlayer } from "./pet-player"
import { defaultLook, type DownloadFrame } from "./model"

it("scrubs the visible pose and exposes the same frame to downloads", () => {
  const ref = createRef<DownloadFrame>()
  const pause = jest.fn()
  render(
    <PetPlayer
      ref={ref}
      copy={zh.pets}
      action="wave"
      look={defaultLook("cat")}
      playing={false}
      setPlaying={pause}
    />
  )
  fireEvent.change(screen.getByRole("slider"), { target: { value: "750" } })
  expect(pause).toHaveBeenCalledWith(false)
  expect(ref.current).toMatchObject({ action: "wave", phase: 0.75, look: { species: "cat" } })
})
