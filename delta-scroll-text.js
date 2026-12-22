/* DELTA text: reuses the scroll-linked colour wipe from the original intro.
   Only static content that has no existing GSAP text reveal is registered.
   This module does not animate layout, controls, images or SVG objects. */
import {i as gsap, r as ScrollTrigger} from './native/vendor-gsap-GRoENYFU.js';

gsap.registerPlugin(ScrollTrigger);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const initialized = new WeakSet();
const animations = new Map();
const selectors = [
  // The inquiry title is static so it is readable on direct navigation.
  '.delta-inquiry .inquiry-kicker',
  '.delta-inquiry .inquiry-copy',
  '.delta-coverage .coverage-office-label',
  '.delta-coverage .coverage-office h3',
  '.delta-coverage .coverage-office address',
  '#delta-footer .section-title',
  '#delta-footer .contact-line span',
  '#delta-footer .consultation-copy',
  '#delta-footer .privacy-note',
  '.catalog-card h3',
  '.catalog-card-description',
  '.catalog-empty p'
];

function add(element) {
  if (initialized.has(element) || !element.textContent.trim()) return;
  if (element.closest('.split-line, .split-line-p, .delta-intro')) return;
  initialized.add(element);
  if (reduceMotion.matches) return;
  const color = getComputedStyle(element).color;
  element.style.setProperty('--delta-final', color);
  element.classList.add('delta-scroll-wipe');
  // Footer labels sit at different heights, and the page ends before the
  // usual viewport-based reveal can finish. Give each label its own range.
  // Finish exactly at maxScroll: reversing scroll must immediately reverse
  // the reveal, without the unresponsive last 32px used in v1.8.
  const footer = element.closest('#delta-footer');
  const footerScroller = window.innerWidth <= 767 ? document.querySelector('.body-inner') : window;
  const trigger = footer ? {
    trigger: element,
    scroller: footerScroller,
    start: () => {
      const maximum = ScrollTrigger.maxScroll(footerScroller);
      const footerBox = footer.getBoundingClientRect();
      const elementBox = element.getBoundingClientRect();
      const offset = Math.max(0, elementBox.top - footerBox.top);
      const sectionHeight = footerBox.height;
      // Stagger reveals by actual label position while keeping enough scroll
      // distance for the last (privacy) line to animate before the page ends.
      const minimumDistance = Math.min(220, Math.max(125, sectionHeight * .54));
      const positionedStart = maximum - sectionHeight + offset * .58;
      return Math.max(0, Math.min(positionedStart, maximum - minimumDistance));
    },
    end: () => ScrollTrigger.maxScroll(footerScroller),
    scrub: true,
    invalidateOnRefresh: true
  } : {
    trigger: element,
    start: 'top 91%',
    end: 'top 67%',
    scrub: true,
    invalidateOnRefresh: true
  };
  const tween = gsap.fromTo(element, {'--delta-reveal': 30}, {
    '--delta-reveal': 100,
    ease: 'none',
    scrollTrigger: trigger
  });
  animations.set(element, tween);
}

function scan(root = document) {
  for (const selector of selectors) {
    if (root.matches?.(selector)) add(root);
    root.querySelectorAll(selector).forEach(add);
  }
}

function cleanDetached() {
  for (const [element, tween] of animations) {
    if (!element.isConnected) {
      tween.scrollTrigger?.kill();
      tween.kill();
      animations.delete(element);
    }
  }
}
function start() {
  scan();
  ScrollTrigger.refresh();
  const grid = document.querySelector('.catalog-grid');
  if (grid) {
    let queued = false;
    const observer = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        cleanDetached();
        scan(grid);
        ScrollTrigger.refresh();
      });
    });
    observer.observe(grid, {childList: true, subtree: true});
  }
}
if (document.body.dataset.sceneReady === 'true') start();
else {
  const ready = new MutationObserver(() => {
    if (document.body.dataset.sceneReady === 'true') {
      ready.disconnect();
      start();
    }
  });
  ready.observe(document.body, {attributes: true, attributeFilter: ['data-scene-ready']});
}
