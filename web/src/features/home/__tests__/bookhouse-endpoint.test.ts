// SPDX-License-Identifier: AGPL-3.0-or-later
import { expect, test } from 'vitest'

import { chatEndpoint } from '../lib/bookhouse-endpoint'

const origin = 'https://library.example'
test.each([
  ['https://api.example', 'https://api.example/v1/chat/completions'],
  [
    'https://api.example/proxy/v1/',
    'https://api.example/proxy/v1/chat/completions',
  ],
  [
    'https://api.example/v1/chat/completions/',
    'https://api.example/v1/chat/completions',
  ],
  [
    'https://api.example/v1/?ignored=true#other',
    'https://api.example/v1/chat/completions',
  ],
])(
  'a configured address %s yields a complete request URL without repeated segments',
  (address, expected) => {
    expect(chatEndpoint(address, origin)).toBe(expected)
  }
)
test.each([
  '',
  undefined,
  null,
  1,
  {},
  'not a URL',
  'http://localhost:3000',
  'ftp://files.example',
  'https://user@other.example',
])(
  'invalid or non-public address %j falls back to the current site',
  (address) =>
    expect(chatEndpoint(address, origin)).toBe(`${origin}/v1/chat/completions`)
)
