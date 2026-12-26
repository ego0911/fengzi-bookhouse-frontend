// SPDX-License-Identifier: AGPL-3.0-or-later
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import { PublicLayout } from '@/components/layout/components/public-layout'
import { ThemeProvider } from '@/context/theme-provider'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { BookhouseHome } from '../components/bookhouse-home'

afterEach(() => {
  vi.restoreAllMocks()
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
})

async function showBookhouse(
  status: Record<string, unknown>,
  signedIn = false
) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  useSystemConfigStore.setState({ loading: false })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(STATUS_QUERY_KEY, status)
  client.setQueryData(['notice'], '')
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <ThemeProvider>
          <PublicLayout
            showMainContainer={false}
            headerProps={{ bookhouse: true }}
            showNotifications={false}
          >
            <BookhouseHome isAuthenticated={signedIn} />
          </PublicLayout>
        </ThemeProvider>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return screen.findByRole('main')
}

test('the bookhouse header keeps the illustrated book until a site logo is configured', async () => {
  await showBookhouse({})
  const brand = within(screen.getByRole('banner')).getByRole('link', {
    name: 'New API',
  })
  expect(brand).toHaveAttribute('href', '/')
  expect(brand.querySelector('svg')).toBeInTheDocument()
  expect(brand.querySelector('img')).toBeNull()
})

test('a configured site mark remains visible in the bookhouse home link', async () => {
  const logo = 'https://library.example/bookhouse-calico-v3.svg'
  const systemName = 'Fengzi’s Bookhouse'
  useSystemConfigStore.getState().setConfig({ logo, systemName })
  useSystemConfigStore.getState().setLoadedLogoUrl(logo)
  await showBookhouse({})
  const brand = within(screen.getByRole('banner')).getByRole('link', {
    name: systemName,
  })
  expect(brand).toHaveAttribute('href', '/')
  expect(brand.querySelector('img')).toHaveAttribute('src', logo)
  expect(brand.querySelector('img')).toHaveClass('opacity-100')
})

test('visitors see real sign-in and registration links in both header layouts when registration is open', async () => {
  const main = await showBookhouse({ register_enabled: true })
  expect(
    within(main).getByRole('link', { name: 'Enter the bookhouse' })
  ).toHaveAttribute('href', '/sign-in')
  const header = within(screen.getByRole('banner'))
  for (const link of header.getAllByRole('link', { name: 'Sign up' })) {
    expect(link).toHaveAttribute('href', '/sign-up')
  }
  for (const link of header.getAllByRole('link', { name: 'Sign in' })) {
    expect(link).toHaveAttribute('href', '/sign-in')
  }
})

test.each([
  { register_enabled: false },
  { register_enabled: true, self_use_mode_enabled: true },
])('registration is absent when restricted by %j', async (status) => {
  await showBookhouse(status)
  expect(
    screen.queryByRole('link', { name: 'Sign up' })
  ).not.toBeInTheDocument()
})

test('mobile navigation exposes its open state and can be dismissed', async () => {
  const user = userEvent.setup()
  await showBookhouse({})
  const menu = screen.getByRole('button', { name: 'Toggle navigation menu' })
  expect(menu).toHaveAttribute('aria-expanded', 'false')
  await user.click(menu)
  expect(menu).toHaveAttribute('aria-expanded', 'true')
  await user.click(menu)
  expect(menu).toHaveAttribute('aria-expanded', 'false')
})

test('a returning reader is directed to the protected console', async () => {
  const main = await showBookhouse({}, true)
  expect(
    within(main).getByRole('link', { name: 'My bookhouse' })
  ).toHaveAttribute('href', '/dashboard')
})

test('the copy control uses the first enabled API endpoint and no secret', async () => {
  const user = userEvent.setup()
  const main = await showBookhouse({
    server_address: 'https://library.example',
    api_info: [{ url: 'https://api.example/proxy/v1' }],
  })
  await user.click(
    within(main).getByRole('button', { name: 'Copy to clipboard' })
  )
  expect(await navigator.clipboard.readText()).toBe(
    'https://api.example/proxy/v1/chat/completions'
  )
})

test('the guide omits disabled modules but keeps the key-management route', async () => {
  const main = await showBookhouse({
    HeaderNavModules: JSON.stringify({
      pricing: { enabled: false },
      docs: false,
    }),
  })
  const guide = within(main).getByRole('region', { name: 'Borrowing guide' })
  expect(
    within(guide).queryByRole('link', { name: /Model Square/ })
  ).not.toBeInTheDocument()
  expect(
    within(guide).queryByRole('link', { name: /Docs/ })
  ).not.toBeInTheDocument()
  expect(within(guide).getByRole('link', { name: /API Keys/ })).toHaveAttribute(
    'href',
    '/keys'
  )
})
