"use client"

import { memo, useEffect, useRef, useState, type CSSProperties } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import {
  ArrowDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  LoaderCircle,
  RotateCcw,
} from "lucide-react"
import type { PetsCopy } from "@web/content/pets"
import { useReducedMotion } from "@web/hooks/use-reduced-motion"
import { HatArt, PetArt } from "./art"
import { Landscape, Habitat } from "./landscape"
import { Frame, PetPlayer } from "./pet-player"
import { loadNia, niaZip, type NiaSource } from "./nia-art"
import {
  species,
  actions,
  hats,
  outfits,
  niaActions,
  portraits,
  swatches,
  defaultLook,
  type Action,
  type PetId,
  type DownloadFrame,
  type Species,
} from "./model"
import s from "./pet-studio.module.css"

const lineup = [...species, "nia"] as const
type Look = DownloadFrame["look"]
const swatchNames = Object.keys(swatches) as (keyof typeof swatches)[]
const number = (id: PetId) => String(lineup.indexOf(id) + 1).padStart(2, "0")

const Portrait = memo(function Portrait({ id, look }: { id: Species; look?: Look }) {
  const hue = look?.hue ?? portraits[id][0]
  return (
    <span className={s.portrait} style={{ color: `oklch(.62 .155 ${hue})` }}>
      <Habitat terrain={portraits[id][1]} />
      <PetArt
        action="idle"
        phase={0.25}
        look={{ species: id, hat: look?.hat ?? "none", outfit: look?.outfit, hue }}
      />
    </span>
  )
})

type Format = "png" | "zip" | "svg"

async function save(format: Format, frame: DownloadFrame, name: string, source?: NiaSource) {
  const { createPetDownload } = await import("@web/lib/pets/download")
  // A separate render root keeps the live player untouched while building the 73 frames.
  const container = document.createElement("div")
  const root = createRoot(container)
  try {
    const render = (pose: DownloadFrame) => {
      flushSync(() => root.render(<Frame {...pose} source={source} />))
      return new XMLSerializer().serializeToString(container.firstElementChild!)
    }
    const { blob, filename } = await createPetDownload(format, frame, render, name)
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.href = url
    link.download = filename
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  } finally {
    root.unmount()
  }
}

