'use client'

import { useState, useEffect, useRef, type CSSProperties } from 'react'
import Image from 'next/image'
import { submitLeadToDatabaseAndW3Forms } from '@/lib/submitLead'

const SNOWFLAKES = Array.from({ length: 52 }, (_, i) => {
  const left = ((i * 37 + 13) % 100) + ((i * 7) % 10) * 0.1
  const size = 3 + ((i * 11) % 6)
  const duration = 6.5 + ((i * 13) % 8) * 0.9
  const delay = -((i * 17) % 12) * 0.85
  const sway = (i % 2 === 0 ? 1 : -1) * (14 + ((i * 9) % 28))
  const opacity = 0.4 + ((i * 7) % 5) * 0.11
  const blur = i % 5 === 0 ? 1.5 : i % 3 === 0 ? 0.6 : 0
  return { id: i, left, size, duration, delay, sway, opacity, blur }
})

function SnowLayer({ flakes, zIndexClass }: { flakes: typeof SNOWFLAKES; zIndexClass: string }) {
  return (
    <div className={`fixed inset-0 ${zIndexClass} pointer-events-none overflow-hidden`} aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="newsletter-snowflake"
          style={
            {
              left: `${flake.left}%`,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              filter: flake.blur ? `blur(${flake.blur}px)` : undefined,
              '--snow-sway': `${flake.sway}px`,
              '--snow-opacity': flake.opacity,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

const NEWSLETTER_SUBMITTED_KEY = 'realty_chamber_newsletter_submitted'
const INITIAL_POPUP_DELAY_MS = 3000
const REPEAT_POPUP_DELAY_MS = 30000

function hasSubmittedNewsletter(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(NEWSLETTER_SUBMITTED_KEY) === 'true'
  } catch {
    return false
  }
}

function markNewsletterSubmitted(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(NEWSLETTER_SUBMITTED_KEY, 'true')
  } catch {
    // Ignore storage errors (e.g. restricted private browsing modes)
  }
}

export default function NewsletterModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hasSubmittedRef = useRef(false)

  // Schedule next popup 30 seconds after closing without submitting
  const scheduleNextPopup = () => {
    if (hasSubmittedRef.current || hasSubmittedNewsletter()) return
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      if (hasSubmittedRef.current || hasSubmittedNewsletter()) return
      setIsOpen(true)
    }, REPEAT_POPUP_DELAY_MS)
  }

  useEffect(() => {
    if (hasSubmittedNewsletter()) {
      hasSubmittedRef.current = true
      return
    }

    // Initial popup delay when user opens website
    timerRef.current = setTimeout(() => {
      if (hasSubmittedRef.current || hasSubmittedNewsletter()) return
      setIsOpen(true)
    }, INITIAL_POPUP_DELAY_MS)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  const handleClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    setIsOpen(false)
    setSubmitted(false)
    if (!hasSubmittedRef.current && !hasSubmittedNewsletter()) {
      scheduleNextPopup()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim()
    const trimmedMobile = mobile.trim()
    if (!trimmedEmail || !trimmedMobile) return

    // Persist submission immediately so refreshes or close clicks never re-open the modal
    hasSubmittedRef.current = true
    markNewsletterSubmitted()
    if (timerRef.current) clearTimeout(timerRef.current)

    // Submit lead to Supabase & W3Forms
    submitLeadToDatabaseAndW3Forms({
      email: trimmedEmail,
      phone: trimmedMobile,
      source: 'newsletter_modal',
      message: 'Subscribed to Rajasthan Real Estate Newsletter & Advisory',
    })

    // Mark as submitted
    setSubmitted(true)

    // Automatically close modal after showing thank you message without re-arming timer
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false)
      setSubmitted(false)
      setEmail('')
      setMobile('')
    }, 2500)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-md transition-opacity duration-300 overflow-hidden">
      <SnowLayer flakes={SNOWFLAKES.slice(0, 34)} zIndexClass="z-0" />

      {/* Outer Wrapper Allowing Corner Snow Caps to Overflow Cleanly */}
      <div
        className="relative z-10 w-full max-w-[900px] transform transition-all duration-300 animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-Left Corner Snow Mound */}
        <svg
          viewBox="0 0 180 42"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -top-[25px] sm:-top-[33px] left-2 sm:left-3 z-30 w-[135px] sm:w-[175px] h-auto drop-shadow-[0_4px_8px_rgba(15,23,42,0.2)]"
        >
          {/* Main snow mound base (soft ice blue shadow) */}
          <path
            d="M4 34C13 33 23 25 36 16C48 8 56 4 66 5C76 6 87 17 99 24C108 29 114 31 112 36C110 40 86 39 56 39C26 39 1 38 4 34Z"
            fill="#CFE2FF"
          />
          {/* Main snow mound bright highlight */}
          <path
            d="M7 33C15 31 25 24 37 16C48 8 56 5 65 6C74 7 84 16 96 23C104 28 109 30 108 33C102 35 80 35 54 35C30 35 12 35 7 33Z"
            fill="#FFFFFF"
          />
          {/* Secondary small snow mound */}
          <path
            d="M121 33C126 27 137 24 148 26C157 28 161 33 157 37C153 40 132 40 123 38C119 37 119 35 121 33Z"
            fill="#CFE2FF"
          />
          <path
            d="M123 33C128 28 138 25 147 27C154 28 157 32 155 34C150 36 132 36 123 35C121 34 122 34 123 33Z"
            fill="#FFFFFF"
          />
        </svg>

        {/* Top-Right Corner Snow Cap & Dripping Icicles */}
        <svg
          viewBox="0 0 230 58"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -top-[11px] sm:-top-[14px] -right-[4px] sm:-right-[6px] z-30 w-[165px] sm:w-[220px] h-auto drop-shadow-[0_4px_8px_rgba(15,23,42,0.18)]"
        >
          {/* Ice-blue shaded snow & icicle drips */}
          <path
            d="M8 14C14 8 28 7 42 10C56 13 68 8 84 8C100 8 112 12 126 9C142 5 158 3 176 7C193 11 209 16 218 24C224 30 226 37 221 39C217 40 214 33 208 29C201 25 194 28 189 27C183 26 177 22 170 25C163 28 160 34 155 34C150 34 149 27 142 27C135 27 132 39 126 39C120 39 119 28 112 28C104 28 100 48 94 48C88 48 86 30 78 30C70 30 67 45 61 45C55 45 53 28 45 28C37 28 34 40 28 40C22 40 20 26 13 24C7 22 4 18 8 14Z"
            fill="#CFE2FF"
          />
          {/* Pure white top snow layer */}
          <path
            d="M10 14C16 9 29 8 43 11C57 14 69 9 85 9C100 9 112 13 126 10C142 6 158 4 175 8C191 12 206 16 215 23C219 26 220 30 217 31C212 31 205 23 195 22C184 21 174 18 164 21C154 24 148 21 138 22C127 23 118 21 107 23C97 25 89 22 79 23C68 24 60 21 49 22C38 23 30 20 21 20C14 20 7 17 10 14Z"
            fill="#FFFFFF"
          />
        </svg>

        {/* Responsive Modal Container (max-w-[900px]) with Cream Background */}
        <div className="relative w-full max-h-[90vh] overflow-y-auto bg-[#F3F1EB] text-[#171717] rounded-2xl sm:rounded-3xl shadow-2xl border border-black/10 flex flex-col md:flex-row">
          {/* Cut / Close Button */}
          <button
            onClick={handleClose}
            aria-label="Close modal"
            className="absolute top-3 right-3 sm:top-4 sm:right-4 z-40 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-black/20 md:bg-black/10 text-[#171717] hover:bg-black/30 border border-black/10 transition-all cursor-pointer group shadow-sm"
          >
          <svg 
            width="18" 
            height="18" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2.2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            className="group-hover:scale-110 transition-transform"
          >
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        {/* Top/Left Light-Colored Image Visual Banner - Christmas Trees */}
        <div className="relative w-full md:w-5/12 h-44 sm:h-52 md:h-auto min-h-[180px] sm:min-h-[220px] md:min-h-[360px] overflow-hidden bg-[#E8E5DC]">
          <Image
            src="/images/newsletter_christmas_trees.jpg"
            alt="Realty Chamber Luxury Residence with Christmas Trees"
            fill
            sizes="(max-width: 768px) 100vw, 45vw"
            className="object-cover object-center scale-105 hover:scale-100 transition-transform duration-700"
            preload
          />
          {/* Soft Vignette Overlay keeping image light and vibrant */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent md:from-black/60 md:to-black/10" />
          
          <div className="absolute bottom-3.5 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 z-10">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.18em] font-semibold text-white bg-black/50 backdrop-blur-md px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full border border-white/20 inline-block mb-1 sm:mb-2">
              PRIVATE ADVISORY NETWORK
            </span>
            <p className="text-xs sm:text-sm text-white/90 font-light leading-snug">
              Curated Off-Market Properties & Investment Reports
            </p>
          </div>
        </div>

        {/* Bottom/Right Content & Form with Soft Christmas Trees Behind Form */}
        <div className="relative w-full md:w-7/12 p-5 sm:p-8 md:p-10 flex flex-col justify-center bg-[#F3F1EB] overflow-hidden">
          {/* Christmas Trees Background Layer Behind Form */}
          <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
            <Image
              src="/images/newsletter_christmas_trees.jpg"
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 55vw"
              className="object-cover object-[58%_55%] opacity-[0.22] scale-105"
            />
            <div className="absolute inset-0 bg-[#F3F1EB]/75 backdrop-blur-[1px]" />
          </div>

          <div className="relative z-10">
          {submitted ? (
            <div className="py-8 sm:py-12 text-center flex flex-col items-center justify-center gap-3 sm:gap-4 my-auto">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-300 flex items-center justify-center text-xl sm:text-2xl font-bold">
                ✓
              </div>
              <h3 className="text-xl sm:text-2xl font-medium text-[#171717] tracking-tight">Thank You!</h3>
              <p className="text-xs sm:text-sm text-gray-600 max-w-[280px] leading-relaxed">
                You’re now subscribed to our private real estate advisory network.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-4 sm:mb-6">
                <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-semibold text-gray-500 block mb-1">
                  NEWSLETTER & ADVISORY
                </span>
                <h3 className="text-xl sm:text-2xl md:text-3xl font-medium tracking-tight text-[#171717] leading-tight">
                  Get Rajasthan Real Estate Updates
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1.5 sm:mt-2.5 leading-relaxed">
                  Join Rajasthan’s top property investors. Receive direct alerts on high-yield assets, JV deals & advisory reports.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-4">
                {/* Mobile Number Field */}
                <div>
                  <label className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-gray-600 block mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98290 66382"
                    className="w-full bg-white border border-black/15 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-[#171717] placeholder:text-gray-400 focus:outline-none focus:border-black/60 focus:ring-1 focus:ring-black/20 transition-all shadow-sm"
                  />
                </div>

                {/* Email Address Field */}
                <div>
                  <label className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-gray-600 block mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-white border border-black/15 rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-[#171717] placeholder:text-gray-400 focus:outline-none focus:border-black/60 focus:ring-1 focus:ring-black/20 transition-all shadow-sm"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="mt-1 w-full bg-[#171717] text-[#F3F1EB] hover:bg-black font-bold py-3 sm:py-3.5 px-4 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md hover:shadow-xl active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                >
                  Get Exclusive Access
                  <span className="text-sm">→</span>
                </button>
              </form>
            </>
          )}
          </div>
        </div>
        </div>
      </div>

      <SnowLayer flakes={SNOWFLAKES.slice(34)} zIndexClass="z-20" />
    </div>
  )
}
