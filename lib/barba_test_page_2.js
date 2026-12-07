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

function barba_test_page_2() {
  console.log('barba_test_page_2.js is working')
}

// if (document.body.classList.contains('barba_test_page_2')) {
barba_test_page_2()
// }

export default barba_test_page_2
