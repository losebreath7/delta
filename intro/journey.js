import {i as gsap,r as ScrollTrigger} from '../native/vendor-gsap-GRoENYFU.js'

gsap.registerPlugin(ScrollTrigger)

function smooth(a, b, t) {
  if (t <= a) return 0
  if (t >= b) return 1
  const x = (t - a) / (b - a)
  return x * x * (3 - 2 * x)
}
function paintLine(line) {
  const color = getComputedStyle(line.parentElement).color
  line.style.setProperty('--color-final', color)
}

function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/).filter(Boolean)
  el.textContent = ''
  const holders = words.map((word, index) => {
    const span = document.createElement('span')
    span.textContent = word
    span.style.display = 'inline-block'
    el.appendChild(span)
    if (index < words.length - 1) el.appendChild(document.createTextNode(' '))
    return span
  })
  const groups = []
  let current = []
  let top = null
  for (const span of holders) {
    const next = span.offsetTop
    if (top === null || Math.abs(next - top) < 3) {
      current.push(span.textContent)
      top = next
    } else {
      groups.push(current)
      current = [span.textContent]
      top = next
    }
  }
  if (current.length) groups.push(current)
  el.textContent = ''
  return groups.map((group) => {
    const line = document.createElement('span')
    line.className = 'split-line'
    line.textContent = group.join(' ')
    el.appendChild(line)
    paintLine(line)
    return line
  })
}

function splitBreaks(el) {
  const parts = el.innerHTML.split(/<br\s*\/?>/i).map((part) => part.replace(/<[^>]+>/g, '').trim()).filter(Boolean)
  el.textContent = ''
  return parts.map((part) => {
    const line = document.createElement('span')
    line.className = 'split-line'
    line.textContent = part
    el.appendChild(line)
    paintLine(line)
    return line
  })
}

function wipe(lines) {
  lines.forEach((line, index) => {
    const shift = Math.min(index * 5, 20)
    gsap.fromTo(line, { '--bg-progress': 30 }, {
      '--bg-progress': 100,
      ease: 'none',
      scrollTrigger: {
        trigger: line,
        start: `top ${88 - shift}%`,
        end: `top ${62 - shift}%`,
        scrub: true
      }
    })
  })
}

