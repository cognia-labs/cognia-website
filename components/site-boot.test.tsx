import { act, fireEvent, render, screen } from "@testing-library/react"
import { useLinkStatus } from "next/link"
import { en } from "@web/content/en"
import { SiteBoot, RouteSignal } from "./site-boot"

jest.mock("next/link", () => ({ useLinkStatus: jest.fn() }))

function renderIntro() {
  const { container } = render(
    <>
      <SiteBoot brand={en.nav.brand} loading={en.nav.loading} />
      <main id="main">
        <div data-art="workbench">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src="/artwork/workbench.webp" loading="eager" />
        </div>
      </main>
    </>
  )
  const art = screen.getByRole("main").querySelector("img")!
  Object.defineProperty(art, "complete", { value: false })
  return { stage: container.querySelector(".site-boot")!, art }
}

describe("SiteBoot", () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it.each(["load", "error"])("finishes when the opening art reports %s", (event) => {
    const { stage, art } = renderIntro()
    expect(screen.getByRole("status")).toHaveTextContent(en.nav.loading)
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    expect(stage).toHaveAttribute("data-phase", "scanning")
    fireEvent(art, new Event(event))
    expect(stage).toHaveAttribute("data-phase", "leaving")
    fireEvent.animationEnd(stage.querySelector(".boot-core")!)
    expect(stage).toBeInTheDocument()
    fireEvent.animationEnd(stage)
    expect(stage).not.toBeInTheDocument()
    expect(screen.getByRole("main")).toBeInTheDocument()
  })

  it("leaves even when the artwork request stalls", () => {
    const { stage } = renderIntro()
    act(() => {
      jest.advanceTimersByTime(2000)
    })
    expect(stage).toHaveAttribute("data-phase", "leaving")
  })

  it("can be dismissed without stealing focus or restarting on a late response", () => {
    const { stage, art } = renderIntro()
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    fireEvent.keyDown(window, { key: "Tab" })
    fireEvent.load(art)
    act(() => {
      jest.runOnlyPendingTimers()
    })
    expect(stage).not.toBeInTheDocument()
    expect(screen.queryByRole("status")).toBeNull()
  })

  it("shows the page change signal outside the link only while a route is pending", () => {
    const status = jest.mocked(useLinkStatus)
    status.mockReturnValue({ pending: true })
    const { container, rerender } = render(<RouteSignal />)
    expect(container).toBeEmptyDOMElement()
    expect(document.body.querySelector(".route-signal")).toHaveAttribute("aria-hidden", "true")
    status.mockReturnValue({ pending: false })
    rerender(<RouteSignal />)
    expect(document.body.querySelector(".route-signal")).toBeNull()
  })
})
