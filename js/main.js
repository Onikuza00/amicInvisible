// Quiz flow: owns the state and decides what happens after each tap.
import {
  showScreen,
  renderIntro,
  renderLoadError,
  renderQuestion,
  markAnswer,
  setAnswersDisabled,
  renderFeedback,
  disableFeedbackActions,
  renderResult,
} from './render.js';
import {
  setupMotion,
  animateIntro,
  stopGiftWiggle,
  playWrapTransition,
  animateQuestionIn,
  animateAnswerChoice,
  resetAnswerChoice,
  openSheet,
  closeSheet,
  animateResult,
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
  animateIntro();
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
  // Esc would close the sheet without choosing what comes next
  document.querySelector('#feedback-sheet').addEventListener('cancel', (event) => event.preventDefault());
}

/* ---------- Flow ---------- */

function startQuiz() {
  state.score = 0;
  stopGiftWiggle();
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

/* ---------- Answers ---------- */

function handleAnswerClick(event) {
  const button = event.target.closest('.answer');
  if (!button) return;

  const answer = getCurrentQuestion().answers[Number(button.dataset.index)];
  setAnswersDisabled(true);
  markAnswer(button, answer.correct);
  animateAnswerChoice(button, answer.correct);
  registerAnswer(answer, button);

  renderFeedback(answer, isLastQuestion(), state.quiz.labels);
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

  disableFeedbackActions();
  await closeSheet();

  if (button.dataset.action === 'retry') {
    setAnswersDisabled(false);
    resetAnswerChoice();
    return;
  }
  goToNextStep();
}

/* ---------- Helpers ---------- */

function getCurrentQuestion() {
  return state.quiz.questions[state.currentIndex];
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
