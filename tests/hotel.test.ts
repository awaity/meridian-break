import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hotel, position, size, vaultIndex, contracts } from '../src/game/hotel.ts'
for (const [level, contract] of contracts.entries())
  test(`recover every target: ${contract.name}`, () => {
    const h = new Hotel(level)
    assert.equal(h.collect(0), false)
    for (const id of contract.targets) {
      assert.equal(h.target, id)
      const { x, y, z } = position(id)
      h.hit(x, y, z)
      assert.ok(h.open)
      assert.equal(h.collect(contract.range + 1), false)
      assert.ok(h.collect(contract.range))
    }
    assert.ok(h.complete)
    assert.equal(h.collect(0), false)
  })
test('localized impacts, load propagation and safe release', () => {
  const hotel = new Hotel()
  assert.deepEqual(hotel.hit(50, 0, 50), [])
  const chunks = hotel.hit(5, 2, 4)
  assert.ok(chunks.length > 6 && chunks.length < size)
  assert.equal(hotel.active.size, size - chunks.length)
  assert.equal(new Set(chunks).size, chunks.length)
  assert.ok(chunks.includes(size - 1))
  assert.ok(!hotel.open)
  hotel.hit(1, 2, 5)
  assert.ok(hotel.open)
})
test('top floor can be opened without destroying the street', () => {
  const h = new Hotel()
  const { x, y, z } = position(vaultIndex)
  h.hit(x, y, z)
  assert.ok(h.open && h.active.has(1) && !h.active.has(vaultIndex))
})
