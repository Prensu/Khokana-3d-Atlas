import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
})
try {
  const { rider } = await server.ssrLoadModule('/src/ride/motion.ts')
  const data = JSON.parse(readFileSync('public/roads/region.json', 'utf8'))
  const b = rider(data)
  const yaw = b.yaw
  b.keys.add('KeyD')
  b.step(0.2)
  assert(b.yaw > yaw && b.travel === 0)
  b.reset()
  b.keys.add('ArrowUp')
  for (let i = 0; i < 150; i++) b.step(0.1)
  assert(b.hit && b.speed === 0 && b.travel > 20)
  b.keys.clear()
  b.keys.add('KeyS')
  b.step(0.25)
  assert(b.speed < 0 && !b.hit)
  b.keys.add('Space')
  b.step(0.3)
  assert.equal(b.speed, 0)
  for (let i = 1; i < data.stops.length; i++) {
    b.reset()
    b.select(i)
    b.assist = true
    b.step(0.1)
    assert.equal(b.travel, 0)
    b.keys.add('KeyW')
    const distance = b.path().distance
    for (let k = 0; k < 6000 && b.path().distance > 7; k++) b.step(0.1)
    assert(b.path().distance < 8 && !b.hit)
    assert(Math.abs(b.travel - distance) < distance * 0.05)
    b.select(0)
    b.keys.add('KeyW')
    for (let k = 0; k < 6000 && b.path().distance > 7; k++) b.step(0.1)
    console.log(
      data.stops[i][0],
      Math.round(distance),
      'm, remaining on return',
      b.path().distance,
    )
    assert(b.path().distance < 8 && !b.hit)
  }
} finally {
  await server.close()
}
