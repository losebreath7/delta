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

export function initScrollScenes() {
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
    title.style.opacity = String(smooth(0, .1, progress))
    const decode = smooth(.12, .97, progress)
    for (let index = 0; index < count; index += 1) {
      const slot = slots[index]
      const char = slot.dataset.char
      if (char === ' ') continue
      const order = (index + 1) / count
      const locked = decode >= order
      const next = locked ? char : glyphs[Math.abs(Math.floor(progress * 30 + index * 4.1)) % glyphs.length]
      if (slot.textContent !== next) slot.textContent = next
      slot.classList.toggle('is-scrambling', !locked)
    }
  }

  if (reduced) return
  buildSlots()
  // The text enters at the bottom and finishes decoding at the centre.
  ScrollTrigger.create({
    trigger: title,
    start: 'center bottom',
    end: 'center center',
    onUpdate: self => scramble(self.progress),
    onRefresh: self => scramble(self.progress),
    onLeave: () => scramble(1),
    onLeaveBack: () => scramble(0)
  })
  window.addEventListener('resize', lockSlots)
  wipe(splitBreaks(document.querySelector('.who-message')))
  if (matchMedia('(max-width: 767px)').matches) return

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
