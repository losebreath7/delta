import {i as gsap,r as ScrollTrigger} from '../native/vendor-gsap-GRoENYFU.js'

gsap.registerPlugin(ScrollTrigger)

// Text is handled by the shared reveal. Only decorative rules follow scroll.
export function initScrollScenes() {
  if (matchMedia('(prefers-reduced-motion: reduce), (max-width: 767px)').matches) return
  document.querySelectorAll('.stat-line').forEach(rule => {
    gsap.fromTo(rule, { scaleX: 0 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: rule, start: 'top 84%', end: 'top 64%', scrub: true }
    })
  })
}
