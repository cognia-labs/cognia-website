"use client"

import { useLinkStatus } from "next/link"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { BrandMark } from "./brand-mark"

/** Portalling keeps the scan out of clipped menus and transformed sections. */
export function RouteSignal() {
  const { pending } = useLinkStatus()
  return pending ? createPortal(<span aria-hidden className="route-signal" />, document.body) : null
}

/** The layout persists across client navigations, so this runs once per document. */
export function SiteBoot({ brand, loading }: { brand: string; loading: string }) {
  const [phase, setPhase] = useState<"scanning" | "leaving" | "done">("scanning")
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (phase !== "scanning") return
    const skip = () => setPhase("done")
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const events = new AbortController()
    const options = { signal: events.signal }
    motion.addEventListener("change", skip, options)
    window.addEventListener("keydown", skip, options)
    window.addEventListener("focusin", skip, options)
    window.addEventListener("scroll", skip, options)
    document.addEventListener("visibilitychange", skip, options)

    // The stylesheet also times out on its own if hydration never completes.
    const art = document.querySelector<HTMLImageElement>('#main [data-art] img[loading="eager"]')
    const leave = () => setPhase("leaving")
    const deadline = window.setTimeout(leave, 2000)
    const timer = window.setTimeout(() => {
      if (!art || art.complete) leave()
      else {
        art.addEventListener("load", leave, options)
        art.addEventListener("error", leave, options)
      }
    }, 820)

    if (
      motion.matches ||
      document.hidden ||
      !document.getElementById("main") ||
      stage.current?.checkVisibility?.({ visibilityProperty: true }) === false
    ) {
      skip()
    }

    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(deadline)
      events.abort()
      motion.removeEventListener("change", skip)
    }
  }, [phase])

  if (phase === "done") return null
  return (
    <div
      ref={stage}
      className="site-boot"
      data-phase={phase}
      onPointerDown={() => setPhase("done")}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setPhase("done")
      }}
    >
      <div className="boot-core" aria-hidden>
        <div className="boot-traces" />
        <svg
          viewBox="-400 -120 800 240"
          className="boot-ecliptic"
          fill="none"
          stroke="currentColor"
        >
          <ellipse rx="376" ry="70" opacity=".22" />
          <ellipse rx="355" ry="64" opacity=".4" strokeDasharray="1 8" />
          <path d="M-273-48a376 70 0 0 0-97 36M273 48a376 70 0 0 0 97-36" />
          <g fill="white" stroke="none">
            <path d="M-273-58l1.5 8.5 8.5 1.5-8.5 1.5-1.5 8.5-1.5-8.5-8.5-1.5 8.5-1.5z" />
            <circle cx="273" cy="48" r="2.4" />
          </g>
        </svg>
        <svg viewBox="-160 -160 320 320" fill="none" stroke="currentColor" className="boot-dial">
          <circle r="151" opacity=".25" strokeDasharray="1 9" pathLength="480" />
          <circle r="135" opacity=".25" />
          <circle
            r="119"
            opacity=".6"
            strokeWidth="5"
            pathLength="360"
            strokeDasharray=".45 2.55"
          />
          <path d="M0-155v13m0 284v13M-155 0h13m284 0h13" />
          <path d="M-5-137h10l-5 6zm0 274h10l-5-6z" fill="currentColor" stroke="none" />
          <g className="boot-orbit">
            <circle
              r="135"
              strokeWidth="2"
              pathLength="360"
              strokeDasharray="34 5 2 139"
              strokeDashoffset="-28"
            />
            <circle
              r="108"
              opacity=".48"
              strokeWidth="2"
              pathLength="360"
              strokeDasharray="73 17"
            />
            <circle cx="135" r="3" fill="white" />
            <circle cx="-135" r="3" fill="white" />
          </g>
          <g className="boot-rotor">
            <circle
              r="100"
              stroke="#b5acff"
              opacity=".6"
              pathLength="360"
              strokeDasharray="20 4 4 92"
            />
            <circle r="91" strokeWidth="5" pathLength="360" strokeDasharray="46 5 4 5 1 59" />
            <circle r="84" opacity=".75" />
          </g>
        </svg>
        <BrandMark size={144} className="boot-portrait" />
        <div className="boot-scan" />
      </div>
      <div className="boot-title">{brand}</div>
      <div className="boot-status" role="status">
        <span className="loading-signal">{loading}</span>
      </div>
    </div>
  )
}
