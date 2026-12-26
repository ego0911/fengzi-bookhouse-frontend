// SPDX-License-Identifier: AGPL-3.0-or-later
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test } from 'vitest'

import { ThemeProvider } from '@/context/theme-provider'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { PublicHeader } from '../components/public-header'
import { SystemBrand } from '../components/system-brand'

afterEach(() => {
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  window.localStorage.clear()
})

async function showHeader(path: '/' | '/pricing' | '/dashboard') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  client.setQueryData(STATUS_QUERY_KEY, { system_name: 'Bookhouse' })
  client.setQueryData(['notice'], '')
  useSystemConfigStore.getState().setConfig({ systemName: 'Bookhouse' })
  useSystemConfigStore.setState({ loading: false })
  const root = createRootRoute()
  const publicPage = () => <PublicHeader showNotifications={false} />
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [path] }),
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/',
        component: publicPage,
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/pricing',
        component: publicPage,
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/dashboard',
        component: () => <SystemBrand variant='inline' />,
      }),
    ]),
  })
  await router.load()
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  )
}

test('the home page keeps the brand without a redundant return arrow', async () => {
  await showHeader('/')
  const brand = await screen.findByRole('link', { name: 'Bookhouse' })
  expect(brand.querySelector('[data-slot="home-arrow"]')).toBeNull()
})

test.each(['/pricing', '/dashboard'] as const)(
  'the arrow in the brand on %s navigates straight home without prior history',
  async (path) => {
    const user = userEvent.setup()
    await showHeader(path)
    const link = await screen.findByTitle('Go to home')
    expect(link).toHaveAttribute('href', '/')
    expect(within(link).getByText('Bookhouse')).toBeInTheDocument()
    const arrow = link.querySelector<HTMLElement>('[data-slot="home-arrow"]')
    expect(arrow).toBeVisible()
    if (!arrow) throw new Error('Missing home arrow')
    await user.click(arrow)
    expect(
      await screen.findByRole('link', { name: 'Bookhouse' })
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByTitle('Go to home')).toBeNull()
  }
)
