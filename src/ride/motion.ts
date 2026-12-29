import type { Point } from '../world/data'
import { ahead, gap, heading, roads, wrap, type Region } from './network'

export function rider(data: Region) {
  const network = roads(data)
  const home = data.points[data.stops[0][1]]
  let route = network.navigate(data.stops[1][1])
  const keys = new Set<string>()
  const bike = {
    p: home,
    yaw: 0,
    speed: 0,
    lean: 0,
    travel: 0,
    hit: false,
    assist: false,
    goal: 1,
    keys,
    network,
    select,
    stop,
    step,
    reset,
    path: () => route(bike.p),
  }
  function stop() {
    keys.clear()
    bike.speed = 0
    bike.lean = 0
    bike.hit = false
  }
  function select(index: number) {
    stop()
    bike.goal = index
    route = network.navigate(data.stops[index][1])
    if (gap(bike.p, home) < 1)
      bike.yaw = heading(home, ahead(route(home).line, 7))
  }
  function reset() {
    stop()
    bike.p = home
    bike.travel = 0
    select(bike.goal || 1)
  }
  function step(dt: number) {
    const held = (a: string, b: string) => keys.has(a) || keys.has(b)
    const gas = held('KeyW', 'ArrowUp'),
      reverse = held('KeyS', 'ArrowDown')
    const turn =
      Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft'))
    const brake = keys.has('Space') || (gas && reverse)
    const count = Math.ceil(dt * 90)
    for (let k = 0; k < count; k++) {
      const h = dt / count
      let steering = turn,
        limit = 16 - 6 * Math.abs(turn)
      if (bike.assist && gas && !turn && !brake) {
        const { distance, line } = route(bike.p)
        const angle = wrap(
          heading(
            bike.p,
            ahead(line, Math.min(5, 2 + Math.abs(bike.speed) * 0.2)),
          ) - bike.yaw,
        )
        steering = Math.max(-1, Math.min(1, angle * 4))
        const bend = Math.abs(wrap(heading(bike.p, ahead(line, 13)) - bike.yaw))
        limit =
          distance < 6 || Math.abs(angle) > 0.8
            ? 0
            : Math.max(
                2,
                Math.min(
                  14,
                  14 - bend * 24,
                  14 - Math.abs(angle) * 36,
                  distance - 4,
                ),
              )
      }
      const target = brake ? 0 : gas ? limit : reverse ? -3 : 0
      const rate =
        brake || target * bike.speed < 0
          ? 15
          : Math.abs(target) < Math.abs(bike.speed)
            ? gas
              ? 12
              : 4
            : 6
      bike.speed +=
        Math.sign(target - bike.speed) *
        Math.min(rate * h, Math.abs(target - bike.speed))
      bike.yaw +=
        ((steering * h * 2.2) / (1 + 0.075 * Math.abs(bike.speed))) *
        (bike.speed < 0 ? -1 : 1)
      bike.lean +=
        (steering * bike.speed * 0.025 - bike.lean) * (1 - Math.exp(-7 * h))
      const d = bike.speed * h
      if (!d) continue
      const p: Point = [
        bike.p[0] + Math.sin(bike.yaw) * d,
        bike.p[1] + Math.cos(bike.yaw) * d,
      ]
      const { edge, distance } = network.nearest(p)
      bike.hit = distance > edge.w / 2 - 0.35 || !network.clear(p)
      if (bike.hit) bike.speed = 0
      else {
        bike.p = p
        bike.travel += Math.abs(d)
      }
    }
  }
  reset()
  return bike
}
export type Bike = ReturnType<typeof rider>
