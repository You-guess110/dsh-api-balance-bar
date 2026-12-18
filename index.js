/**
 * Host half of the DeepSeek API balance bar.
 *
 * The plugin owns a small in-memory cache and one authenticated local route.
 * It reads the official DeepSeek API-key balance through DSH's runtime
 * authorization service, so the browser never receives the API key.
 */

import { readFileSync } from 'node:fs'
import Schema from '@deepseek-ai/schemastery'

/**
 * The completion-sound preference lives in the Host settings document and is
 * read by the browser through configForms. Marking the field volatile lets a
 * toggle take effect immediately without restarting the balance service.
 */
export const Config = Schema.object({
  completionSound: Schema.boolean().default(true).volatile(),
})

const OFFICIAL_ORIGIN = 'https://api.deepseek.com'
const OFFICIAL_BALANCE_URL = 'https://api.deepseek.com/user/balance'
const ROUTE_PATH = '/api/dsh-api-balance-bar/balance'
const SOUND_ROUTE_PATH = '/api/dsh-api-balance-bar/completion-sound.wav'
const COMPLETION_SOUND = readFileSync(new URL('./assets/completion-sound.wav', import.meta.url))
const CURRENCIES = ['CNY', 'USD']
const CURRENCY_ORDER = new Map(CURRENCIES.map((currency, index) => [currency, index]))

const FETCH_TIMEOUT_MS = 10_000
const FALLBACK_TTL_MS = 5 * 60 * 1000
const REQUEST_DEBOUNCE_MS = 1_500
const REQUEST_RECHECK_MS = 6_000
const MIN_REFRESH_GAP_MS = 2_500
const REQUEST_BODY_LIMIT = 4_096

export const inject = ['deepseekAuth', 'webServer']

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** A non-negative or negative decimal string that does not use exponent notation. */
function isAmountString(value) {
  return typeof value === 'string' && value.length <= 64 && /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u.test(value)
}

/**
 * Validate and normalize the documented GET https://api.deepseek.com/user/balance
 * payload. Keep monetary values as strings; conversion to Number would lose the
 * exact decimal amounts the API returned.
 */
export function normalizeBalancePayload(payload) {
  if (!isRecord(payload) || typeof payload.is_available !== 'boolean') {
    throw new Error('DeepSeek balance response has no boolean is_available field')
  }
  if (!Array.isArray(payload.balance_infos) || payload.balance_infos.length === 0) {
    throw new Error('DeepSeek balance response has no balance rows')
  }

  const balances = []
  const seen = new Set()
  for (const row of payload.balance_infos) {
    if (!isRecord(row) || typeof row.currency !== 'string' || !CURRENCY_ORDER.has(row.currency)) {
      throw new Error('DeepSeek balance response contains an unsupported currency')
    }
    if (seen.has(row.currency)) {
      throw new Error('DeepSeek balance response contains a duplicate currency')
    }
    if (!isAmountString(row.total_balance) || !isAmountString(row.granted_balance) || !isAmountString(row.topped_up_balance)) {
      throw new Error('DeepSeek balance response contains an invalid amount')
    }
    seen.add(row.currency)
    balances.push({
      currency: row.currency,
      total: row.total_balance,
      granted: row.granted_balance,
      toppedUp: row.topped_up_balance,
    })
  }

  balances.sort((a, b) => CURRENCY_ORDER.get(a.currency) - CURRENCY_ORDER.get(b.currency))
  return { isAvailable: payload.is_available, balances }
}

/** True only for the documented official balance endpoint. */
export function isOfficialBalanceEndpoint(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    return false
  }
  return url.origin === OFFICIAL_ORIGIN
    && url.pathname === '/user/balance'
    && url.search === ''
    && url.hash === ''
    && url.username === ''
    && url.password === ''
}

function sendJson(response, statusCode, value) {
  response.statusCode = statusCode
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.end(JSON.stringify(value))
}

