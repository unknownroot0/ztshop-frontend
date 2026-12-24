/**
 * React Router → Inertia compatibility layer.
 *
 * With the Laravel + Inertia refactor, Laravel owns every route and serves the
 * React pages through Inertia::render() (see routes/web.php). This module
 * re-exposes the react-router API surface the components were written against
 * (Link, NavLink, Navigate, useNavigate, useParams, useLocation,
 * useSearchParams) while every navigation actually runs through the Inertia
 * router from @inertiajs/react. Route parameters arrive as page props
 * (`params`) because PageController always passes them along.
 *
 * This is a migration shim, not a mini-framework: migrate page by page to
 * @inertiajs/react's native helpers and delete it when done.
 */
import { useEffect, useState } from 'react'
import { Link as InertiaLink, router, usePage } from '@inertiajs/react'
import type { InertiaLinkProps } from '@inertiajs/react'

export interface Location {
  pathname: string
  search: string
  hash: string
  state: null
  key: string
}

/** react-router's <Link to="…"> mapped onto Inertia's <Link href="…">. */
export function Link({ to, ...rest }: Omit<InertiaLinkProps, 'href'> & { to: string }) {
  return <InertiaLink href={to} {...rest} />
}

type NavLinkClassArg = { isActive: boolean; isPending: boolean; isTransitioning: boolean }

/**
 * react-router's <NavLink> with `end` and the className-callback signature,
 * computing `isActive` against the current Inertia URL.
 */
export function NavLink({
  to,
  end,
  className,
  ...rest
}: Omit<InertiaLinkProps, 'href' | 'className'> & {
  to: string
  end?: boolean
  className?: string | ((arg: NavLinkClassArg) => string)
}) {
  const { url } = usePage()
  const path = to.split('?')[0]
  const current = url.split('?')[0]
  const isActive = end ? current === path : current === path || current.startsWith(`${path}/`)
  const resolved = typeof className === 'function'
    ? className({ isActive, isPending: false, isTransitioning: false })
    : className
  return <InertiaLink href={to} className={resolved} {...rest} />
}

/** Declarative redirect (guards in Account/Admin layouts) via an Inertia visit. */
export function Navigate({ to, replace = true }: { to: string; replace?: boolean }) {
  useEffect(() => {
    router.visit(to, { replace })
  }, [to, replace])
  return null
}

type NavigateOptions = { replace?: boolean; preserveScroll?: boolean; preserveState?: boolean }

export function useNavigate() {
  return (to: string | number, options: NavigateOptions = {}) => {
    if (typeof to === 'number') {
      window.history.go(to)
      return
    }
    router.visit(to, {
      replace: options.replace ?? false,
      preserveScroll: options.preserveScroll,
      preserveState: options.preserveState,
    })
  }
}

type RouteParams = Record<string, string | undefined>

/** Route params come from Laravel as the `params` page prop. */
export function useParams<T extends RouteParams = RouteParams>(): Partial<T> {
  const { props } = usePage()
  return ((props as unknown as RouteParams).params ?? {}) as Partial<T>
}

export function useLocation(): Location {
  const { url } = usePage()
  const [pathname, search = ''] = url.split('?')
  return { pathname, search: search ? `?${search}` : '', hash: '', state: null, key: url }
}

type SearchParamsInit = URLSearchParams | string[][] | Record<string, string> | string

const listeners = new Set<() => void>()
const readParams = () => new URLSearchParams(window.location.search)

/**
 * Client-side query-string state (shop filters, tracking ids, checkout step).
 *
 * The demo catalog lives in localStorage rather than the database, so filter
 * changes stay on the client: the URL is updated with replaceState and all
 * subscribers re-read it — same instant behaviour as the react-router hook,
 * no server round-trip. Once the catalog moves to Eloquent, switch this to
 * router.visit() so Laravel can filter and paginate server-side.
 */
export function useSearchParams(): [URLSearchParams, (init: SearchParamsInit) => void] {
  const [params, setParams] = useState<URLSearchParams>(readParams)
  useEffect(() => {
    const sync = () => setParams(readParams())
    listeners.add(sync)
    window.addEventListener('popstate', sync)
    return () => {
      listeners.delete(sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])
  const setSearch = (init: SearchParamsInit) => {
    const query = (init instanceof URLSearchParams ? init : new URLSearchParams(init)).toString()
    const url = query ? `${window.location.pathname}?${query}` : window.location.pathname
    window.history.replaceState(window.history.state, '', url)
    setParams(readParams())
    for (const fn of listeners) fn()
  }
  return [params, setSearch]
}
