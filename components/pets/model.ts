export const species = [
  "duck",
  "cat",
  "rabbit",
  "owl",
  "penguin",
  "turtle",
  "fox",
  "dragon",
  "axolotl",
  "blob",
  "cactus",
  "mushroom",
  "capybara",
  "robot",
  "ghost",
  "octopus",
  "snail",
  "chonk",
] as const
export const outfits = ["classic", "bow", "scarf", "cape"] as const
export type Outfit = (typeof outfits)[number]
export const hats = [
  "none",
  "crown",
  "tophat",
  "propeller",
  "halo",
  "wizard",
  "beanie",
  "tinyduck",
] as const
export const actions = [
  "idle",
  "walk",
  "wave",
  "happy",
  "fed",
  "petted",
  "thinking",
  "climbing",
  "held",
  "land",
  "love",
  "sleeping",
  "egg",
  "hatch",
  "levelUp",
  "evolving",
  "surprised",
  "legend",
] as const
export const niaActions = [
  "idle",
  "walk",
  "wave",
  "happy",
  "sad",
  "waiting",
  "working",
  "review",
  "sleeping",
] as const
export type Species = (typeof species)[number]
export type PetId = Species | "nia"
export type Hat = (typeof hats)[number]
export type Action = (typeof actions)[number] | (typeof niaActions)[number]
export type Look = { species: Species; hat: Hat; outfit?: Outfit; hue: number }
export type ArtProps = {
  look: Look
  action: Action
  phase: number
  gaze?: number
  mirrored?: boolean
}
export type DownloadFrame = Omit<ArtProps, "look"> & {
  look: Omit<Look, "species"> & { species: PetId }
}

export const portraits = {
  duck: [78, "coast"],
  cat: [35, "grove"],
  rabbit: [356, "grove"],
  owl: [275, "sky"],
  penguin: [230, "coast"],
  turtle: [150, "coast"],
  fox: [50, "grove"],
  dragon: [180, "sky"],
  axolotl: [6, "coast"],
  blob: [219, "sky"],
  cactus: [139, "grove"],
  mushroom: [31, "grove"],
  capybara: [61, "coast"],
  robot: [245, "sky"],
  ghost: [292, "sky"],
  octopus: [8, "coast"],
  snail: [186, "grove"],
  chonk: [80, "grove"],
  nia: [275, "sky"],
} as const
export function defaultLook<T extends PetId>(id: T) {
  return { species: id, hat: "none" as Hat, hue: portraits[id][0] as number }
}
export const swatches = {
  rose: 358,
  apricot: 45,
  honey: 83,
  lime: 128,
  mint: 170,
  lagoon: 213,
  iris: 267,
  orchid: 310,
} as const
export const periods: Record<Action, number> = {
  idle: 3200,
  walk: 880,
  wave: 1150,
  happy: 1100,
  fed: 1100,
  petted: 950,
  thinking: 1750,
  climbing: 1200,
  held: 1600,
  land: 920,
  love: 1400,
  sleeping: 4200,
  egg: 2300,
  hatch: 1500,
  levelUp: 1400,
  evolving: 1700,
  surprised: 1050,
  legend: 3000,
  sad: 2350,
  waiting: 1300,
  working: 1350,
  review: 1900,
}

export const atlasRows = [
  ["idle", 6],
  ["walk", 8],
  ["walk", 8],
  ["wave", 4],
  ["happy", 5],
  ["sad", 8],
  ["waiting", 6],
  ["working", 6],
  ["review", 6],
] as const
