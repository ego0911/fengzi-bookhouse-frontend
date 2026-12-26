// SPDX-License-Identifier: AGPL-3.0-or-later
import { afterEach, expect, test } from 'vitest'

import { chatEndpoint } from '@/features/home/lib/bookhouse-endpoint'
import { formatQuota, parseQuotaFromDollars } from '@/lib/format'
import { parseHeaderNavModulesFromStatus } from '@/lib/nav-modules'
import { mapStatusDataToConfig } from '@/lib/status-query'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { processChartData } from '../lib/charts'

const site = {
  display_in_currency: true,
  quota_display_type: 'CNY',
  quota_per_unit: 500000,
  usd_exchange_rate: 7.3,
}
const data = [
  {
    created_at: 1767225600,
    model_name: 'test-model',
    username: 'test-reader',
    count: 3,
    quota: 500000,
  },
]

afterEach(() => {
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
})

test.each(['light', 'dark'] as const)(
  'a CNY account shows matching balance and dashboard total in %s mode',
  (theme) => {
    useSystemConfigStore.getState().setConfig(mapStatusDataToConfig(site))
    const chart = processChartData(data, 'day', undefined, 5, theme)
    expect(chart.totalQuotaDisplay).toBe('¥7.30')
    expect(formatQuota(500000)).toMatch(/^¥7\.30*$/)
    expect(parseQuotaFromDollars(7.3)).toBe(500000)
  }
)

test('new status data changes the displayed amount without changing quota', () => {
  const store = useSystemConfigStore.getState()
  store.setConfig(mapStatusDataToConfig(site))
  expect(processChartData(data).totalQuotaDisplay).toBe('¥7.30')
  store.setConfig(mapStatusDataToConfig({ ...site, usd_exchange_rate: 6.5 }))
  expect(processChartData(data).totalQuotaDisplay).toBe('¥6.50')
  store.setConfig(mapStatusDataToConfig({ ...site, quota_display_type: 'USD' }))
  expect(processChartData(data).totalQuotaDisplay).toBe('$1.00')
  expect(data[0].quota).toBe(500000)
})

test('the separate published API base keeps exactly one version prefix', () => {
  expect(
    chatEndpoint('https://api.elyumeden.cv/v1', 'https://new.elyumeden.cv')
  ).toBe('https://api.elyumeden.cv/v1/chat/completions')
})

test('both model catalog and rankings can require a signed-in user', () => {
  const gated = { enabled: true, requireAuth: true }
  const nav = parseHeaderNavModulesFromStatus({
    HeaderNavModules: JSON.stringify({ pricing: gated, rankings: gated }),
  })
  expect(nav.pricing).toEqual(gated)
  expect(nav.rankings).toEqual(gated)
})
