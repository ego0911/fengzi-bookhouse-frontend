// SPDX-License-Identifier: AGPL-3.0-or-later
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'

import { ThemeProvider } from '@/context/theme-provider'
import { STATUS_QUERY_KEY } from '@/lib/status-query'
import { useSystemConfigStore } from '@/stores/system-config-store'

import { SignIn } from '../sign-in'
import { SignUp } from '../sign-up'
import type { SystemStatus } from '../types'

async function openAuthPage(
  path: '/sign-in' | '/sign-up',
  status: SystemStatus = {}
) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const client = new QueryClient()
  client.setQueryData(STATUS_QUERY_KEY, status)
  const root = createRootRoute()
  const auth = createRoute({ getParentRoute: () => root, id: '(auth)' })
  const router = createRouter({
    routeTree: root.addChildren([
      auth.addChildren([
        createRoute({
          getParentRoute: () => auth,
          path: 'sign-in',
          component: SignIn,
        }),
        createRoute({
          getParentRoute: () => auth,
          path: 'sign-up',
          component: SignUp,
        }),
      ]),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <QueryClientProvider client={client}>
      <ThemeProvider defaultTheme='light' storageKey='auth-layout-test'>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  )
  return screen.findByRole('main')
}

afterEach(() => {
  useSystemConfigStore.setState(useSystemConfigStore.getInitialState(), true)
  document.documentElement.classList.remove('dark', 'light')
  localStorage.removeItem('auth-layout-test')
})

it.each(['/sign-in', '/sign-up'] as const)(
  'keeps the configured book and cat uncropped in the home link on %s',
  async (path) => {
    const logo = 'https://library.example/bookhouse-calico-v3.svg'
    const systemName = 'Fengzi’s Bookhouse'
    useSystemConfigStore.getState().setConfig({ logo, systemName })
    useSystemConfigStore.setState({ loading: false, loadedLogoUrl: logo })
    await openAuthPage(path)
    const link = screen.getByRole('link', { name: systemName })
    expect(link).toHaveAttribute('href', '/')
    expect(link).toHaveAccessibleDescription('Go to home')
    const arrow = link.querySelector('[data-slot="home-arrow"]')
    expect(arrow).toBeVisible()
    expect(arrow).toHaveAttribute('aria-hidden', 'true')
    expect(arrow).toHaveClass('shrink-0')
    const mark = link.querySelector('img')
    expect(mark).toHaveAttribute('src', logo)
    expect(mark).toHaveClass('object-contain', 'shrink-0')
    expect(mark).not.toHaveClass('rounded-full')
    await userEvent.setup().tab()
    expect(link).toHaveFocus()
  }
)

it('lets the page grow when registration has verification, consent and long provider names', async () => {
  const main = await openAuthPage('/sign-up', {
    email_verification: true,
    user_agreement_enabled: true,
    oidc_enabled: true,
    oidc_display_name: 'InternationalResearchLibrarySingleSignOn',
  })
  expect(main).toHaveClass('min-h-dvh', 'justify-center')
  const submit = screen.getByRole('button', { name: 'Create account' })
  expect(submit.closest('[data-slot="card"]')).toHaveClass(
    'w-full',
    'shrink-0',
    'overflow-visible'
  )
  expect(
    screen.getByRole('button', { name: /InternationalResearch/ })
  ).toHaveClass('h-auto', 'whitespace-normal')
  expect(screen.getByRole('button', { name: 'Send code' })).toBeDisabled()
  expect(submit).toBeDisabled()
  await userEvent.setup().click(screen.getByRole('checkbox'))
  expect(submit).toBeEnabled()
})

it('preserves the keyboard path from username through password to account recovery', async () => {
  const user = userEvent.setup()
  await openAuthPage('/sign-in', { register_enabled: false })
  expect(screen.queryByRole('link', { name: 'Sign up' })).toBeNull()
  await user.click(screen.getByRole('textbox', { name: 'Username or Email' }))
  await user.tab()
  expect(screen.getByLabelText('Password')).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Show password' })).toHaveFocus()
  await user.tab()
  expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveFocus()
})

it('switches the decorative scene in place with one click without resetting an in-progress form', async () => {
  const user = userEvent.setup()
  await openAuthPage('/sign-up')
  const scene = document.querySelector('[data-bookhouse-scene]')
  expect(scene).toHaveAttribute('aria-hidden', 'true')
  expect(scene).toHaveAttribute('data-bookhouse-scene', 'day')
  expect(scene?.closest('.fixed')).toHaveClass('pointer-events-none')
  const username = screen.getByRole('textbox', { name: 'Username' })
  await user.type(username, 'reader')
  const toggle = screen.getByRole('button', { name: 'Toggle theme' })
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await user.click(toggle)
  await waitFor(() =>
    expect(scene).toHaveAttribute('data-bookhouse-scene', 'night')
  )
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue(
    'reader'
  )
  await user.click(toggle)
  await waitFor(() =>
    expect(scene).toHaveAttribute('data-bookhouse-scene', 'day')
  )
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue(
    'reader'
  )
})
