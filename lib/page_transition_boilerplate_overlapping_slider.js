// PAGE TRANSITION - OVERLAPPING SLIDER

import '../src/styles/styles_from_osmo.css'
import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'

/** Sticky Scroll interaciton.
 * This one works with shorter sections.
 */

gsap.registerPlugin(SplitText)
// gsap.registerPlugin(GSDevTools)
gsap.registerPlugin(ScrollTrigger)

// make the mobile size stay the same
ScrollTrigger.normalizeScroll(true)
// ScrollTrigger.config({
//   ignoreMobileResize: true,
// });

// Store original states globally
let splitInstances = []
let originalContent = {}

function page_transition_boilerplate() {
  console.log('page_transition_boilerplate.js is working')
  console.log('GSAP version:', gsap.version)

  // -----------------------------------------
  // OSMO PAGE TRANSITION BOILERPLATE
  // -----------------------------------------

  gsap.registerPlugin(CustomEase)

  // this is telling browser that it doesn't have to worry about restoring scroll position when navigating between pages. can keep or not keep.
  history.scrollRestoration = 'manual'

  // if you include lenis, you can call this instance.
  let lenis = null
  // useful for next lesson
  let nextPage = document
  let onceFunctionsInitialized = false

  // two global checks. one if it has lenis connected.
  const hasLenis = typeof window.Lenis !== 'undefined'
  // another check to see if scrolltrigger is connected.
  const hasScrollTrigger = typeof window.ScrollTrigger !== 'undefined'

  // this is a check for if user prefers reduced motion. important for accessibility.
  const rmMQ = window.matchMedia('(prefers-reduced-motion: reduce)')
  let reducedMotion = rmMQ.matches
  rmMQ.addEventListener?.('change', (e) => (reducedMotion = e.matches))
  rmMQ.addListener?.((e) => (reducedMotion = e.matches))

  // this has helper is going to check if our next page has certain elements and certain functions.
  const has = (s) => !!nextPage.querySelector(s)

  // global variables for a stagger and duration default value.
  let staggerDefault = 0.05
  let durationDefault = 0.6

  // you can set the custom ease as the default here.
  CustomEase.create('osmo', '0.625, 0.05, 0, 1')
  gsap.defaults({ ease: 'osmo', duration: durationDefault })

  // -----------------------------------------
  // FUNCTION REGISTRY
  // -----------------------------------------

  function initOnceFunctions() {
    initLenis()
    if (onceFunctionsInitialized) return
    onceFunctionsInitialized = true

    // Runs once on first load
    // if (has('[data-something]')) initSomething();

    // initializing here because cursor is outside of the main in the html
    initBasicCustomCursor()
  }

  function initBeforeEnterFunctions(next) {
    // this allows you to scope elements in the next container.
    nextPage = next || document

    // Runs before the enter animation
    // if (has('[data-something]')) initSomething();

    // MOVED HERE from initAfterEnterFunctions: the incoming container is already in the
    // DOM at this point (beforeEnter fires before the reveal tween), just sitting
    // off-screen at xPercent: 100 — translateX doesn't affect layout, so offsetWidth
    // measurements in recalc() are accurate here. Running it this early means the slides
    // are already scaled/rotated into their overlapping positions before the container
    // slides into view, instead of snapping into place after reveal (visible jitter).
    if (has('[data-overlap-slider-init]')) initOverlappingSlider()
  }

  function initAfterEnterFunctions(next) {
    nextPage = next || document

    // Runs after enter animation completes
    // if (has('[data-something]')) initSomething();
    // if (has('.class')) initSomething()

    if (hasLenis) {
      lenis.resize()
    }

    if (hasScrollTrigger) {
      ScrollTrigger.refresh()
    }
  }

  // -----------------------------------------
  // PAGE TRANSITIONS
  // -----------------------------------------

  function initWelcomingWordsLoader() {
    // we moved the function content that was here into the runPageOnceAnimation.
  }

  // we're no longer going to call gsap direct tweens in the barba transition object. we're going to make it a nice helper function and that's what these helper functions are.

  function runPageOnceAnimation(next) {
    const loadingContainer = document.querySelector('[data-loading-container]')
    if (!loadingContainer) return // Stop animation when no [data-loading-words] is found

    const loadingWords = loadingContainer.querySelector('[data-loading-words]')
    const wordsTarget = loadingWords.querySelector(
      '[data-loading-words-target]'
    )
    const words = loadingWords
      .getAttribute('data-loading-words')
      .split(',')
      .map((w) => w.trim())

    const tl = gsap.timeline()

    tl.set(loadingWords, {
      yPercent: 50,
    })

    tl.to(loadingWords, {
      opacity: 1,
      yPercent: 0,
      duration: 1,
      ease: 'Expo.easeInOut',
    })

    words.forEach((word) => {
      tl.call(
        () => {
          wordsTarget.textContent = word
        },
        null,
        '+=0.15'
      )
    })

    tl.to(loadingWords, {
      opacity: 0,
      yPercent: -75,
      duration: 0.8,
      ease: 'Expo.easeIn',
    })

    tl.to(
      loadingContainer,
      {
        autoAlpha: 0,
        duration: 0.6,
        ease: 'Power1.easeInOut',
      },
      '+ -0.2'
    )

    tl.call(
      () => {
        resetPage(next)
      },
      null,
      0
    )

    return tl
  }

  function runPageLeaveAnimation(current, next) {
    const tl = gsap.timeline({
      onComplete: () => {
        current.remove()

        // FIX: the incoming container is set to position:fixed in beforeEnter (below), so it
        // contributes zero height to the document until that's cleared — which otherwise
        // doesn't happen until resetPage() fires at the very end of the enter timeline
        // ("pageReady"). That left a gap, right here at current.remove(), where NEITHER
        // container was contributing height to the page: the old one just got removed, and
        // the new one is still fixed. The document's scrollHeight would briefly collapse,
        // causing the vertical scrollbar to disappear and reappear a moment later — visible
        // as a small jitter, most noticeable on taller pages (like the one with the
        // overlapping slider). Clearing position here, the instant the old container leaves
        // the DOM, closes that gap so scrollHeight never collapses. resetPage() still runs
        // its own clearProps at pageReady too — harmless, since clearing already-cleared
        // props is a no-op, and it stays as a safety net for the first-load ("once") path.
        //
        // FIX: window.scrollTo(0,0) has to happen at this exact same moment, not later at
        // resetPage()/pageReady like it originally did. If you'd scrolled down on the
        // outgoing page, the document's scroll position stays at that old, scrolled-down
        // value until resetPage() resets it — so the instant clearProps above returns the
        // incoming container to normal flow, it would render at that old scroll position
        // (showing the new page "mid-scroll") for the gap until resetPage() catches up a
        // moment later and snaps it to the top. Resetting scroll here, paired with
        // clearProps, means the container is never in normal flow at a non-zero scroll
        // position. resetPage()'s own scrollTo(0,0) is a harmless no-op repeat after this.
        window.scrollTo(0, 0)
        gsap.set(next, { clearProps: 'position,top,left,right' })
      },
    })

    if (reducedMotion) {
      // Immediate swap behavior if user prefers reduced motion
      return tl.set(current, { autoAlpha: 0 })
    }

    tl.to(current, {
      // autoAlpha: 0,
      xPercent: -25,
      duration: 0.8,
      // commenting out duration:0.4 will have it use the default duration 0.6.
      // duration: 0.4,
    })

    return tl
  }

  function runPageEnterAnimation(next) {
    const tl = gsap.timeline()

    const heading = nextPage.querySelector('[data-heading-reveal]')

    if (reducedMotion) {
      // Immediate swap behavior if user prefers reduced motion
      tl.set(next, { autoAlpha: 1 })
      tl.add('pageReady')
      tl.call(resetPage, [next], 'pageReady')
      return new Promise((resolve) => tl.call(resolve, null, 'pageReady'))
    }

    // the 0.6 would be the delay here.
    // tl.add('startEnter', 0.6)
    // removing the delay
    tl.add('startEnter', 0)

    tl.fromTo(
      next,
      {
        // autoAlpha: 0,
        xPercent: 100,
      },
      {
        // autoAlpha: 1,
        xPercent: 0,
        duration: 0.8,
      },
      // after the previous tween completes, then put the header in.
      '>+=0.1'
    )

    // moving the pageReady here so users can scroll even before heading is ready.
    tl.add('pageReady')

    // if a page has a heading section, then run this.
    if (heading) {
      tl.from(
        heading,
        {
          yPercent: 100,
          autoAlpha: 0,
        },
        // 'startEnter+=1'
        // when the full tween completes, then it appears.
        '>+=0.1'
      )
    }

    // at that pageReady moment, we're going to call our helper function, resetPage that we saw in lesson 3.1
    tl.call(resetPage, [next], 'pageReady')

    return new Promise((resolve) => {
      tl.call(resolve, null, 'pageReady')
    })
  }

  // -----------------------------------------
  // BARBA HOOKS + INIT
  // -----------------------------------------

  // these are four hooks we use to do stuff in.

  barba.hooks.beforeEnter((data) => {
    // Position new container on top using position fixed.
    gsap.set(data.next.container, {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
    })

    // FIX: the outgoing (current) container has to stay in normal flow for its whole leave
    // animation (so the page's height doesn't collapse before it's removed — see the
    // position:fixed clearing fix in runPageLeaveAnimation's onComplete below), but that
    // means its xPercent:-25 slide-out transform is still an in-flow element's transform.
    // Browsers factor a transformed element's painted position into the document's
    // scrollable-overflow calculation, so sliding it left makes it paint past the left edge
    // of the page — which briefly shows a horizontal scrollbar until the element is removed.
    // Clipping horizontal overflow on the barba wrapper (body) for the transition's duration
    // hides that spillover without touching either container's vertical flow contribution.
    document.body.style.overflowX = 'hidden'

    // if we have lenis, we're going to stop the scroll so the page freezes.
    if (lenis && typeof lenis.stop === 'function') {
      lenis.stop()
    }

    initBeforeEnterFunctions(data.next.container)
    applyThemeFrom(data.next.container)
  })

  // we're going to destroy any scrolltrigger instances and then initialize them again in afterEnter.
  barba.hooks.afterLeave(() => {
    if (hasScrollTrigger) {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
    }
  })

  barba.hooks.enter((data) => {
    initBarbaNavUpdate(data)
  })

  barba.hooks.afterEnter((data) => {
    // Run page functions
    initAfterEnterFunctions(data.next.container)

    // Settle. if we have lenis we'll call a resize
    if (hasLenis) {
      lenis.resize()
      lenis.start()
    }

    if (hasScrollTrigger) {
      ScrollTrigger.refresh()
    }
  })

  barba.init({
    debug: true, // Set to 'false' in production
    // after 7 sec of waiting, it'll timeout and go to regular html so user doesn't wait forever.
    timeout: 7000,
    // if a transition is running, we can't override it and mess with transition.
    preventRunning: true,
    transitions: [
      {
        name: 'default',
        sync: true,

        // First load
        async once(data) {
          initOnceFunctions()

          return runPageOnceAnimation(data.next.container)
        },

        // Current page leaves
        async leave(data) {
          // normally we would do a gsap function in here but instead we're going to do the runPageLeaveAnimation function that covers it.
          return runPageLeaveAnimation(
            data.current.container,
            data.next.container
          )
        },

        // New page enters
        async enter(data) {
          return runPageEnterAnimation(data.next.container)
        },
      },
    ],
  })

  // -----------------------------------------
  // GENERIC + HELPERS
  // -----------------------------------------

  // Keys match the data-page-theme values set on each page's barba_main container in
  // Webflow (our two Variable Mode names, "base" and "color_set_2"), not the Osmo
  // boilerplate's original "light"/"dark" example names. Nav always mirrors the page's
  // own mode (no contrast-inversion), so there's no separate "nav" key here.
  const themeConfig = {
    base: {
      transition: 'base',
    },
    color_set_2: {
      transition: 'color_set_2',
    },
  }

  // this function is going to help switch between different color themes.
  function applyThemeFrom(container) {
    const pageTheme = container?.dataset?.pageTheme || 'base'
    const config = themeConfig[pageTheme] || themeConfig.base

    document.body.dataset.pageTheme = pageTheme
    const transitionEl = document.querySelector('[data-theme-transition]')
    if (transitionEl) {
      transitionEl.dataset.themeTransition = config.transition
    }

    // CHANGED FROM OSMO BOILERPLATE: the original just set a data-theme-nav attribute
    // value for custom CSS to key off. Our project uses Webflow Variable Modes instead
    // (base_theme / theme_color_set_2 are real mode-override combo classes), which only
    // apply through a class, not an attribute selector — so we swap the class instead.
    // Every nav property already bound to a Theme-collection variable in Designer then
    // re-resolves automatically, no custom CSS needed.
    const nav = document.querySelector('[data-theme-nav]')
    if (nav) {
      nav.classList.remove('base_theme', 'theme_color_set_2')
      nav.classList.add(
        pageTheme === 'color_set_2' ? 'theme_color_set_2' : 'base_theme'
      )
    }
  }

  // can change lenis settings here
  function initLenis() {
    if (lenis) return // already created
    if (!hasLenis) return

    lenis = new Lenis({
      lerp: 0.165,
      wheelMultiplier: 1.25,
    })

    if (hasScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update)
    }

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000)
    })

    gsap.ticker.lagSmoothing(0)
  }

  // cleans up new page.
  function resetPage(container) {
    window.scrollTo(0, 0)
    gsap.set(container, { clearProps: 'position,top,left,right' })

    // FIX: pairs with the overflow-x:hidden set on body in beforeEnter above — the
    // transition is fully settled by this point (pageReady), so it's safe to let the
    // horizontal overflow clip come off.
    document.body.style.overflowX = ''

    if (hasLenis) {
      lenis.resize()
      lenis.start()
    }
  }

  // if you're resizing window, it helps.
  function debounceOnWidthChange(fn, ms) {
    let last = innerWidth,
      timer
    return function (...args) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (innerWidth !== last) {
          last = innerWidth
          fn.apply(this, args)
        }
      }, ms)
    }
  }

  // any sibling of your main is not going to be changed when transitioning pages (like a nav).
  function initBarbaNavUpdate(data) {
    var tpl = document.createElement('template')
    tpl.innerHTML = data.next.html.trim()
    var nextNodes = tpl.content.querySelectorAll('[data-barba-update]')
    // CHANGED FROM OSMO BOILERPLATE: the original selector required a literal <nav> HTML
    // tag as an ancestor ('nav [data-barba-update]'). Our nav wrapper is a Webflow
    // Component instance whose root tag is a div, not <nav>, so that selector never
    // matched anything. Switched to a plain attribute selector with no tag/ancestor
    // dependency — safe as long as data-barba-update is only ever used outside the barba
    // container (nav/menu links), per the convention this function is built around.
    // var currentNodes = document.querySelectorAll('nav [data-barba-update]')
    var currentNodes = document.querySelectorAll('[data-barba-update]')

    currentNodes.forEach(function (curr, index) {
      var next = nextNodes[index]
      if (!next) return

      // Aria-current sync
      var newStatus = next.getAttribute('aria-current')
      if (newStatus !== null) {
        curr.setAttribute('aria-current', newStatus)
      } else {
        curr.removeAttribute('aria-current')
      }

      // Class list sync
      var newClassList = next.getAttribute('class') || ''
      curr.setAttribute('class', newClassList)
    })
  }

  // -----------------------------------------
  // YOUR FUNCTIONS GO BELOW HERE
  // -----------------------------------------

  // anything you want to add to your project like osmo resources or your own functions, you can put here.

  gsap.registerPlugin(Draggable, InertiaPlugin)

  function initOverlappingSlider() {
    // so the below code was original but instead of 'document', we want it to go to nextPage so it gets it for the next page. nextPage is a global variable that is going to be updated everytime a page changes.
    // const inits = document.querySelectorAll('[data-overlap-slider-init]')
    const inits = nextPage.querySelectorAll('[data-overlap-slider-init]')
    if (!inits.length) return

    inits.forEach(setupOverlappingSlider)

    function setupOverlappingSlider(init) {
      // --- attributes with defaults
      const minScale = +(init.getAttribute('data-scale') ?? 0.45)
      const maxRotation = +(init.getAttribute('data-rotate') ?? -8)
      const inertia = true

      const wrap = init.querySelector('[data-overlap-slider-collection]')
      const slider = init.querySelector('[data-overlap-slider-list]')
      const slides = Array.from(
        init.querySelectorAll('[data-overlap-slider-item]')
      )

      if (!wrap || !slider || !slides.length) {
        console.warn(
          'OverlappingSlider: missing required structure. Check Osmo Vault documentation please.'
        )
        return
      }

      wrap.style.touchAction = 'none'
      wrap.style.userSelect = 'none'

      let spacing = 0
      let slideW = 0
      let maxDrag = 0
      let dragX = 0
      let draggable

      // simple clamp that always uses latest maxDrag
      function clamp(value) {
        if (maxDrag <= 0) return 0
        return Math.min(Math.max(value, 0), maxDrag)
      }

      function update() {
        // move the whole list
        gsap.set(slider, { x: -dragX })

        // update each slide's overlap transform
        slides.forEach((slide, i) => {
          const threshold = i * spacing
          const local = Math.max(0, dragX - threshold)
          const t = spacing > 0 ? Math.min(local / spacing, 1) : 0

          gsap.set(slide, {
            x: local,
            scale: 1 - (1 - minScale) * t,
            rotation: maxRotation * t,
            transformOrigin: '75% center',
          })
        })
      }

      function recalc() {
        if (!slides.length) return

        // measure one slide to get width + margin-right as "gap"
        const style = getComputedStyle(slides[0])
        const gapRight = parseFloat(style.marginRight) || 0

        slideW = slides[0].offsetWidth
        spacing = slideW + gapRight
        maxDrag = spacing * (slides.length - 1)

        // keep dragX within new bounds
        dragX = clamp(dragX)
        update()

        if (draggable) {
          draggable.applyBounds({ minX: -maxDrag, maxX: 0 })
        }
      }

      // create draggable
      draggable = Draggable.create(slider, {
        type: 'x',
        bounds: { minX: -maxDrag, maxX: 0 }, // will be updated after recalc
        inertia,
        maxDuration: 1,
        snap: true
          ? (raw) => {
              // raw is the x value
              const d = clamp(-raw)
              const idx = spacing > 0 ? Math.round(d / spacing) : 0
              return -idx * spacing
            }
          : false,
        onDrag() {
          dragX = clamp(-this.x)
          update()
        },
        onThrowUpdate() {
          dragX = clamp(-this.x)
          update()
        },
      })[0]

      // recalc on resize
      const ro = new ResizeObserver(() => {
        recalc()
      })
      ro.observe(init)

      // keyboard navigation (arrow left/right)
      let active = false
      let currentIndex = 0

      // helper function to switch slides
      function goToSlide(idx) {
        idx = Math.max(0, Math.min(idx, slides.length - 1))
        currentIndex = idx

        const targetX = idx * spacing

        gsap.to(
          { value: dragX },
          {
            value: targetX,
            duration: 0.35,
            ease: 'power4.out',
            onUpdate: function () {
              dragX = this.targets()[0].value
              gsap.set(slider, { x: -dragX })
              update() // animate overlap transforms properly
            },
          }
        )

        wrap.setAttribute('aria-label', `Slide ${idx + 1} of ${slides.length}`)
      }

      // Observe visibility
      const io = new IntersectionObserver(
        (entries) => {
          active = entries[0].isIntersecting
        },
        {
          threshold: 0.25, // slider must be at least 25% visible
        }
      )

      io.observe(init)

      // Aria labels for accessibility
      wrap.setAttribute('role', 'region')
      wrap.setAttribute('aria-roledescription', 'carousel')
      wrap.setAttribute('aria-label', 'Testimonial slider')

      // key listener
      function onKey(e) {
        if (!active) return // only respond when slider in view

        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          goToSlide(currentIndex - 1)
        }

        if (e.key === 'ArrowRight') {
          e.preventDefault()
          goToSlide(currentIndex + 1)
        }
      }
      window.addEventListener('keydown', onKey)

      // initial layout
      recalc()
    }
  }

  // Initialize Overlapping Slider
  // document.addEventListener('DOMContentLoaded', function () {
  //   initOverlappingSlider()
  // })

  function initBasicCustomCursor() {
    gsap.set('.cursor', { xPercent: -50, yPercent: -50 })

    let xTo = gsap.quickTo('.cursor', 'x', { duration: 0.6, ease: 'power3' })
    let yTo = gsap.quickTo('.cursor', 'y', { duration: 0.6, ease: 'power3' })

    window.addEventListener('mousemove', (e) => {
      xTo(e.clientX)
      yTo(e.clientY)
    })
  }

  // Initialize Basic Custom Cursor
  // document.addEventListener('DOMContentLoaded', () => {
  //   initBasicCustomCursor()
  // })
}

// if (document.body.classList.contains('page_transition_boilerplate')) {
page_transition_boilerplate()
// }

export default page_transition_boilerplate
