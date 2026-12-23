// East and north in metres from the atlas origin. The street views and
// local corrections guide these models, not the raw OSM comparison layer.
export type Site = { x: number; n: number; angle: number; w: number; d: number }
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
export const millSite: Site = { x: -37, n: -12.45, angle: -0.4, w: 3.3, d: 1.6 }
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
  southSite,
  shrineSite,
  millSite,
  museumSite,
].map((site) => ({
  ...site,
  c: Math.cos(site.angle),
  s: Math.sin(site.angle),
}))
export function onMonument(x: number, n: number) {
  return obstacles.some(({ x: a, n: b, c, s, w, d }) => {
    const dx = x - a,
      dn = n - b
    return (
      Math.abs(dx * c + dn * s) < w + 0.4 && Math.abs(dx * s - dn * c) < d + 0.4
    )
  })
}

export const shikali = { x: -1242, n: 860, radius: 150 }
export const distanceToShikali = (x: number, n: number) =>
  Math.hypot(x - shikali.x, n - shikali.n)
