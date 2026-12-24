import { createInitialState, InvalidActionError, MAX_CATCH_UP_TICKS } from '@forge/game'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createSession } from './session.ts'

const NOW = Date.UTC(2026, 11, 24, 12)
const HOUR = 3_600_000

beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function memoryStorage(content: string | null = null) {
  const storage = {
    content,
    writes: 0,
    read: async () => storage.content,
    write: async (_key: string, value: string) => {
      storage.content = value
      storage.writes += 1
    },
  }
  return storage
}

const saveFrom = (savedAt: number) => JSON.stringify({ savedAt, state: createInitialState(1) })

async function startSession(storage: Parameters<typeof createSession>[0]) {
  const session = createSession(storage)
  await session.start()
  return { ...session, tick: () => session.store.getState().game?.tick }
}

test('a first launch starts a game and saves it every 5 seconds', async () => {
  const storage = memoryStorage()
  const { store, tick } = await startSession(storage)
  expect(store.getState().status).toBe('playing')
  expect(tick()).toBe(0)
  await vi.advanceTimersByTimeAsync(4_999)
  expect(storage.writes).toBe(0)
  await vi.advanceTimersByTimeAsync(1)
  expect(tick()).toBe(5)
  expect(JSON.parse(storage.content ?? '')).toMatchObject({
    savedAt: NOW + 5_000,
    state: { tick: 5 },
  })
  await vi.advanceTimersByTimeAsync(10_000)
  expect(storage.writes).toBe(3)
})

test.each([
  ['one hour away', -HOUR, 3_600],
  ['three days away, capped to 24 h', -72 * HOUR, MAX_CATCH_UP_TICKS],
  ['a clock set back since the save', HOUR, 0],
])('%s', async (_, offset, ticks) => {
  const { tick } = await startSession(memoryStorage(saveFrom(NOW + offset)))
  expect(tick()).toBe(ticks)
  await vi.advanceTimersByTimeAsync(2_000)
  expect(tick()).toBe(ticks + 2)
})

test('time comes from the clock, not from the number of timer calls', async () => {
  const { tick } = await startSession(memoryStorage())
  // Onglet caché ou ordinateur en veille : l'horloge avance, pas les minuteurs.
  vi.setSystemTime(NOW + 10 * 60_000)
  await vi.advanceTimersByTimeAsync(1_000)
  expect(tick()).toBe(601)
})

test('waking up catches up without waiting for the timer', async () => {
  const { tick, wake } = await startSession(memoryStorage())
  vi.setSystemTime(NOW + HOUR)
  wake()
  expect(tick()).toBe(3_600)
})

test('closing and reopening the game loses no fraction of a second', async () => {
  const storage = memoryStorage()
  const first = await startSession(storage)
  vi.setSystemTime(NOW + 1_600)
  first.wake()
  first.save()
  vi.clearAllTimers()
  vi.setSystemTime(NOW + 2_000)
  expect((await startSession(storage)).tick()).toBe(2)
})

test('nothing is written before the save is loaded', async () => {
  const storage = memoryStorage()
  let finishLoading = (_content: string) => {}
  const loading = new Promise<string>((resolve) => {
    finishLoading = resolve
  })
  const session = createSession({ ...storage, read: () => loading })
  const started = session.start()
  await vi.advanceTimersByTimeAsync(60_000)
  session.wake()
  session.save()
  expect(storage.writes).toBe(0)
  expect(session.store.getState().status).toBe('loading')
  finishLoading(saveFrom(NOW))
  await started
  expect(session.store.getState().game?.tick).toBe(60)
})

test.each([
  ['truncated', '{"savedAt":17'],
  ['empty', 'null'],
  ['from a newer version', '{"savedAt":0,"state":{"schemaVersion":99}}'],
])('an unreadable save (%s) is reported and never overwritten', async (_, content) => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const storage = memoryStorage(content)
  const { store, save } = await startSession(storage)
  expect(store.getState().status).toBe('unreadable')
  await vi.advanceTimersByTimeAsync(60_000)
  save()
  expect(storage).toMatchObject({ content, writes: 0 })
})

test('a storage that cannot be read does not start a new game', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const storage = memoryStorage()
  const { store } = await startSession({
    ...storage,
    read: () => Promise.reject(new Error('denied')),
  })
  expect(store.getState().status).toBe('unreadable')
})

test('a failed save is reported until one succeeds', async () => {
  const storage = memoryStorage()
  let full = true
  const write = (key: string, value: string) =>
    full ? Promise.reject(new Error('quota')) : storage.write(key, value)
  const { store } = await startSession({ ...storage, write })
  await vi.advanceTimersByTimeAsync(5_000)
  expect(store.getState().saveFailed).toBe(true)
  full = false
  await vi.advanceTimersByTimeAsync(5_000)
  expect(store.getState().saveFailed).toBe(false)
})

test('an action applies to the present, not to the last timer', async () => {
  const { store, dispatch } = await startSession(memoryStorage())
  vi.setSystemTime(NOW + 10_000)
  dispatch({ type: 'mine', material: 'wood', clicks: 2 })
  const { game, lastAdvance } = store.getState()
  expect(game).toMatchObject({ tick: 10, materials: { wood: { stock: 0.8 } } })
  // Les 10 secondes et le clic restent distincts, pour que l'écran montre le clic aussitôt.
  expect(lastAdvance?.after).toMatchObject({ tick: 10, materials: { wood: { stock: 0 } } })
})

test('an impossible action is refused and changes nothing', async () => {
  const { store, dispatch } = await startSession(memoryStorage())
  const before = store.getState().game
  expect(() => dispatch({ type: 'buy', purchase: { kind: 'seller' } })).toThrow(InvalidActionError)
  expect(store.getState().game).toEqual(before)
})
