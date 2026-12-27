// SPDX-License-Identifier: AGPL-3.0-or-later
export function chatEndpoint(address: unknown, origin: string): string {
  const fallback = `${origin}/v1`
  if (typeof address !== 'string' || !address.trim()) return fallback
  try {
    const url = new URL(address.trim())
    // A fresh New API installation advertises its default local port.
    // Avoid copying that placeholder on sites served through a proxy.
    if (url.href === 'http://localhost:3000/') return fallback
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return fallback
    }
    const path = url.pathname.replace(/\/+$/, '')
    if (path.endsWith('/v1/chat/completions')) {
      return url.origin + path.slice(0, -'/chat/completions'.length)
    }
    return url.origin + path + (path.endsWith('/v1') ? '' : '/v1')
  } catch {
    return fallback
  }
}
