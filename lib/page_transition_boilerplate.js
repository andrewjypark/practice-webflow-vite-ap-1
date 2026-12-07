import '../src/styles/style.css'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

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
  }

  function initBeforeEnterFunctions(next) {
    nextPage = next || document

    // Runs before the enter animation
    // if (has('[data-something]')) initSomething();
  }

  function initAfterEnterFunctions(next) {
    nextPage = next || document

    // Runs after enter animation completes
    // if (has('[data-something]')) initSomething();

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

  // we're no longer going to call gsap direct tweens in the barba transition object. we're going to make it a nice helper function and that's what these helper functions are.

  function runPageOnceAnimation(next) {
    const tl = gsap.timeline()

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
      },
    })

    if (reducedMotion) {
      // Immediate swap behavior if user prefers reduced motion
      return tl.set(current, { autoAlpha: 0 })
    }

    tl.to(current, { autoAlpha: 0, duration: 0.4 })

    return tl
  }

  function runPageEnterAnimation(next) {
    const tl = gsap.timeline()

    if (reducedMotion) {
      // Immediate swap behavior if user prefers reduced motion
      tl.set(next, { autoAlpha: 1 })
      tl.add('pageReady')
      tl.call(resetPage, [next], 'pageReady')
      return new Promise((resolve) => tl.call(resolve, null, 'pageReady'))
    }

    tl.add('startEnter', 0.6)

    tl.fromTo(
      next,
      {
        autoAlpha: 0,
      },
      {
        autoAlpha: 1,
      },
      'startEnter'
    )

    tl.add('pageReady')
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

  const themeConfig = {
    light: {
      nav: 'dark',
      transition: 'light',
    },
    dark: {
      nav: 'light',
      transition: 'dark',
    },
  }

  // this function is going to help switch between different color themes.
  function applyThemeFrom(container) {
    const pageTheme = container?.dataset?.pageTheme || 'light'
    const config = themeConfig[pageTheme] || themeConfig.light

    document.body.dataset.pageTheme = pageTheme
    const transitionEl = document.querySelector('[data-theme-transition]')
    if (transitionEl) {
      transitionEl.dataset.themeTransition = config.transition
    }

    const nav = document.querySelector('[data-theme-nav]')
    if (nav) {
      nav.dataset.themeNav = config.nav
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
    var currentNodes = document.querySelectorAll('nav [data-barba-update]')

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
}

// if (document.body.classList.contains('page_transition_boilerplate')) {
page_transition_boilerplate()
// }

export default page_transition_boilerplate
