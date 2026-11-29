// Path-based routes (no router library). Link with the path builders below,
// e.g. <a href={eventPath(id)}>, and App renders the page that matches.
// startRouting() (called once in main.jsx) makes those links switch pages
// without reloading. The host must answer every path with index.html: see
// public/_redirects (Netlify), and `npm run dev` / `npm run preview` already do.

import { useEffect, useState } from 'react'

export const HOME_PATH = '/'
export const NEW_EVENT_PATH = '/event/new'
export const SCHEDULE_PATH = '/schedule'
export const PROFILE_PATH = '/profile'
export const SETTINGS_PATH = '/settings'
export const LOGIN_PATH = '/login'
export const SIGNUP_PATH = '/signup'
export const eventPath = (eventId) => `/event/${encodeURIComponent(eventId)}`
export const editEventPath = (eventId) => `${eventPath(eventId)}/edit`
export const profilePath = (uid) => `${PROFILE_PATH}/${encodeURIComponent(uid)}`

// Turns a path like "/event/<id>/edit" into { page, ...params }.
export function parseRoute(path) {
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  const [section, id, action] = parts
  if (parts.length === 0) return { page: 'home' }
  if (section === 'event' && id === 'new' && parts.length === 2) return { page: 'new-event' }
  if (section === 'event' && parts.length === 2) return { page: 'event', eventId: id }
  if (section === 'event' && action === 'edit' && parts.length === 3) return { page: 'edit-event', eventId: id }
  if (section === 'schedule' && parts.length === 1) return { page: 'schedule' }
  if (section === 'settings' && parts.length === 1) return { page: 'settings' }
  if (section === 'login' && parts.length === 1) return { page: 'login' }
  if (section === 'signup' && parts.length === 1) return { page: 'signup' }
  // "/profile" is the logged-in user; "/profile/<uid>" is someone else's.
  if (section === 'profile' && parts.length <= 2) return { page: 'profile', uid: id ?? null }
  return { page: 'not-found' }
}

// pushState/replaceState don't fire any event, so navigate() and
// replaceRoute() send this one for useRoute(). Back/Forward fire popstate.
const ROUTE_EVENT = 'numeet:route'

// The current route, updated whenever the path changes.
export function useRoute() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onChange)
    window.addEventListener(ROUTE_EVENT, onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener(ROUTE_EVENT, onChange)
    }
  }, [])
  return parseRoute(path)
}

// Opens a page without reloading. Opening the page you're on adds no history entry.
export function navigate(path) {
  if (path === window.location.pathname + window.location.search) return
  window.history.pushState(null, '', path)
  window.dispatchEvent(new Event(ROUTE_EVENT))
}

// Swaps the current route without adding a history entry, so Back skips it.
export function replaceRoute(path) {
  window.history.replaceState(null, '', path)
  window.dispatchEvent(new Event(ROUTE_EVENT))
}

// Plain clicks on links to app pages switch pages in place instead of
// reloading. Ctrl/⌘/Shift/middle clicks, target="_blank", other sites, and
// paths that aren't pages (e.g. files in public/) are left to the browser.
function onLinkClick(event) {
  if (event.defaultPrevented || event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
  const url = new URL(link.href)
  if (url.origin !== window.location.origin || parseRoute(url.pathname).page === 'not-found') return
  event.preventDefault()
  navigate(url.pathname + url.search)
}

export function startRouting() {
  // Links from before paths (e.g. "/#/event/<id>") still open their page.
  // Other hashes (like Supabase's "#access_token=...") are left alone.
  const { hash } = window.location
  if (hash.startsWith('#/')) window.history.replaceState(null, '', hash.slice(1))
  document.addEventListener('click', onLinkClick)
}
