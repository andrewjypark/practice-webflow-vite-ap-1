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

function barba_test_page_1() {
  console.log('barba_test_page_1.js is working')
  console.log('GSAP version:', gsap.version)

  barba.init({
    transitions: [
      {
        name: 'opacity-transition',
        leave(data) {
          // create your stunning leave animation here
          console.log('leave', data)
          console.log('current container:', data.current.container)

          //gsap animation
          return gsap.to(data.current.container, {
            opacity: 0,
            duration: 0.4,
            // we want to remove this one so the incoming container shows.
            onComplete: () => {
              data.current.container.remove()
            },
          })
        },
        enter(data) {
          // create your amazing enter animation here
          console.log('enter', data)
          console.log('next container:', data.next.container)

          //gsap animation
          return gsap.from(data.next.container, {
            opacity: 0,
            duration: 0.4,
          })
        },
      },
    ],
  })
}

// if (document.body.classList.contains('barba_test_page_1')) {
barba_test_page_1()
// }

export default barba_test_page_1
