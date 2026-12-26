// SPDX-License-Identifier: AGPL-3.0-or-later
import { useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { TopNavLink } from '@/components/layout/types'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { SearchProvider, useSearch } from '@/context/search-provider'
import { isHttpUrl } from '@/lib/content-format'

function PublicSearch(props: { links: TopNavLink[] }) {
  const { t } = useTranslation()
  const { open, setOpen } = useSearch()
  const navigate = useNavigate()
  const choose = (item: TopNavLink) => {
    setOpen(false)
    if (item.requiresAuth) {
      void navigate({ to: '/sign-in', search: { redirect: item.href } })
      return
    }
    if (item.external && isHttpUrl(item.href)) {
      window.open(item.href, '_blank', 'noopener,noreferrer')
      return
    }
    if (item.href.startsWith('/') && !item.href.startsWith('//')) {
      void navigate({ to: item.href })
    }
  }

  return (
    <>
      <Button
        variant='ghost'
        size='sm'
        aria-label={t('Search')}
        aria-keyshortcuts='Control+k Meta+k'
        onClick={() => setOpen(true)}
      >
        <Search aria-hidden='true' />
        <kbd className='text-muted-foreground hidden text-xs xl:inline'>
          Ctrl K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t('Search')}
        description={t('Type a command or search...')}
      >
        <Command>
          <CommandInput placeholder={t('Search')} />
          <CommandList>
            <CommandEmpty>{t('No results found.')}</CommandEmpty>
            {props.links
              .filter((item) => !item.disabled)
              .map((item) => (
                <CommandItem
                  key={item.href}
                  value={item.title}
                  onSelect={() => choose(item)}
                >
                  {item.title}
                  {item.external && <ArrowUpRight aria-hidden='true' />}
                </CommandItem>
              ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}

// Only public navigation belongs here. The console search reads the private sidebar.
export function BookhouseSearch(props: { links: TopNavLink[] }) {
  return (
    <SearchProvider>
      <PublicSearch links={props.links} />
    </SearchProvider>
  )
}
