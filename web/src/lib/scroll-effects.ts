// Site-wide scroll behaviour, taken from behaviors/scroll-effects.ts of the KmerHosting website:
// the header hides while scrolling down, a line follows the reading position, the page glides on
// wheel and touch input, and content below the fold fades in. Plain DOM code. Nothing is hidden
// before JavaScript runs, and visitors who ask for reduced motion get no motion.

const REVEAL_SELECTOR = 'main section .cds--css-grid > *'
const STAGGER_SELECTOR = '.service-grid > *, .article-grid > *'

function installScrollState() {
  const root = document.documentElement
  const progress = document.querySelector<HTMLElement>('.kh-scroll-progress')
  let lastY = window.scrollY
  let frame = 0
  let scrolled = false
  let navHidden = false
  let lastProgress = -1
  let lastFooter = -1

  // Layout facts are measured only when the page size changes, never while scrolling.
  let maxScroll = 0
  let footerTop = Infinity
  let footerHeight = 1
  let footerMark: HTMLElement | null = null
  const measure = () => {
    maxScroll = root.scrollHeight - window.innerHeight
    const footer = document.querySelector('.site-footer')
    footerMark = document.querySelector<HTMLElement>('.site-footer__mark')
    if (footer) {
      const rect = footer.getBoundingClientRect()
      footerTop = rect.top + window.scrollY
      footerHeight = Math.min(rect.height, window.innerHeight) || 1
    }
  }

  // Scroll-linked values go on the two elements that use them. Writing them on <html>
  // would invalidate the style of the whole page on every scrolled frame.
  const update = () => {
    frame = 0
    const y = window.scrollY

    const ratio = maxScroll > 0 ? Math.min(1, y / maxScroll) : 0
    if (progress && Math.abs(ratio - lastProgress) > 0.0005) {
      lastProgress = ratio
      progress.style.setProperty('--kh-scroll-progress', ratio.toFixed(4))
    }

    const isScrolled = y > 8
    if (isScrolled !== scrolled) {
      scrolled = isScrolled
      root.classList.toggle('kh-scrolled', isScrolled)
    }

    // Footer arrival: 0 when the footer top meets the bottom of the screen, 1 once it is fully in view.
    if (footerMark) {
      const reveal = Math.min(1, Math.max(0, (y + window.innerHeight - footerTop) / footerHeight))
      if (Math.abs(reveal - lastFooter) > 0.002) {
        lastFooter = reveal
        footerMark.style.setProperty('--kh-footer-progress', reveal.toFixed(3))
      }
    }

    if (Math.abs(y - lastY) > 6) {
      const menuOpen = Boolean(document.querySelector('.cds--header [aria-expanded="true"]'))
      const hide = y > lastY && y > 160 && !menuOpen
      if (hide !== navHidden) {
        navHidden = hide
        root.classList.toggle('kh-nav-hidden', hide)
      }
      lastY = y
    }
  }

  const onScroll = () => {
    if (!frame) frame = window.requestAnimationFrame(update)
  }
  const onResize = () => {
    measure()
    onScroll()
  }

  measure()
  update()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize)
  resizeObserver?.observe(document.body)
}

