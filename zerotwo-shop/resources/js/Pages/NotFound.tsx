import SiteLayout from '../components/SiteLayout'
import { Link } from '../lib/router'

export default function NotFound() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-xl px-4 py-24 text-center md:py-32">
        <p className="font-display text-[64px] leading-none md:text-[96px]">
          4<span className="text-zred">0</span>4
        </p>
        <h1 className="h-display mt-4 text-3xl md:text-4xl">Full-time whistle</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-neutral-400">
          The page you are looking for was substituted. Head back to the shop — the kits are still on the pitch.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn btn-red">Back to Home</Link>
          <Link to="/shop" className="btn btn-ghost">Browse kits</Link>
        </div>
      </div>
    </SiteLayout>
  )
}