async function readJsonBody(request) {
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.length
    if (size > REQUEST_BODY_LIMIT) {
      const error = new Error('request body is too large')
      error.code = 'BODY_TOO_LARGE'
      throw error
    }
    chunks.push(bytes)
  }
  if (chunks.length === 0) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function classifyAuthError(error) {
  const code = isRecord(error) && typeof error.code === 'string' ? error.code : ''
  if (code === 'INVALID_CREDENTIAL') return 'invalid-credential'
  if (code === 'UNRESOLVED_CONNECTION') return 'unsupported-origin'
  return 'auth-error'
}

/**
 * Read the official balance with a freshly resolved runtime API key.
 * Returns an outcome instead of throwing for expected failures.
 */
async function readOfficialBalance(ctx, signal) {
  const request = {
    consumer: 'dsh-api-balance-bar',
    accepts: ['api-key'],
    billing: 'api-key',
    destination: { url: OFFICIAL_BALANCE_URL },
  }

  // An API key configured for a custom/proxy base URL is intentionally not a
  // candidate for this official destination. Distinguish that safe refusal
  // from a truly missing API key before authorize() collapses both to undefined.
  let candidates
  try {
    candidates = ctx.deepseekAuth.candidates(request)
  } catch {
    return { kind: 'error', code: 'auth-error' }
  }
  if (candidates.length === 0) {
    return { kind: 'unsupported', code: 'unsupported-origin' }
  }

  let authorization
  try {
    authorization = await ctx.deepseekAuth.authorize(request, signal)
  } catch (error) {
    if (signal.aborted) throw error
    return { kind: 'error', code: classifyAuthError(error) }
  }

  if (authorization === undefined) {
    return { kind: 'unconfigured', code: 'no-api-key' }
  }
  if (authorization.kind !== 'api-key' || !isOfficialBalanceEndpoint(authorization.endpoint)) {
    // Do not contact a custom or proxy origin with an API key.
    return { kind: 'unsupported', code: 'unsupported-origin' }
  }

  let response
  try {
    response = await fetch(OFFICIAL_BALANCE_URL, {
      method: 'GET',
      headers: { ...authorization.headers, accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    return { kind: 'error', code: 'network-error' }
  }

  if (response.status === 401 || response.status === 403) {
    return { kind: 'error', code: 'unauthorized' }
  }
  if (!response.ok) {
    return { kind: 'error', code: 'http-error' }
  }

  let payload
  try {
    payload = await response.json()
  } catch (error) {
    if (signal.aborted) throw error
    return { kind: 'error', code: 'invalid-response' }
  }

  try {
    const normalized = normalizeBalancePayload(payload)
    return { kind: 'ok', isAvailable: normalized.isAvailable, balances: normalized.balances }
  } catch {
    return { kind: 'error', code: 'invalid-response' }
  }
}

export function apply(ctx) {
  let disposed = false
  let revision = 0
  let snapshot = {
    status: 'loading',
    isAvailable: null,
    balances: [],
    fetchedAt: null,
    checkedAt: null,
    refreshing: false,
    stale: false,
    errorCode: null,
    revision: 0,
  }

  let inFlight = null
  let queuedAny = false
  let queuedForce = false
  let lastAttemptStartedAt = 0
  let cooldownTimer = null
  let requestDebounceTimer = null
  let requestRecheckTimer = null
  let configurationTimer = null
  const lifetime = new AbortController()

  function publish(patch) {
    revision += 1
    snapshot = { ...snapshot, ...patch, revision }
    return snapshot
  }

  function clearTimer(timer) {
    if (timer !== null) clearTimeout(timer)
  }

  function clearRequestTimers() {
    clearTimer(requestDebounceTimer)
    clearTimer(requestRecheckTimer)
    requestDebounceTimer = null
    requestRecheckTimer = null
  }

  async function performRefresh() {
    if (disposed) return snapshot
    publish({
      refreshing: true,
      // Preserve an existing result while a background refresh is running.
      status: snapshot.fetchedAt === null && snapshot.status === 'loading' ? 'loading' : snapshot.status,
    })

    const timeout = new AbortController()
    const timeoutTimer = setTimeout(() => timeout.abort('timeout'), FETCH_TIMEOUT_MS)
    const signal = AbortSignal.any([lifetime.signal, timeout.signal])
    let outcome
    try {
      outcome = await readOfficialBalance(ctx, signal)
    } catch (error) {
      if (disposed) return snapshot
      outcome = { kind: 'error', code: timeout.signal.aborted ? 'timeout' : 'unknown' }
    } finally {
      clearTimeout(timeoutTimer)
    }

    if (disposed) return snapshot
    const checkedAt = Date.now()

    if (outcome.kind === 'ok') {
      publish({
        status: outcome.isAvailable ? 'ready' : 'unavailable',
        isAvailable: outcome.isAvailable,
        balances: outcome.balances,
        fetchedAt: checkedAt,
        checkedAt,
        refreshing: false,
        stale: false,
        errorCode: null,
      })
    } else if (outcome.kind === 'unconfigured' || outcome.kind === 'unsupported') {
      // A removed credential or an unsupported endpoint must not leave values
      // from a previous account/key visible as if they were current.
      publish({
        status: outcome.kind,
        isAvailable: null,
        balances: [],
        fetchedAt: null,
        checkedAt,
        refreshing: false,
        stale: false,
        errorCode: outcome.code,
      })
    } else {
      const hasPreviousResult = snapshot.fetchedAt !== null
        && snapshot.balances.length > 0
        && (snapshot.status === 'ready' || snapshot.status === 'unavailable')
      if (hasPreviousResult) {
        publish({ checkedAt, refreshing: false, stale: true, errorCode: outcome.code })
      } else {
        publish({
          status: 'error',
          isAvailable: null,
          balances: [],
          fetchedAt: null,
          checkedAt,
          refreshing: false,
          stale: false,
          errorCode: outcome.code,
        })
      }
    }
    return snapshot
  }

  function scheduleCooldown(wait, force) {
    if (cooldownTimer !== null) clearTimeout(cooldownTimer)
    cooldownTimer = setTimeout(() => {
      cooldownTimer = null
      if (!disposed) void startRefresh(force)
    }, Math.max(0, wait))
    cooldownTimer.unref?.()
  }

  function startRefresh(force = false) {
    if (disposed) return Promise.resolve(snapshot)
    if (inFlight !== null) {
      queuedAny = true
      queuedForce = queuedForce || force
      return inFlight
    }
    if (force && cooldownTimer !== null) {
      clearTimeout(cooldownTimer)
      cooldownTimer = null
    }
    if (!force) {
      const wait = lastAttemptStartedAt + MIN_REFRESH_GAP_MS - Date.now()
      if (wait > 0) {
        if (cooldownTimer === null) scheduleCooldown(wait, true)
        return Promise.resolve(snapshot)
      }
    }

    lastAttemptStartedAt = Date.now()
    inFlight = (async () => {
      try {
        return await performRefresh()
      } catch (error) {
        if (disposed) return snapshot
        console.error('[api-balance-bar] unexpected refresh failure', isRecord(error) ? error.name ?? 'unknown' : 'unknown')
        if (snapshot.fetchedAt !== null) {
          publish({ checkedAt: Date.now(), refreshing: false, stale: true, errorCode: 'unknown' })
        } else {
          publish({
            status: 'error',
            isAvailable: null,
            balances: [],
            fetchedAt: null,
            checkedAt: Date.now(),
            refreshing: false,
            stale: false,
            errorCode: 'unknown',
          })
        }
        return snapshot
      }
    })().finally(() => {
      inFlight = null
      if (queuedAny && !disposed) {
        const forceNext = queuedForce
        queuedAny = false
        queuedForce = false
        const wait = forceNext ? 0 : Math.max(0, lastAttemptStartedAt + MIN_REFRESH_GAP_MS - Date.now())
        scheduleCooldown(wait, true)
      }
    })
    return inFlight
  }

  function ensureFresh() {
    if (disposed) return Promise.resolve(snapshot)
    if (inFlight !== null) return inFlight
    if (snapshot.checkedAt !== null && Date.now() - snapshot.checkedAt < FALLBACK_TTL_MS) {
      return Promise.resolve(snapshot)
    }
    return startRefresh(true)
  }

  function scheduleRequestRefresh() {
    if (disposed) return
    clearRequestTimers()
    // A model request can consist of several streamed responses. Query shortly
    // after the last one ends, then once more after typical billing settlement.
    requestDebounceTimer = setTimeout(() => {
      requestDebounceTimer = null
      if (!disposed) void startRefresh(false)
    }, REQUEST_DEBOUNCE_MS)
    requestDebounceTimer.unref?.()
    requestRecheckTimer = setTimeout(() => {
      requestRecheckTimer = null
      if (!disposed) void startRefresh(false)
    }, REQUEST_RECHECK_MS)
    requestRecheckTimer.unref?.()
  }

  function observeModelStream(options, next) {
    // Never hold up or consume the model stream. The wrapper only observes
    // settlement and passes every chunk/error/cancellation through unchanged.
    const stream = next()
    return (async function* observe() {
      try {
        yield* stream
      } finally {
        scheduleRequestRefresh()
      }
    })()
  }

  function scheduleConfigurationRefresh() {
    if (disposed) return
    clearTimer(configurationTimer)
    configurationTimer = setTimeout(() => {
      configurationTimer = null
      if (!disposed) void startRefresh(true)
    }, 250)
    configurationTimer.unref?.()
  }

  async function routeHandler(request, response) {
    if (request.method !== 'POST') {
      response.setHeader('allow', 'POST')
      sendJson(response, 405, { ok: false, error: { code: 'method-not-allowed' } })
      return
    }

    let body
    try {
      body = await readJsonBody(request)
    } catch (error) {
      const tooLarge = isRecord(error) && error.code === 'BODY_TOO_LARGE'
      sendJson(response, tooLarge ? 413 : 400, { ok: false, error: { code: tooLarge ? 'body-too-large' : 'invalid-json' } })
      return
    }
    if (!isRecord(body) || (body.op !== 'state' && body.op !== 'refresh')) {
      sendJson(response, 400, { ok: false, error: { code: 'invalid-operation' } })
      return
    }

    let value
    if (body.op === 'state') {
      value = snapshot
    } else if (body.force === true) {
      value = await startRefresh(true)
    } else {
      value = await ensureFresh()
    }
    if (!response.writableEnded) sendJson(response, 200, { ok: true, value })
  }

  ctx.effect(() => {
    return () => {
      if (disposed) return
      disposed = true
      clearTimer(cooldownTimer)
      clearTimer(requestDebounceTimer)
      clearTimer(requestRecheckTimer)
      clearTimer(configurationTimer)
      cooldownTimer = null
      requestDebounceTimer = null
      requestRecheckTimer = null
      configurationTimer = null
      queuedAny = false
      lifetime.abort()
    }
  }, 'api-balance-bar: lifetime')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE_PATH,
    auth: 'required',
    handler: routeHandler,
  }), 'api-balance-bar: balance route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SOUND_ROUTE_PATH,
    auth: 'required',
    handler(request, response) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('allow', 'GET, HEAD')
        sendJson(response, 405, { ok: false, error: { code: 'method-not-allowed' } })
        return
      }
      response.statusCode = 200
      response.setHeader('content-type', 'audio/wav')
      response.setHeader('content-length', String(COMPLETION_SOUND.byteLength))
      response.setHeader('cache-control', 'private, max-age=300')
      response.setHeader('x-content-type-options', 'nosniff')
      if (request.method === 'HEAD') response.end()
      else response.end(COMPLETION_SOUND)
    },
  }), 'api-balance-bar: completion sound')

  ctx.effect(() => ctx.on('llm/stream', observeModelStream), 'api-balance-bar: model request observer')
  ctx.effect(() => ctx.on('credentials/reference-updated', scheduleConfigurationRefresh), 'api-balance-bar: credential changes')
  ctx.effect(() => ctx.on('llm/adapters-updated', scheduleConfigurationRefresh), 'api-balance-bar: adapter changes')

  // Populate the cache early so the first client render does not need to wait
  // for a round trip initiated by the browser.
  void startRefresh(true)
}
