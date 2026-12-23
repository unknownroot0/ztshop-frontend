import React from 'react'
import type { Product, Pattern } from '../lib/types'

/** Initials for the crest badge, e.g. "FC Barcelona" -> "FCB" */
function crestText(team: string): string {
  const clean = team.replace(/^(FC|AC)\s+/i, '').replace(/\s+(FC|Club)$/i, '')
  const words = clean.split(/\s+/).filter(Boolean)
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase()
  return words.slice(0, 3).map((w) => w[0]).join('').toUpperCase()
}

/** Relative luminance of a hex colour (0–255 scale). */
function luminance(hex: string): number {
  const m = hex.replace('#', '')
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m
  const r = parseInt(full.slice(0, 2), 16) || 0
  const g = parseInt(full.slice(2, 4), 16) || 0
  const b = parseInt(full.slice(4, 6), 16) || 0
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const BODY_PATH =
  'M155 32 C130 40 110 50 94 64 L40 150 L94 198 L120 170 L120 412 Q120 430 138 430 L262 430 Q280 430 280 412 L280 170 L306 198 L360 150 L306 64 C290 50 270 40 245 32 C232 56 168 56 155 32 Z'

function PatternFill({ p, id }: { p: Product; id: string }) {
  const { primary, secondary, pattern } = p.kit
  switch (pattern as Pattern) {
    case 'stripes':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={120 + i * 40} y="0" width="20" height="460" fill={secondary} />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <rect key={'s' + i} x={140 + i * 40} y="0" width="20" height="460" fill={primary} opacity="0.35" />
          ))}
        </>
      )
    case 'hoops':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x="0" y={150 + i * 48} width="400" height="24" fill={secondary} />
          ))}
        </>
      )
    case 'sash':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          <path d="M310 40 L360 40 L120 430 L70 430 Z" fill={secondary} />
        </>
      )
    case 'half':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          <rect x="150" y="0" width="100" height="460" fill={secondary} />
        </>
      )
    case 'center':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          <rect x="186" y="0" width="28" height="460" fill={secondary} />
        </>
      )
    case 'gradient':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          <rect x="0" y="0" width="400" height="460" fill={`url(#grad-${id})`} />
          <defs>
            <linearGradient id={`grad-${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={secondary} stopOpacity="0.85" />
              <stop offset="45%" stopColor={secondary} stopOpacity="0.15" />
              <stop offset="100%" stopColor={secondary} stopOpacity="0.6" />
            </linearGradient>
          </defs>
        </>
      )
    case 'shoulder':
      return (
        <>
          <rect x="0" y="0" width="400" height="460" fill={primary} />
          <path d="M0 0 H400 V96 C300 118 100 118 0 96 Z" fill={secondary} />
        </>
      )
    default:
      return <rect x="0" y="0" width="400" height="460" fill={primary} />
  }
}

interface Props {
  product: Product
  view?: 'front' | 'back' | 'fabric' | 'collar'
  name?: string
  number?: string
  className?: string
}

export default function JerseySVG({ product, view = 'front', name, number, className }: Props) {
  const inst = React.useId().replace(/[:]/g, '')
  const id = `${product.id}-${inst}`
  const { primary, secondary, numberColor } = product.kit
  const crest = crestText(product.team)
  const isLight = luminance(primary) > 140
  const sponsorColor = isLight ? 'rgba(10,10,12,0.85)' : 'rgba(255,255,255,0.92)'
  const trimColor = product.kit.pattern === 'plain' ? secondary : 'rgba(255,255,255,0.65)'

  if (view === 'fabric') {
    return (
      <svg viewBox="0 0 400 460" className={className} role="img" aria-label="Fabric detail">
        <defs>
          <clipPath id={`fb-${id}`}><rect x="40" y="40" width="320" height="380" rx="18" /></clipPath>
        </defs>
        <rect x="40" y="40" width="320" height="380" rx="18" fill={primary} />
        <g clipPath={`url(#fb-${id})`} transform="scale(1.6) translate(-75 -85)">
          <PatternFill p={product} id={id + '-f'} />
        </g>
        <rect x="40" y="40" width="320" height="380" rx="18" fill="url(#weave)" opacity="0.5" />
        <defs>
          <pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 8 L8 0" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="40" y="40" width="320" height="380" rx="18" fill="none" stroke="rgba(255,255,255,0.14)" />
        <text x="200" y="445" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="13" fontFamily="Oswald, sans-serif" letterSpacing="4">MICRO-POLYESTER MESH</text>
      </svg>
    )
  }

  if (view === 'collar') {
    return (
      <svg viewBox="0 0 400 460" className={className} role="img" aria-label="Collar detail">
        <g transform="translate(-60 -60) scale(1.55)">
          <g clipPath={`url(#clip-${id})`}>
            <PatternFill p={product} id={id + '-c'} />
          </g>
          <clipPath id={`clip-${id}`}><path d={BODY_PATH} /></clipPath>
          <path d={BODY_PATH} fill="none" stroke={trimColor} strokeWidth="7" opacity="0" />
          <path d="M155 32 C168 56 232 56 245 32 C238 60 224 74 200 74 C176 74 162 60 155 32 Z" fill={trimColor} />
          <path d="M155 32 C168 56 232 56 245 32" fill="none" stroke={trimColor} strokeWidth="10" strokeLinecap="round" />
        </g>
        <text x="200" y="445" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="13" fontFamily="Oswald, sans-serif" letterSpacing="4">RIBBED COMFORT COLLAR</text>
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 400 460" className={className} role="img" aria-label={product.name}>
      <defs>
        <clipPath id={`jc-${id}`}><path d={BODY_PATH} /></clipPath>
        <radialGradient id={`shade-${id}`} cx="30%" cy="18%" r="90%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
        </radialGradient>
        <linearGradient id={`sheen-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.10" />
          <stop offset="35%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="70%" stopColor="#000000" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
        <path id={`arc-${id}`} d="M132 148 Q200 112 268 148" fill="none" />
      </defs>

      <ellipse cx="200" cy="447" rx="130" ry="10" fill="rgba(0,0,0,0.35)" />

      <g clipPath={`url(#jc-${id})`}>
        <PatternFill p={product} id={id} />
        {view === 'front' ? (
          <>
            {/* crest badge */}
            <g transform="translate(148 118)">
              <path d="M0 -17 L17 -10 L17 6 Q17 16 0 22 Q-17 16 -17 6 L-17 -10 Z" fill={isLight ? 'rgba(10,10,12,0.85)' : 'rgba(255,255,255,0.92)'} />
              <path d="M0 -17 L17 -10 L17 6 Q17 16 0 22 Q-17 16 -17 6 L-17 -10 Z" fill="none" stroke={secondary} strokeWidth="2.5" />
              <text x="0" y="6" textAnchor="middle" fontSize="13" fontWeight="700" fontFamily="Anton, sans-serif" fill={isLight ? '#ffffff' : '#0a0a0c'}>{crest}</text>
            </g>
            {/* maker mark */}
            <path d="M238 96 l8 -14 l8 14 l-8 6 z" fill={isLight ? 'rgba(10,10,12,0.85)' : '#e5152c'} />
            {/* sponsor */}
            <text x="200" y="205" textAnchor="middle" fontSize="17" fontWeight="800" fontFamily="Oswald, sans-serif" letterSpacing="5" fill={sponsorColor}>ZERO TWO</text>
            <text x="200" y="226" textAnchor="middle" fontSize="8" fontFamily="Oswald, sans-serif" letterSpacing="6" fill={sponsorColor} opacity="0.7">SHOP · DHAKA</text>
            {/* hem accent */}
            <path d="M120 402 H280" stroke={trimColor} strokeWidth="4" />
          </>
        ) : (
          <>
            {/* name arc */}
            {name ? (
              <text fontSize="26" fontWeight="700" fontFamily="Oswald, sans-serif" fill={numberColor} letterSpacing="6">
                <textPath href={`#arc-${id}`} startOffset="50%" textAnchor="middle">{name.toUpperCase()}</textPath>
              </text>
            ) : null}
            <text x="200" y="300" textAnchor="middle" fontSize={number && number.length > 1 ? '104' : '116'} fontWeight="800" fontFamily="Anton, sans-serif" fill={numberColor}>
              {number || '10'}
            </text>
            <path d="M120 402 H280" stroke={trimColor} strokeWidth="4" />
          </>
        )}
        {/* lighting */}
        <rect x="0" y="0" width="400" height="460" fill={`url(#sheen-${id})`} />
        <rect x="0" y="0" width="400" height="460" fill={`url(#shade-${id})`} />
      </g>

      {/* collar band */}
      <path d="M155 32 C168 56 232 56 245 32 C238 60 224 74 200 74 C176 74 162 60 155 32 Z" fill={trimColor} />
      <path d="M155 32 C168 56 232 56 245 32" fill="none" stroke={trimColor} strokeWidth="9" strokeLinecap="round" />
      {/* sleeves trim */}
      <path d="M40 150 L94 198" stroke={trimColor} strokeWidth="6" opacity={product.kit.pattern === 'plain' ? 1 : 0.55} />
      <path d="M360 150 L306 198" stroke={trimColor} strokeWidth="6" opacity={product.kit.pattern === 'plain' ? 1 : 0.55} />
      {/* outline */}
      <path d={BODY_PATH} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="2" />
    </svg>
  )
}