export function PetStudio({ copy }: { copy: PetsCopy }) {
  const [id, setId] = useState<PetId>("fox")
  const [looks, setLooks] = useState<Partial<Record<PetId, Look>>>({})
  const [action, setAction] = useState<Action>("wave")
  const [play, setPlay] = useState<boolean>()
  const [busy, setBusy] = useState<Format>()
  const [failed, setFailed] = useState(false)
  const [source, setSource] = useState<NiaSource>()
  const [loadError, setLoadError] = useState(false)
  const reduced = useReducedMotion()
  const playing = play ?? !reduced
  const frame = useRef<DownloadFrame>(null)
  const stage = useRef<HTMLDivElement>(null)
  const look: Look = looks[id] ?? defaultLook(id)
  const outfit = look.outfit ?? "classic"
  const nia = id === "nia"
  const available: readonly Action[] = nia ? niaActions : actions
  const name = copy.names[id]
  const palette = portraits[id][0]
  const cannotSave = !!busy || (nia && !source)

  useEffect(() => {
    if (!nia || source || loadError) return
    const controller = new AbortController()
    loadNia(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSource(() => data)
      },
      () => {
        if (!controller.signal.aborted) setLoadError(true)
      }
    )
    return () => controller.abort()
  }, [nia, source, loadError])

  function choose(next: PetId, scroll = false) {
    const options: readonly Action[] = next === "nia" ? niaActions : actions
    if (!options.includes(action)) setAction("wave")
    setId(next)
    setFailed(false)
    if (scroll) {
      stage.current?.focus({ preventScroll: true })
      stage.current?.scrollIntoView({ block: "start" })
    }
  }
  function update(changes: Partial<Pick<Look, "hat" | "hue" | "outfit">>) {
    if ((changes.hat || changes.outfit) && action === "egg") setAction("wave")
    setLooks({ ...looks, [id]: { ...look, ...changes } })
  }
  function step(delta: number) {
    choose(lineup[(lineup.indexOf(id) + delta + lineup.length) % lineup.length])
  }
  async function download(format: Format) {
    if (!frame.current || cannotSave) return
    setBusy(format)
    setFailed(false)
    try {
      await save(format, frame.current, name, source)
    } catch {
      setFailed(true)
    } finally {
      setBusy(undefined)
    }
  }
  return (
    <div className={s.gallery}>
      <header className={s.header}>
        <div>
          <p className={s.eyebrow}>{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
        </div>
        <p className={s.intro}>{copy.intro}</p>
        <div className={s.links}>
          <button
            type="button"
            onClick={() => choose("nia")}
            aria-pressed={nia}
            aria-label={copy.official}
          >
            <span className={s.nia} aria-hidden />
            {copy.official}
          </button>
          <a href="#collection">
            {copy.roster}
            <ArrowDown aria-hidden />
          </a>
        </div>
      </header>
      <div className={s.studio}>
        <div className={s.stage} ref={stage} tabIndex={-1} data-running={playing}>
          <Landscape terrain={portraits[id][1]} />
          <div className={s.caption}>
            <span>
              {number(id)} / {lineup.length}
            </span>
            <h2 aria-live="polite">{name}</h2>
          </div>
          <button
            type="button"
            className={s.prev}
            aria-label={copy.previous}
            onClick={() => step(-1)}
          >
            <ChevronLeft aria-hidden />
          </button>
          <button type="button" className={s.next} aria-label={copy.next} onClick={() => step(1)}>
            <ChevronRight aria-hidden />
          </button>
          {nia && !source ? (
            <div className={s.loading} role="status">
              {loadError ? (
                <>
                  {copy.niaError}
                  <button type="button" onClick={() => setLoadError(false)}>
                    {copy.retry}
                  </button>
                </>
              ) : (
                <>
                  <LoaderCircle aria-hidden className={s.spinner} />
                  {copy.preparing}
                </>
              )}
            </div>
          ) : (
            <PetPlayer
              key={id + action}
              ref={frame}
              copy={copy}
              source={source}
              playing={playing}
              setPlaying={setPlay}
              look={look}
              action={action}
            />
          )}
        </div>
        <div className={s.panel}>
          <div>
            <div className={s.legend}>
              <h3>{copy.action}</h3>
              <button
                type="button"
                onClick={() => setLooks({ ...looks, [id]: defaultLook(id) })}
                disabled={outfit === "classic" && look.hat === "none" && palette === look.hue}
              >
                <RotateCcw aria-hidden />
                {copy.reset}
              </button>
            </div>
            <div role="group" aria-label={copy.action} className={s.motions} data-nia={nia}>
              {available.map((pose) => (
                <button
                  key={pose}
                  type="button"
                  onClick={() => setAction(pose)}
                  aria-pressed={pose === action}
                >
                  {copy.actions[pose]}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label={copy.hat}>
            <div className={s.legend}>
              <h3>{copy.hat}</h3>
              <span>{copy.hats[look.hat]}</span>
            </div>
            <div className={s.hats}>
              {hats.map((hat) => (
                <button
                  key={hat}
                  type="button"
                  title={copy.hats[hat]}
                  aria-label={copy.hats[hat]}
                  onClick={() => update({ hat })}
                  aria-pressed={hat === look.hat}
                >
                  <HatArt hat={hat} hue={look.hue} />
                </button>
              ))}
            </div>
          </div>
          <div className={s.outfits} role="group" aria-label={copy.outfit}>
            <h3>{copy.outfit}</h3>
            {outfits.map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={outfit === item}
                onClick={() => update({ outfit: item })}
              >
                {copy.outfits[item]}
              </button>
            ))}
          </div>
          <div role="group" aria-label={copy.color}>
            <div className={s.legend}>
              <h3>{copy.color}</h3>
              <span>{look.hue}°</span>
            </div>
            <div className={s.colors}>
              <button
                type="button"
                aria-pressed={palette === look.hue}
                onClick={() => update({ hue: palette })}
              >
                {copy.original}
              </button>
              {swatchNames.map((key) => (
                <button
                  type="button"
                  key={key}
                  title={copy.colors[key]}
                  aria-label={copy.colors[key]}
                  onClick={() => update({ hue: swatches[key] })}
                  aria-pressed={swatches[key] === look.hue}
                  style={{ "--tone": swatches[key] } as CSSProperties}
                >
                  <span>{swatches[key] === look.hue && <Check aria-hidden />}</span>
                </button>
              ))}
            </div>
            <input
              type="range"
              className={s.rainbow}
              aria-label={copy.custom}
              aria-valuetext={look.hue + "°"}
              min={0}
              max={359}
              value={look.hue}
              onChange={(e) => update({ hue: e.currentTarget.valueAsNumber })}
            />
          </div>
          <div className={s.save}>
            <div className={s.files} aria-busy={!!busy}>
              <button type="button" disabled={cannotSave} onClick={() => download("zip")}>
                {busy === "zip" ? (
                  <LoaderCircle className={s.spinner} aria-hidden />
                ) : (
                  <Download aria-hidden />
                )}
                {busy === "zip" ? copy.preparing : copy.download}
                <span>ZIP</span>
              </button>
              {(["png", "svg"] as const).map((format) => (
                <button
                  key={format}
                  type="button"
                  disabled={cannotSave}
                  aria-label={copy.still + " " + format.toUpperCase()}
                  title={copy.still}
                  onClick={() => download(format)}
                >
                  {busy === format ? (
                    <LoaderCircle className={s.spinner} aria-hidden />
                  ) : (
                    format.toUpperCase()
                  )}
                </button>
              ))}
            </div>
            {failed && <p role="alert">{copy.failed}</p>}
            <p>{copy.instructions}</p>
            {nia && (
              <a href={niaZip} download>
                {copy.niaOriginal}
                <Download aria-hidden />
              </a>
            )}
          </div>
        </div>
      </div>
      <section id="collection" className={s.collection} role="group" aria-label={copy.roster}>
        <div className={s.links}>
          <h2>
            {copy.roster}
            <span>{lineup.length}</span>
          </h2>
          <button
            type="button"
            onClick={() => choose("nia", true)}
            aria-pressed={nia}
            aria-label={copy.names.nia}
          >
            <span className={s.nia} aria-hidden />
            {copy.names.nia}
          </button>
        </div>
        <div className={s.roster}>
          {species.map((pet) => (
            <button
              type="button"
              key={pet}
              aria-pressed={pet === id}
              onClick={() => choose(pet, true)}
              aria-label={copy.names[pet]}
            >
              <Portrait id={pet} look={looks[pet]} />
              <span>
                <small aria-hidden>{number(pet)}</small>
                {copy.names[pet]}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
