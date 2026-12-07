// Quiz flow: owns the state and decides what happens after each tap.
import {
  showScreen,
  renderIntro,
  renderLoadError,
  renderQuestion,
  markAnswer,
  markEliminated,
  getAvailableAnswerButtons,
  setAnswersDisabled,
  renderFeedback,
  disableFeedbackActions,
  renderResult,
  disableRevealCard,
  showRevealCaption,
} from './render.js';
import {
  setupMotion,
  animateIntro,
  stopIdleWiggle,
  playWrapTransition,
  animateQuestionIn,
  animateAnswerChoice,
  resetAnswerChoice,
  animateElimination,
  openSheet,
  closeSheet,
  animateResult,
  flipRevealCard,
  animateRevealDetails,
} from './animations.js';
import { launchConfetti } from './confetti.js';

const QUIZ_URL = 'data/quiz.json';
const VIBRATION_CORRECT = 40;
const VIBRATION_WRONG = [60, 40, 60];

const state = {
  quiz: null,
  currentIndex: 0,
  score: 0,
  hasFailedCurrent: false,
};

init();

async function init() {
  setupMotion();
  // SplitText measures words, so the web font has to be ready first
  await document.fonts.ready;

  try {
    state.quiz = await loadQuiz();
  } catch {
    renderLoadError();
    return;
  }

  renderIntro(state.quiz.intro);
  bindEvents();

  // Preview shortcut: index.html?preview=result jumps straight to the final reveal
  if (isResultPreview()) {
    showResult();
    return;
  }
  animateIntro();
}

function isResultPreview() {
  const params = new URLSearchParams(window.location.search);
  return params.get('preview') === 'result';
}

async function loadQuiz() {
  const response = await fetch(QUIZ_URL);
  if (!response.ok) {
    throw new Error(`Quiz request failed with status ${response.status}`);
  }
  return response.json();
}

function bindEvents() {
  document.querySelector('#start-button').addEventListener('click', startQuiz);
  document.querySelector('#restart-button').addEventListener('click', startQuiz);
  // Event delegation: one listener for buttons that are re-created on every question
  document.querySelector('#answers').addEventListener('click', handleAnswerClick);
  document.querySelector('#feedback-actions').addEventListener('click', handleFeedbackAction);
  document.querySelector('#reveal-card').addEventListener('click', handleRevealClick);
  // Esc would close the sheet without choosing what comes next
  document.querySelector('#feedback-sheet').addEventListener('cancel', (event) => event.preventDefault());
}

/* ---------- Flow ---------- */

function startQuiz() {
  state.score = 0;
  stopIdleWiggle();
  goToQuestion(0);
}

function goToQuestion(index) {
  state.currentIndex = index;
  state.hasFailedCurrent = false;

  playWrapTransition({
    onCovered: () => {
      showScreen('question');
      renderQuestion(getCurrentQuestion(), index, getTotalQuestions());
    },
    onReveal: animateQuestionIn,
  });
}

function goToNextStep() {
  const nextIndex = state.currentIndex + 1;
  if (nextIndex < getTotalQuestions()) {
    goToQuestion(nextIndex);
    return;
  }
  showResult();
}

function showResult() {
  playWrapTransition({
    onCovered: () => {
      showScreen('result');
      renderResult(state.quiz.result, getTotalQuestions());
    },
    onReveal: () => animateResult(state.score),
  });
}

async function handleRevealClick(event) {
  const card = event.currentTarget;
  disableRevealCard(card);
  await flipRevealCard();
  showRevealCaption(state.quiz.result.revealCaption);
  animateRevealDetails(card);
}

/* ---------- Answers ---------- */

function handleAnswerClick(event) {
  const button = event.target.closest('.answer');
  if (!button) return;

  const answer = getAnswerFromButton(button);
  setAnswersDisabled(true);
  markAnswer(button, answer.correct);
  animateAnswerChoice(button, answer.correct);
  registerAnswer(answer, button);

  renderFeedback(answer, {
    question: getCurrentQuestion(),
    quiz: state.quiz,
    isLastQuestion: isLastQuestion(),
    canGiveHint: getHintCandidates().length > 0,
  });
  openSheet();
}

function registerAnswer(answer, button) {
  if (!answer.correct) {
    state.hasFailedCurrent = true;
    vibrate(VIBRATION_WRONG);
    return;
  }

  // Only answers right at the first try count towards the score
  if (!state.hasFailedCurrent) {
    state.score += 1;
  }
  vibrate(VIBRATION_CORRECT);
  launchConfetti(button);
}

async function handleFeedbackAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  const action = button.dataset.action;
  disableFeedbackActions();
  await closeSheet();

  if (action === 'next') {
    goToNextStep();
    return;
  }

  // "retry" and "hint" both go back to the same question; the hint also removes an answer
  if (action === 'hint') {
    giveHint();
  }
  setAnswersDisabled(false);
  resetAnswerChoice();
}

/* ---------- Hint ---------- */

// Wrong answers that are still in play: one of them can be removed
function getHintCandidates() {
  const buttons = getAvailableAnswerButtons();
  return buttons.filter((button) => !getAnswerFromButton(button).correct);
}

function giveHint() {
  const candidates = getHintCandidates();
  if (candidates.length === 0) return;

  const randomIndex = Math.floor(Math.random() * candidates.length);
  const discardedButton = candidates[randomIndex];
  markEliminated(discardedButton);
  animateElimination(discardedButton);
}

/* ---------- Helpers ---------- */

function getCurrentQuestion() {
  return state.quiz.questions[state.currentIndex];
}

function getAnswerFromButton(button) {
  return getCurrentQuestion().answers[Number(button.dataset.index)];
}

function getTotalQuestions() {
  return state.quiz.questions.length;
}

function isLastQuestion() {
  return state.currentIndex === getTotalQuestions() - 1;
}

// Vibration API only exists on Android: iOS Safari simply doesn't have it
function vibrate(pattern) {
  if (!('vibrate' in navigator)) return;
  navigator.vibrate(pattern);
}
