import assert from 'node:assert/strict'
import test from 'node:test'

import { isOfficialBalanceEndpoint, normalizeBalancePayload } from '../index.js'

test('normalizes documented CNY and USD wallets without changing decimal strings', () => {
  const result = normalizeBalancePayload({
    is_available: true,
    balance_infos: [
      { currency: 'USD', total_balance: '20.10', granted_balance: '0.00', topped_up_balance: '20.10' },
      { currency: 'CNY', total_balance: '93.22', granted_balance: '0.00', topped_up_balance: '93.22' },
    ],
  })
  assert.deepEqual(result, {
    isAvailable: true,
    balances: [
      { currency: 'CNY', total: '93.22', granted: '0.00', toppedUp: '93.22' },
      { currency: 'USD', total: '20.10', granted: '0.00', toppedUp: '20.10' },
    ],
  })
})

test('keeps the API unavailable flag', () => {
  const result = normalizeBalancePayload({
    is_available: false,
    balance_infos: [
      { currency: 'CNY', total_balance: '0.00', granted_balance: '0.00', topped_up_balance: '0.00' },
    ],
  })
  assert.equal(result.isAvailable, false)
  assert.equal(result.balances[0].total, '0.00')
})

test('rejects malformed or ambiguous balance payloads', () => {
  assert.throws(() => normalizeBalancePayload({ is_available: true, balance_infos: [] }))
  assert.throws(() => normalizeBalancePayload({ is_available: 'yes', balance_infos: [] }))
  assert.throws(() => normalizeBalancePayload({ is_available: true, balance_infos: [{ currency: 'EUR' }] }))
  assert.throws(() => normalizeBalancePayload({
    is_available: true,
    balance_infos: [{ currency: 'CNY', total_balance: '1', granted_balance: '1', topped_up_balance: '1' }, { currency: 'CNY', total_balance: '1', granted_balance: '1', topped_up_balance: '1' }],
  }))
  assert.throws(() => normalizeBalancePayload({
    is_available: true,
    balance_infos: [{ currency: 'CNY', total_balance: '1e3', granted_balance: '0', topped_up_balance: '1' }],
  }))
})

test('only accepts the exact official HTTPS balance endpoint', () => {
  assert.equal(isOfficialBalanceEndpoint('https://api.deepseek.com/user/balance'), true)
  assert.equal(isOfficialBalanceEndpoint('https://api.deepseek.com/user/balance?x=1'), false)
  assert.equal(isOfficialBalanceEndpoint('http://api.deepseek.com/user/balance'), false)
  assert.equal(isOfficialBalanceEndpoint('https://api.deepseek.com.evil.example/user/balance'), false)
  assert.equal(isOfficialBalanceEndpoint('https://api.deepseek.com/user/other'), false)
  assert.equal(isOfficialBalanceEndpoint('https://api.deepseek.com@evil.example/user/balance'), false)
  assert.equal(isOfficialBalanceEndpoint('not a url'), false)
})