export function initScrollScenes(planet) {
  const rise = document.querySelector('#hero-rise')
  const title = document.querySelector('#who-title')
  const source = title.dataset.text
  const glyphs = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ0123456789#%+-=<>[]'
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  let slots = []

  function lockSlots() {
    for (const slot of slots) {
      const char = slot.dataset.char
      const shown = slot.textContent
      slot.style.width = 'auto'
      slot.textContent = char === ' ' ? '\u00a0' : char
      slot.style.width = `${Math.ceil(slot.getBoundingClientRect().width)}px`
      slot.textContent = shown
    }
  }

  function buildSlots() {
    title.replaceChildren()
    slots = []
    for (const char of source) {
      const slot = document.createElement('span')
      slot.className = 'who-slot'
      slot.dataset.char = char
      slot.setAttribute('aria-hidden', 'true')
      slot.textContent = char === ' ' ? '\u00a0' : char
      title.appendChild(slot)
      slots.push(slot)
    }
    lockSlots()
    title.style.opacity = '0'
  }

  function scramble(progress) {
    const count = slots.length
    const fadeIn = smooth(0, 0.05, progress)
    const fadeOut = 1 - smooth(0.93, 1, progress)
    title.style.opacity = String(fadeIn * fadeOut)
    const decode = smooth(0.08, 0.34, progress)
    const scatter = smooth(0.66, 0.9, progress)
    for (let index = 0; index < count; index += 1) {
      const slot = slots[index]
      const char = slot.dataset.char
      if (char === ' ') continue
      const order = count <= 1 ? 0 : index / (count - 1)
      const locked = decode >= order && scatter <= order
      const next = locked ? char : glyphs[Math.abs(Math.floor(progress * 96 + index * 4.1)) % glyphs.length]
      if (slot.textContent !== next) slot.textContent = next
      slot.classList.toggle('is-scrambling', !locked)
    }
  }

  function coverPlanet(covered) {
    rise.dataset.covered = covered ? '1' : '0'
    if (covered) planet.pause()
    else planet.resume()
  }

  // Keep the original curve and letter decode on phones, without the
  // long pinned desktop scene or scroll-dependent hidden body copy.
  if (matchMedia('(max-width: 767px)').matches) {
    title.textContent = source
    if (!reduced) {
      buildSlots()
      // Decode quickly as the title arrives, then leave it legible.
      // Reverse scrolling runs the same original scrambling mechanic back.
      const run = document.querySelector('.who-run')
      const decode = (progress) => scramble(.05 + .36 * progress)
      ScrollTrigger.create({
        trigger: run,
        start: 'top 100%',
        end: 'top 72%',
        scrub: true,
        onUpdate: self => decode(self.progress),
        onLeave: () => decode(1),
        onLeaveBack: () => decode(0)
      })
      gsap.fromTo(rise, { yPercent: 14 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: run, start: 'top bottom', end: 'top 50%', scrub: true }
      })
      document.fonts.ready.then(() => { lockSlots(); ScrollTrigger.refresh() })
      window.addEventListener('resize', lockSlots)
    }
    return
  }

  if (reduced) {
    title.textContent = source
    return
  }

  buildSlots()
  if (window.innerWidth > 767) {
    gsap.fromTo(rise, {
      yPercent: 30,
      scaleX: 1.2,
      scaleY: 0.7,
      transformOrigin: '50% 100%'
    }, {
      yPercent: 0,
      scaleX: 1.2,
      scaleY: 0.7,
      transformOrigin: '50% 100%',
      duration: 1,
      ease: 'expo.out',
      delay: 0.3
    })
  }
  document.fonts.ready.then(() => {
    lockSlots()
    ScrollTrigger.refresh()
  })

  ScrollTrigger.create({
    trigger: '.intro-overlap-bg',
    start: 'top 20%',
    onEnter: () => coverPlanet(true),
    onEnterBack: () => coverPlanet(true),
    onLeaveBack: () => coverPlanet(false)
  })
  const run = document.querySelector('.who-run')
  const narrow = () => matchMedia('(max-width: 1100px)').matches
  const whoStart = () => {
    if (narrow()) return 'top 78%'
    const shift = Math.round(run.offsetHeight * 0.3 - window.innerHeight * 0.42)
    return `top top-=${Math.max(shift, 0)}`
  }
  const heroStick = document.querySelector('.hero-stick')
  gsap.to('.hero-copy, .hero-planet', {
    y: () => narrow() ? 0 : -heroStick.offsetHeight,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero-stick-wrap',
      start: 'top top',
      endTrigger: run,
      end: whoStart,
      scrub: true,
      invalidateOnRefresh: true
    }
  })
  ScrollTrigger.create({
    trigger: run,
    start: whoStart,
    end: () => narrow() ? 'bottom 32%' : `bottom ${Math.round(window.innerHeight * 0.7)}`,
    scrub: true,
    onUpdate: (self) => scramble(self.progress),
    onLeaveBack: () => scramble(0)
  })
  window.addEventListener('resize', () => lockSlots())

  wipe(splitBreaks(document.querySelector('.about-title')))
  wipe(splitWords(document.querySelector('.about-desc')))
  document.querySelectorAll('.stat').forEach((item) => {
    gsap.fromTo(item, { y: 80, autoAlpha: 0 }, {
      y: 0,
      autoAlpha: 1,
      ease: 'none',
      scrollTrigger: { trigger: item, start: 'top 92%', end: 'top 68%', scrub: true }
    })
    wipe([...item.querySelectorAll('b, span:not(.stat-line)')].map((node) => {
      const line = document.createElement('span')
      line.className = 'split-line'
      while (node.firstChild) line.appendChild(node.firstChild)
      node.appendChild(line)
      paintLine(line)
      return line
    }))
    const rule = item.querySelector('.stat-line')
    gsap.fromTo(rule, { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: item, start: 'top 84%', end: 'top 64%', scrub: true }
    })
  })
  const button = document.querySelector('.about-col .btn')
  gsap.fromTo(button, { y: 80, autoAlpha: 0 }, {
    y: 0,
    autoAlpha: 1,
    ease: 'none',
    scrollTrigger: { trigger: button, start: 'top 96%', end: 'top 78%', scrub: true }
  })
}
