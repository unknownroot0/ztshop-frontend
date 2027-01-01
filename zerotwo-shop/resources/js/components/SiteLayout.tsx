import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, DocumentTitle } from '../lib/router'
import { ArrowUp } from 'lucide-react'
import Header, { AnnouncementBar } from './Header'
import Footer from './Footer'
import Toasts from './Toasts'
import { cx } from '../lib/utils'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const fn = () => setVisible(window.scrollY > 600)
    window.addEventListener('scroll', fn, { passive: true })
    return () => window.removeEventListener('scroll', fn)
  }, [])
  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={cx(
        'fixed bottom-6 right-6 z-[60] grid h-11 w-11 place-items-center border border-line bg-charcoal text-white shadow-2xl transition-all duration-300 hover:border-zred hover:bg-zred',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
      )}
    >
      <ArrowUp size={18} />
    </button>
  )
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <DocumentTitle />
      <ScrollToTop />
      <AnnouncementBar />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <BackToTop />
      <Toasts />
    </div>
  )
}
