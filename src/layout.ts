// East and north in metres from the atlas origin. The street views and
// local corrections guide these models, not the raw OSM comparison layer.
export type Site = {
  x: number
  n: number
  angle: number
  w: number
  d: number
}
export const galleryWay = 359250126
export const gallerySite: Site = {
  x: -0.4,
  n: 20.1,
  angle: -0.49,
  w: 3.85,
  d: 2.8,
}
export const pondSite: Site = {
  x: 14.5,
  n: 16.65,
  angle: -0.56,
  w: 3.78,
  d: 1.93,
}
// Position and orientation are independent so moving the dhara preserves its facing.
export const dharaScale = 1.15
export const dharaSite: Site = {
  x: 21.09,
  n: 13.54,
  angle: pondSite.angle - Math.PI / 2,
  w: 2.12 * dharaScale,
  d: 0.79 * dharaScale,
}
export const southSite: Site = {
  x: 16.2,
  n: -10.7,
  angle: Math.PI - 0.44,
  w: 3.42,
  d: 1.78,
}
export const shrineSite: Site = {
  x: 9.55,
  n: -3.55,
  angle: 1.15,
  w: 1.81,
  d: 2.03,
}
export const millSite: Site = {
  x: -37,
  n: -12.45,
  angle: -0.4,
  w: 3.3,
  d: 1.6,
}
// Approximate reconstruction on the lane about 50 m north of Rudrayani.
// Way 359250129 supplies a footprint only. It is not a confirmed address.
export const museumSite = {
  way: 359250129,
  x: -0.65,
  n: 45.78,
  angle: 2.52,
  w: 7.6,
  d: 6.2,
}

const obstacles = [
  gallerySite,
  pondSite,
  dharaSite,
  southSite,
  shrineSite,
  millSite,
  museumSite,
].map((site) => ({
  ...site,
  c: Math.cos(site.angle),
  s: Math.sin(site.angle),
}))
export function onMonument(x: number, n: number, margin = 0.4) {
  return obstacles.some(({ x: a, n: b, c, s, w, d }) => {
    const dx = x - a,
      dn = n - b
    return (
      Math.abs(dx * c + dn * s) < w + margin && Math.abs(dx * s - dn * c) < d + margin
    )
  })
}

export const shikali = { x: -1242, n: 860, radius: 150 }
export const distanceToShikali = (x: number, n: number) =>
  Math.hypot(x - shikali.x, n - shikali.n)

// Local metres east and south of the shrine. Estimated from the supplied views.
export const grounds = {
  temple: [0, 0, 6.4, 4.8],
  shrine: [11, 7, 2.35, 2.35],
  hall: [19, 9, 11, 5],
  falcha: [-56, 10.4, 12, 4.6],
  chautara: [14, -4, 3.2],
  grove: [32, -22, 8.5],
} as const
// The worn path stays fixed in the field when the falcha moves.
export const westTrack = [-50, 3, -28, 9] as const
// Open side faces the southeast viewpoint in the supplied field screenshot.
export const falchaAngle = 1.21
export function onShikaliStructure(x: number, n: number) {
  const u = x - shikali.x,
    v = shikali.n - n
  return Object.values(grounds).some((site) => {
    const dx = u - site[0],
      dz = v - site[1]
    if (site.length === 3) return Math.hypot(dx, dz) < site[2] + 0.3
    const angle = site === grounds.falcha ? falchaAngle : 0
    const c = Math.cos(angle),
      s = Math.sin(angle)
    return (
      Math.abs(dx * c - dz * s) < site[2] / 2 + 0.35 &&
      Math.abs(dx * s + dz * c) < site[3] / 2 + 0.35
    )
  })
}
export const museumForecourt = new Set([
  452527051, 452527052, 452527053, 452533031, 452533032,
])
