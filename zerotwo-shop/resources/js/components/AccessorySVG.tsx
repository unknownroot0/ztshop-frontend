import React from 'react'
import type { Product } from '../lib/types'

/** Flat premium studio illustration for non-jersey products. */
export default function AccessorySVG({ product, className }: { product: Product; className?: string }) {
  const inst = React.useId().replace(/[:]/g, '')
  const gid = `${product.id}-${inst}`
  const kind =
    product.id.includes('ball-pro') ? 'ball'
    : product.id.includes('ball-train') ? 'ball'
    : product.id.includes('boots') ? 'boots'
    : product.id.includes('gloves') ? 'gloves'
    : product.id.includes('scarf') ? 'scarf'
    : product.id.includes('cap') ? 'cap'
    : product.id.includes('bag') ? 'bag'
    : product.id.includes('bottle') ? 'bottle'
    : product.id.includes('jacket') ? 'jacket'
    : product.id.includes('pants') ? 'pants'
    : product.id.includes('armband') ? 'armband'
    : product.id.includes('cones') ? 'cones'
    : 'ball'

  const red = '#e5152c'
  const white = '#f6f6f4'
  const dark = '#101014'

  const illustrations: Record<string, React.ReactNode> = {
    ball: (
      <g>
        <circle cx="200" cy="230" r="110" fill={white} />
        <circle cx="200" cy="230" r="110" fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="3" />
        <path d="M200 168 L244 200 L227 250 L173 250 L156 200 Z" fill={dark} />
        <path d="M200 168 L200 120 M244 200 L288 186 M227 250 L258 288 M173 250 L142 288 M156 200 L112 186" stroke={dark} strokeWidth="4" fill="none" />
        <path d="M200 120 L288 186 L258 288 L142 288 L112 186 Z" fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth="3" />
        <path d="M92 262 Q200 302 308 262" stroke={red} strokeWidth="10" fill="none" opacity="0.85" />
        <path d="M96 196 Q200 156 304 196" stroke={red} strokeWidth="8" fill="none" opacity="0.85" />
      </g>
    ),
    boots: (
      <g>
        <path d="M84 262 C84 216 118 196 168 196 L252 196 C300 196 318 224 322 250 C326 272 314 284 292 284 L108 284 C92 284 84 276 84 262 Z" fill={dark} />
        <path d="M168 196 L160 284 M216 196 L212 284 M262 196 L264 284" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
        <path d="M252 196 C300 196 318 224 322 250 L262 250 Z" fill={red} opacity="0.9" />
        <path d="M100 284 H300 L310 302 L92 302 Z" fill="rgba(0,0,0,0.5)" />
        {[116, 152, 188, 224, 260].map((x) => <rect key={x} x={x} y="288" width="12" height="14" rx="3" fill={red} />)}
        <path d="M84 262 C84 216 118 196 168 196" fill="none" stroke={red} strokeWidth="6" />
      </g>
    ),
    gloves: (
      <g>
        <path d="M130 300 L130 190 Q130 150 160 150 Q172 150 174 164 L174 150 Q174 128 196 128 Q212 128 214 146 L214 148 Q218 132 236 134 Q252 136 252 156 L252 240 Q252 272 228 300 Z" fill={white} />
        <path d="M130 240 Q170 262 214 244 L214 300 L130 300 Z" fill={red} opacity="0.9" />
        <path d="M156 170 H236 M156 196 H236 M156 222 H236" stroke="rgba(0,0,0,0.1)" strokeWidth="4" />
        <path d="M252 300 L252 156 Q258 136 274 138 Q288 140 288 158 L288 268 Q288 290 274 300 Z" fill="rgba(255,255,255,0.35)" />
      </g>
    ),
    scarf: (
      <g>
        <path d="M60 160 L340 160 L340 208 L60 208 Z" fill={red} />
        <path d="M60 208 L340 208 L340 256 L60 256 Z" fill={dark} />
        <path d="M60 256 L340 256 L340 304 L60 304 Z" fill={red} />
        <path d="M60 304 L340 304 L340 312 L60 312 Z" fill={dark} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={80 + i * 32} y="160" width="16" height="152" fill="rgba(255,255,255,0.14)" />
        ))}
        <text x="200" y="240" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="26" fill={white} letterSpacing="4">ZERO TWO</text>
      </g>
    ),
    cap: (
      <g>
        <path d="M100 240 Q100 140 200 140 Q300 140 300 240 L300 252 L100 252 Z" fill={dark} />
        <path d="M300 240 Q360 240 372 268 Q376 278 366 280 L300 280 Z" fill={red} />
        <path d="M200 140 L200 252" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
        <text x="200" y="225" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="44" fill={red}>ZT</text>
        <path d="M100 252 L300 252 L300 262 L100 262 Z" fill="rgba(255,255,255,0.14)" />
        <circle cx="200" cy="152" r="10" fill={red} />
      </g>
    ),
    bag: (
      <g>
        <path d="M92 190 L308 190 L322 320 L78 320 Z" fill={dark} />
        <path d="M92 190 L308 190 L314 268 L86 268 Z" fill="rgba(255,255,255,0.06)" />
        <path d="M140 190 C140 130 260 130 260 190" stroke={red} strokeWidth="12" fill="none" />
        <rect x="150" y="236" width="100" height="44" rx="6" fill={red} />
        <text x="200" y="265" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="24" fill={white}>ZT</text>
        <path d="M78 320 L322 320 L322 332 L78 332 Z" fill="rgba(0,0,0,0.5)" />
      </g>
    ),
    bottle: (
      <g>
        <rect x="160" y="150" width="80" height="26" rx="8" fill={dark} />
        <rect x="172" y="128" width="56" height="24" rx="10" fill={red} />
        <path d="M156 176 L244 176 Q256 176 256 196 L256 320 Q256 336 240 336 L160 336 Q144 336 144 320 L144 196 Q144 176 156 176 Z" fill={white} />
        <rect x="144" y="230" width="112" height="70" fill={red} />
        <text x="200" y="273" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="22" fill={white}>ZERO TWO</text>
        <path d="M156 176 L244 176" stroke="rgba(0,0,0,0.14)" strokeWidth="4" />
      </g>
    ),
    jacket: (
      <g>
        <path d="M140 140 L110 156 Q92 166 88 190 L80 300 L128 306 L134 200 L134 320 L266 320 L266 200 L272 306 L320 300 L312 190 Q308 166 290 156 L260 140 L200 156 Z" fill={dark} />
        <path d="M200 156 L200 320" stroke="rgba(255,255,255,0.25)" strokeWidth="4" />
        <path d="M140 140 Q170 168 200 156 Q230 168 260 140" fill={red} />
        <path d="M80 210 Q94 206 108 214 M320 210 Q306 206 292 214" stroke={red} strokeWidth="8" fill="none" />
        <text x="200" y="240" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="26" fill="rgba(255,255,255,0.85)" letterSpacing="3">ZT</text>
        <rect x="180" y="264" width="40" height="10" rx="3" fill={red} />
      </g>
    ),
    pants: (
      <g>
        <path d="M140 140 L260 140 L268 300 L236 302 L200 210 L164 302 L132 300 Z" fill={dark} />
        <path d="M140 140 L260 140 L258 168 L142 168 Z" fill={red} />
        <path d="M200 210 L200 168" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
        <path d="M132 300 L164 302 M268 300 L236 302" stroke={red} strokeWidth="6" />
        <rect x="186" y="146" width="28" height="10" rx="3" fill={red} />
      </g>
    ),
    armband: (
      <g>
        <path d="M110 190 L290 190 L290 300 L110 300 Z" fill={red} />
        <path d="M110 190 L290 190 L290 220 L110 220 Z" fill="rgba(0,0,0,0.25)" />
        <path d="M110 270 L290 270 L290 300 L110 300 Z" fill="rgba(0,0,0,0.25)" />
        <text x="200" y="258" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="28" fill={white} letterSpacing="4">CAPTAIN</text>
        <rect x="272" y="210" width="18" height="46" rx="6" fill={white} opacity="0.9" />
      </g>
    ),
    cones: (
      <g>
        {[130, 200, 270].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i === 1 ? 0 : 40})`}>
            <path d="M0 300 L-38 300 L0 160 L38 300 Z" fill={red} transform="translate(0 10)" />
            <rect x="-46" y="308" width="92" height="14" rx="7" fill={red} />
            <path d="M0 180 L-24 300 L24 300 Z" fill="rgba(255,255,255,0.25)" />
          </g>
        ))}
      </g>
    ),
  }

  return (
    <svg viewBox="0 0 400 460" className={className} role="img" aria-label={product.name}>
      <defs>
        <radialGradient id={`ag-${gid}`} cx="50%" cy="40%" r="75%">
          <stop offset="0%" stopColor="#23232a" />
          <stop offset="100%" stopColor="#101013" />
        </radialGradient>
        <radialGradient id={`red-${gid}`} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="rgba(229,21,44,0.28)" />
          <stop offset="100%" stopColor="rgba(229,21,44,0)" />
        </radialGradient>
      </defs>
      <rect width="400" height="460" fill={`url(#ag-${gid})`} />
      <circle cx="200" cy="230" r="170" fill={`url(#red-${gid})`} />
      {illustrations[kind]}
      <ellipse cx="200" cy="440" rx="140" ry="10" fill="rgba(0,0,0,0.4)" />
    </svg>
  )
}
