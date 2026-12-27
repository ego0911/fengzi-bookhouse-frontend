// SPDX-License-Identifier: AGPL-3.0-or-later
import { Link } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  KeyRound,
  Library,
  Pause,
  Play,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { BookhouseScene } from '@/components/bookhouse/bookhouse-scene'
import { CopyButton } from '@/components/copy-button'
import { Button, buttonVariants } from '@/components/ui/button'
import { useTheme } from '@/context/theme-provider'
import { useApiInfo } from '@/features/dashboard/hooks/use-status-data'
import { useStatus } from '@/hooks/use-status'
import { useTopNavLinks } from '@/hooks/use-top-nav-links'
import { isHttpUrl } from '@/lib/content-format'

import { chatEndpoint } from '../lib/bookhouse-endpoint'

import './bookhouse-home.css'

export function BookhouseHome(props: { isAuthenticated: boolean }) {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { status, error } = useStatus()
  const { items } = useApiInfo()
  const links = useTopNavLinks()
  const [paused, setPaused] = useState<boolean>()
  const [playing, setPlaying] = useState(false)
  const endpoint = chatEndpoint(
    items[0]?.url || status?.server_address,
    window.location.origin
  )
  const pathStart = endpoint.lastIndexOf('/v1')
  const docs = links.find((item) => item.title === t('Docs') && !item.disabled)
  const pricing = links.find(
    (item) => item.href === '/pricing' && !item.disabled
  )
  const entry = props.isAuthenticated ? '/dashboard' : '/sign-in'
  const showGuide = () => {
    const shelf = document.querySelector<HTMLElement>('#bh-shelf')
    shelf?.focus({ preventScroll: true })
    shelf?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }

  return (
    <main className='bh-home'>
      <section className='bh-cover' aria-labelledby='bh-title'>
        <BookhouseScene
          night={resolvedTheme === 'dark'}
          paused={paused}
          onPlayingChange={setPlaying}
        />
        <div className='bh-center'>
          <h1 id='bh-title' aria-label="Fengzi's Bookhouse" lang='en'>
            Fengzi
            <span className='bh-star' aria-hidden='true'>
              <svg viewBox='0 0 24 30' fill='currentColor'>
                <path d='M12 0C10 11 8 13 0 15c8 2 10 4 12 15 2-11 4-13 12-15-8-2-10-4-12-15Z' />
              </svg>
            </span>
            s Book<i>h</i>ouse
          </h1>
          <p className='bh-title-cn' lang='zh-CN'>
            风子的书屋
          </p>
          <p className='bh-subtitle'>
            {t('An AI model library opened by a gentle breeze')}
          </p>
          <Button variant='outline' className='bh-news' onClick={showGuide}>
            <span aria-hidden='true' className='bh-dot' />
            <b>{t('New issue')}</b>
            {t('First visit? Read the 3-minute guide')}
            <ChevronRight aria-hidden='true' />
          </Button>
          <div className='bh-endpoint'>
            <span className='bh-method'>POST</span>
            <code dir='ltr' title={endpoint}>
              {pathStart >= 0 ? endpoint.slice(0, pathStart) : endpoint}
              <wbr />
              {pathStart >= 0 ? endpoint.slice(pathStart) : ''}
            </code>
            <CopyButton
              value={endpoint}
              size='sm'
              variant='secondary'
              tooltip={t('Copy to clipboard')}
              successTooltip={t('Copied!')}
            >
              {t('Copy')}
            </CopyButton>
            <Link
              className={buttonVariants({ className: 'bh-enter' })}
              to={entry}
            >
              {props.isAuthenticated
                ? t('My bookhouse')
                : t('Enter the bookhouse')}
              <ArrowRight aria-hidden='true' />
            </Link>
          </div>
          {status && !error && (
            <p className='bh-open'>
              <span className='bh-dot' aria-hidden='true' />
              {t('Open today')}
              <span aria-hidden='true'>·</span>
              {t('Online')}
            </p>
          )}
          <Button variant='ghost' className='bh-scroll' onClick={showGuide}>
            {t('Scroll to the shelf')} <ArrowDown aria-hidden='true' />
          </Button>
        </div>
        <Button
          size='icon'
          variant='outline'
          className='bh-play'
          onClick={() => setPaused(playing)}
          aria-label={
            playing ? t('Pause the illustration') : t('Play the illustration')
          }
          title={
            playing ? t('Pause the illustration') : t('Play the illustration')
          }
        >
          {playing ? <Pause aria-hidden='true' /> : <Play aria-hidden='true' />}
        </Button>
      </section>
      <section
        id='bh-shelf'
        className='bh-shelf'
        aria-labelledby='bh-guide-title'
        tabIndex={-1}
      >
        <p>{t('Shelf 02')}</p>
        <h2 id='bh-guide-title'>{t('Borrowing guide')}</h2>
        <div className='bh-steps'>
          {pricing && (
            <Link to='/pricing'>
              <Library aria-hidden='true' />
              <h3>{t('Model Square')}</h3>
              <p>
                {t(
                  'Compare model capabilities and prices before choosing a model.'
                )}
              </p>
              <ArrowUpRight aria-hidden='true' />
            </Link>
          )}
          <Link to='/keys'>
            <KeyRound aria-hidden='true' />
            <h3>{t('API Keys')}</h3>
            <p>
              {t('Sign in and create a separate API key for your application.')}
            </p>
            <ArrowUpRight aria-hidden='true' />
          </Link>
          {docs && (isHttpUrl(docs.href) || /^\/(?!\/)/.test(docs.href)) && (
            <a
              href={docs.href}
              target={docs.external ? '_blank' : undefined}
              rel='noopener noreferrer'
            >
              <BookOpen aria-hidden='true' />
              <h3>{t('Docs')}</h3>
              <p>{t('Follow the request example to make your first call.')}</p>
              <ArrowUpRight aria-hidden='true' />
            </a>
          )}
        </div>
      </section>
    </main>
  )
}
