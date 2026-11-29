import Logo from '../components/Logo.jsx'
import ThemeButton from '../components/ThemeButton.jsx'
import { Notice, primaryButton } from '../components/ui.jsx'
import { HOME_PATH } from '../utils/routes.js'

// Shown for any path that isn't a page, whether or not someone is logged in,
// so a bad link never asks for a login first. "/" is the homepage when logged
// in and the landing page when not.
export default function NotFound() {
  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href={HOME_PATH} className="group flex items-center gap-2 rounded-xl">
            <Logo className="h-9 w-9" />
            <span className="text-xl font-extrabold tracking-tight text-ink">NUMeet</span>
          </a>
          <ThemeButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Notice icon="🧭" title="Page not found">
          <p>This link doesn’t go anywhere. Check the address, or head back to NUMeet.</p>
          <a href={HOME_PATH} className={primaryButton}>
            Back to NUMeet
          </a>
        </Notice>
      </main>
    </div>
  )
}
