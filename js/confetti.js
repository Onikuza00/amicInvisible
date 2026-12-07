import { prefersReducedMotion } from './motion.js';

const CONFETTI_AMOUNT = 40;
const CONFETTI_VARIANTS = ['ribbon', 'pine', 'mustard', 'ink'];

export function launchConfetti(originElement) {
  if (prefersReducedMotion) return;

  const layer = document.querySelector('#confetti-layer');
  const origin = getElementCenter(originElement);

  for (let i = 0; i < CONFETTI_AMOUNT; i++) {
    const piece = createConfettiPiece(origin);
    layer.append(piece);
    throwConfettiPiece(piece);
  }
}

function getElementCenter(element) {
  const rect = element.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function createConfettiPiece(origin) {
  const piece = document.createElement('span');
  const variant = gsap.utils.random(CONFETTI_VARIANTS);
  piece.className = `confetti-piece confetti-piece--${variant}`;

  gsap.set(piece, {
    x: origin.x,
    y: origin.y,
    width: gsap.utils.random(6, 12),
    height: gsap.utils.random(10, 18),
  });
  return piece;
}

// Each piece goes up, then falls with gravity while spinning and fading out
function throwConfettiPiece(piece) {
  gsap.timeline({ onComplete: () => piece.remove() })
    .to(piece, { x: `+=${gsap.utils.random(-170, 170)}`, duration: 1.4, ease: 'power1.out' }, 0)
    .to(piece, { y: `+=${gsap.utils.random(-260, -120)}`, duration: 0.5, ease: 'power2.out' }, 0)
    .to(piece, { y: `+=${gsap.utils.random(420, 640)}`, duration: 0.9, ease: 'power1.in' }, 0.5)
    .to(piece, { rotation: gsap.utils.random(-540, 540), duration: 1.4, ease: 'none' }, 0)
    .to(piece, { autoAlpha: 0, duration: 0.3 }, 1.1);
}