function installSmoothScroll() {
  const root = document.documentElement
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const wheelEnabled = window.matchMedia('(pointer: fine)').matches
  const touchEnabled = navigator.maxTouchPoints > 0 || 'ontouchstart' in window
  if (!wheelEnabled && !touchEnabled) return

  // limit is the lowest scroll position; it is read on input events only, never inside the
  // animation frame, so gliding does not force a layout. base is the glide time constant in
  // ms and landing how much longer it gets on the way into the footer.
  const state = { current: window.scrollY, target: window.scrollY, running: false, limit: 0, base: 85, landing: 130 }
  // Soft landing: over the last stretch before the bottom of the page (the footer) each
  // step travels less and the glide lasts longer, so the page settles on the very bottom
  // instead of hitting it.
  const landingZone = () => Math.min(900, window.innerHeight)
  const maxScroll = () => root.scrollHeight - window.innerHeight
  const clamp = (value: number) => Math.min(maxScroll(), Math.max(0, value))
  const soften = (delta: number, from: number) => {
    const left = state.limit - from
    const zone = landingZone()
    return delta > 0 && left < zone ? 0.4 + 0.6 * Math.max(0, left) / zone : 1
  }
  const scrollTo = (top: number) => window.scrollTo({ top, behavior: 'instant' })
  const blocked = () => Boolean(document.querySelector('.cds--modal.is-visible, .cds--side-nav--expanded'))

  const canScrollInside = (element: Element | null, delta: number) => {
    let node = element
    while (node && node !== document.body && node !== root) {
      const style = getComputedStyle(node)
      if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
        if (delta > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true
        if (delta < 0 && node.scrollTop > 0) return true
      }
      node = node.parentElement
    }
    return false
  }

  let lastTime = 0
  const step = (time: number) => {
    if (!state.running) return
    // Frame-rate independent easing: the same glide at 60, 120 and 144 Hz.
    const dt = Math.min(64, lastTime ? time - lastTime : 16.7)
    lastTime = time
    const zone = landingZone()
    const near = Math.min(1, Math.max(0, 1 - (state.limit - state.current) / zone))
    state.current += (state.target - state.current) * (1 - Math.exp(-dt / (state.base + near * near * state.landing)))
    if (Math.abs(state.target - state.current) < 0.4) {
      state.current = state.target
      state.running = false
    }
    scrollTo(state.current)
    if (state.running) window.requestAnimationFrame(step)
  }
  const glide = () => {
    if (state.running) return
    state.running = true
    state.current = window.scrollY
    lastTime = 0
    window.requestAnimationFrame(step)
  }

  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
    if (blocked()) return
    const delta = event.deltaY * (event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? window.innerHeight : 1)
    if (canScrollInside(event.target as Element, delta)) return
    event.preventDefault()
    state.limit = maxScroll()
    const from = state.running ? state.target : window.scrollY
    state.base = 85
    state.landing = 130
    state.target = clamp(from + delta * soften(delta, from))
    glide()
  }

  // Touch. The gesture is decided on its first move: once the browser has started a native
  // scroll it no longer lets the page cancel it.
  const touch = { active: false, decided: false, native: false, startX: 0, startY: 0, lastY: 0, lastTime: 0, velocity: 0, target: null as Element | null }
  const onTouchStart = (event: TouchEvent) => {
    touch.active = event.touches.length === 1 && !blocked()
    if (!touch.active) return
    const point = event.touches[0]
    touch.decided = false
    touch.native = false
    touch.startX = point.clientX
    touch.startY = touch.lastY = point.clientY
    touch.lastTime = event.timeStamp
    touch.velocity = 0
    touch.target = event.target as Element
    // A finger on the page catches a running glide, as it catches native momentum.
    if (state.running) {
      state.running = false
      state.current = state.target = window.scrollY
    }
  }
  const onTouchMove = (event: TouchEvent) => {
    if (!touch.active) return
    if (event.touches.length !== 1) {
      touch.active = false
      return
    }
    const point = event.touches[0]
    if (!touch.decided) {
      touch.decided = true
      const dx = point.clientX - touch.startX
      const dy = touch.startY - point.clientY
      touch.native = !event.cancelable || Math.abs(dx) > Math.abs(dy)
        || canScrollInside(touch.target, dy)
        || (window.scrollY <= 0 && dy < 0)
      if (!touch.native) {
        state.limit = maxScroll()
        state.current = state.target = window.scrollY
      }
    }
    if (touch.native || !event.cancelable) return
    event.preventDefault()
    const delta = touch.lastY - point.clientY
    const elapsed = Math.max(1, event.timeStamp - touch.lastTime)
    touch.lastY = point.clientY
    touch.lastTime = event.timeStamp
    const moved = delta * soften(delta, state.target)
    // Velocity in px/ms, smoothed over the last few moves.
    touch.velocity = 0.8 * (moved / elapsed) + 0.2 * touch.velocity
    state.target = state.current = clamp(state.target + moved)
    scrollTo(state.current)
  }
  const onTouchEnd = (event: TouchEvent) => {
    if (!touch.active || touch.native || !touch.decided) {
      touch.active = false
      return
    }
    touch.active = false
    // A finger that rested before lifting does not fling.
    const velocity = event.timeStamp - touch.lastTime > 90 ? 0 : touch.velocity
    if (Math.abs(velocity) < 0.05) return
    state.limit = maxScroll()
    const from = window.scrollY
    // An exponential glide with time constant base travels velocity × base in total, so the
    // fling starts at the finger's speed and decays like native momentum.
    state.base = 480
    state.landing = 420
    const distance = velocity * state.base * soften(velocity, from)
    state.target = clamp(from + distance)
    glide()
  }
  const onTouchCancel = () => {
    touch.active = false
  }

  const onScroll = () => {
    if (!state.running) state.current = state.target = window.scrollY
  }

  if (wheelEnabled) {
    root.classList.add('kh-lerp')
    window.addEventListener('wheel', onWheel, { passive: false })
  }
  if (touchEnabled) {
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchCancel, { passive: true })
  }
  window.addEventListener('scroll', onScroll, { passive: true })
}

let observer: IntersectionObserver | null = null

/** Marks the content below the fold of the current page. Call it after each navigation. */
export function revealPage() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!('IntersectionObserver' in window)) return

  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('kh-revealed')
      observer?.unobserve(entry.target)
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })

  const mark = (element: Element, delay: number) => {
    if (!(element instanceof HTMLElement) || element.dataset.khReveal) return
    element.dataset.khReveal = 'true'
    const box = element.getBoundingClientRect()
    // Content already on screen stays put, and so does a block too tall to reach the threshold.
    if (box.top < window.innerHeight * 0.92 || box.height > window.innerHeight * 4) return
    element.style.setProperty('--kh-reveal-delay', `${delay}ms`)
    element.classList.add('kh-reveal')
    observer?.observe(element)
  }

  document.querySelectorAll(REVEAL_SELECTOR).forEach((element) => mark(element, 0))
  document.querySelectorAll(STAGGER_SELECTOR).forEach((element) => {
    const index = element.parentElement ? Array.prototype.indexOf.call(element.parentElement.children, element) : 0
    mark(element, Math.min(index, 8) * 70)
  })
}

let installed = false

export function installScrollEffects() {
  if (installed) return
  installed = true
  installScrollState()
  installSmoothScroll()
}

