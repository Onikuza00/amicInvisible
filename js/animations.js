// Every GSAP animation of the quiz lives here. No DOM building, no quiz state.
import { launchConfetti } from './confetti.js';
import { prefersReducedMotion } from './motion.js';

// Seconds the answer reaction (shake / confetti) plays before the sheet covers it
const SHEET_DELAY = 0.6;
const REDUCED_MOTION_SPEED = 20;

let giftWiggle = null;
let isTransitioning = false;

export function setupMotion() {
  gsap.registerPlugin(SplitText);
  // Reduced motion keeps the same flow, but every tween ends almost instantly
  if (prefersReducedMotion) {
    gsap.globalTimeline.timeScale(REDUCED_MOTION_SPEED);
  }
}

/* ---------- Intro ---------- */

export function animateIntro() {
  const titleSplit = SplitText.create('#intro-title', { type: 'words', mask: 'words' });

  gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: startGiftWiggle })
    .from('#intro-eyebrow', { y: 20, autoAlpha: 0, duration: 0.5 })
    .from('#intro-gift', { scale: 0, rotation: -25, duration: 0.9, ease: 'back.out(1.8)' }, '<0.1')
    .from(titleSplit.words, { yPercent: 110, duration: 0.8, stagger: 0.06 }, '<0.2')
    .from(['#intro-text', '#start-button'], { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, '<0.3');
}

function startGiftWiggle() {
  if (prefersReducedMotion) return;

  giftWiggle = gsap.to('#intro-gift', {
    keyframes: { rotation: [0, -7, 6, -4, 3, 0] },
    duration: 0.9,
    ease: 'none',
    repeat: -1,
    repeatDelay: 2.2,
    transformOrigin: '50% 100%',
  });
}

export function stopGiftWiggle() {
  if (!giftWiggle) return;
  giftWiggle.kill();
  giftWiggle = null;
}

/* ---------- Page transition: the screen gets wrapped and unwrapped ---------- */

export function playWrapTransition({ onCovered, onReveal }) {
  // Ignore a second tap while the paper is already moving
  if (isTransitioning) return;
  isTransitioning = true;

  const overlay = document.querySelector('#wrap-transition');

  gsap.timeline({ onComplete: () => { isTransitioning = false; } })
    .set(overlay, { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0%)' })
    .to(overlay, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.inOut' })
    .fromTo('#wrap-ribbon', { scaleY: 0 }, { scaleY: 1, duration: 0.45, ease: 'power2.out' }, '-=0.3')
    .call(onCovered)
    .addLabel('reveal', '+=0.15')
    .call(onReveal, null, 'reveal')
    .to(overlay, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: 'power3.inOut' }, 'reveal')
    .set(overlay, { autoAlpha: 0 });
}

/* ---------- Question ---------- */

export function animateQuestionIn() {
  const titleSplit = SplitText.create('#question-title', { type: 'words', mask: 'words' });

  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('#counter-current', { yPercent: 100, duration: 0.6 })
    .from('.progress__item.is-current', { scale: 0, duration: 0.6, ease: 'back.out(3)' }, '<')
    .from(titleSplit.words, { yPercent: 110, duration: 0.7, stagger: 0.05 }, '<0.1')
    .from('.answer', {
      y: 48,
      scale: 0.9,
      autoAlpha: 0,
      duration: 0.6,
      stagger: 0.08,
      ease: 'back.out(1.6)',
    }, '-=0.45');
}

export function animateAnswerChoice(selectedButton, isCorrect) {
  const allButtons = [...document.querySelectorAll('.answer')];
  const otherButtons = allButtons.filter((button) => button !== selectedButton);
  gsap.to(otherButtons, { scale: 0.96, autoAlpha: 0.4, duration: 0.3 });

  if (isCorrect) {
    gsap.fromTo(selectedButton, { scale: 0.92 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
    return;
  }

  gsap.to(selectedButton, {
    keyframes: { x: [0, -12, 10, -8, 6, 0] },
    duration: 0.45,
    ease: 'power1.inOut',
  });
}

// After "try again": everything back to normal except the answers already failed
export function resetAnswerChoice() {
  gsap.to('.answer:not(.is-wrong)', { scale: 1, autoAlpha: 1, duration: 0.3 });
}

/* ---------- Feedback sheet ---------- */

export function openSheet() {
  const sheet = document.querySelector('#feedback-sheet');
  gsap.delayedCall(SHEET_DELAY, () => {
    sheet.showModal();
    playSheetEntrance(sheet);
  });
}

// The stamp slams down and the whole sheet takes the hit
function playSheetEntrance(sheet) {
  gsap.timeline()
    .fromTo(sheet, { yPercent: 100 }, { yPercent: 0, duration: 0.55, ease: 'power4.out' })
    .fromTo('#feedback-stamp',
      { scale: 2.4, rotation: -28, autoAlpha: 0 },
      { scale: 1, rotation: -8, autoAlpha: 1, duration: 0.3, ease: 'power4.in' }, '-=0.25')
    .to(sheet, { keyframes: { y: [0, 8, -4, 0] }, duration: 0.3, ease: 'none' })
    .from(['#feedback-image', '#feedback-reply', '#feedback-actions .btn'], {
      y: 16,
      autoAlpha: 0,
      duration: 0.4,
      stagger: 0.07,
    }, '-=0.2');
}

export function closeSheet() {
  const sheet = document.querySelector('#feedback-sheet');
  return new Promise((resolve) => {
    gsap.to(sheet, {
      yPercent: 100,
      duration: 0.35,
      ease: 'power3.in',
      onComplete: () => {
        sheet.close();
        resolve();
      },
    });
  });
}

/* ---------- Result ---------- */

export function animateResult(score) {
  const scoreElement = document.querySelector('#result-score');
  const scoreCounter = { value: 0 };
  const showScore = () => { scoreElement.textContent = Math.round(scoreCounter.value); };

  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('#result-gift', { scale: 0, rotation: 20, duration: 0.8, ease: 'back.out(1.8)' })
    .fromTo('#result-lid', { x: 0, y: 0, rotation: 0 }, { x: 18, y: -64, rotation: 24, duration: 0.6, ease: 'back.out(2.5)' })
    .call(() => launchConfetti(document.querySelector('#result-lid')))
    .to(scoreCounter, { value: score, duration: 1, onUpdate: showScore }, '<')
    .from(['#result-title', '#result-text', '#restart-button'], { y: 24, autoAlpha: 0, duration: 0.6, stagger: 0.1 }, '<0.2');
}
