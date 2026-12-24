import { createInertiaApp } from '@inertiajs/react'
import type { ResolvedComponent } from '@inertiajs/react'
import { createRoot } from 'react-dom/client'
import { StoreProvider } from './lib/store'
import '../css/app.css'

// Dynamic imports of every Inertia page (resources/js/Pages/**).
// ResolvedComponent = ComponentType & optional layout — Inertia v3's resolver
// contract. The runtime modules ({ default: Component }) are unwrapped by
// Inertia itself, so this cast only aligns the static types.
const PAGES = import.meta.glob('./Pages/**/*.tsx') as unknown as Record<
  string,
  () => Promise<ResolvedComponent>
>

createInertiaApp({
  title: (title) =>
    title ? `${title} · ZERO TWO SHOP` : 'ZERO TWO SHOP — Premium Football Jerseys Bangladesh',
  resolve: (name) => {
    const page = PAGES[`./Pages/${name}.tsx`]
    if (!page) {
      throw new Error(
        `Inertia page not found: ./Pages/${name}.tsx — expected resources/js/Pages/${name}.tsx`,
      )
    }
    return page()
  },
  setup({ el, App, props }) {
    if (!el) return
    createRoot(el).render(
      <StoreProvider>
        <App {...props} />
      </StoreProvider>,
    )
  },
  progress: { color: '#e5152c' },
})
