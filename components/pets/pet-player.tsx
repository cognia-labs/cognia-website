"use client"

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react"
import { Pause, Play } from "lucide-react"
import type { PetsCopy } from "@web/content/pets"
import { PetArt } from "./art"
import { NiaArt, type NiaSource } from "./nia-art"
import { periods, type DownloadFrame } from "./model"
import s from "./pet-studio.module.css"

export function Frame({ look, source, ...pose }: DownloadFrame & { source?: NiaSource }) {
  if (look.species === "nia")
    return source ? <NiaArt {...pose} look={look} source={source} /> : null
  return <PetArt {...pose} look={{ ...look, species: look.species }} />
}

interface PlayerProps extends Pick<DownloadFrame, "look" | "action"> {
  copy: PetsCopy
  ref: Ref<DownloadFrame>
  playing: boolean
  setPlaying: (on: boolean) => void
  source?: NiaSource
}

// Keep the clock local to a single animal. No frames run in the collection below.
export function PetPlayer({ look, action, source, ref, copy, playing, setPlaying }: PlayerProps) {
  const [phase, setPhase] = useState(0.35)
  const visible = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => ({ look, action, phase }), [look, action, phase])
  useEffect(() => {
    const node = visible.current
    if (!playing || !node) return
    let id = 0
    let previous = 0
    const tick = (time: number) => {
      const elapsed = time - previous
      if (!previous || elapsed > 200) previous = time
      else if (elapsed >= 1000 / 60 - 1) {
        previous = time
        setPhase((old) => (old + elapsed / periods[action]) % 1)
      }
      id = requestAnimationFrame(tick)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(id)
      if (entry.isIntersecting) {
        previous = 0
        id = requestAnimationFrame(tick)
      }
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
    }
  }, [action, playing])

  const label = copy.actions[action]
  return (
    <>
      <div
        ref={visible}
        className={s.character}
        role="img"
        aria-label={copy.names[look.species] + " · " + label}
        data-pet-preview=""
        data-phase={phase}
      >
        <Frame look={look} action={action} phase={phase} source={source} />
      </div>
      <div className={s.playback}>
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? copy.pause : copy.play}
        >
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <input
          type="range"
          aria-label={copy.action + " · " + label}
          min={0}
          max={999}
          value={Math.floor(phase * 1000)}
          onChange={(e) => {
            setPlaying(false)
            setPhase(e.currentTarget.valueAsNumber / 1000)
          }}
        />
        <span>{label}</span>
      </div>
    </>
  )
}
