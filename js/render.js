// DOM building: turns the quiz data into markup. No animations, no quiz state.

const LETTER_A_CODE = 65;

export function showScreen(screenName) {
  const screens = document.querySelectorAll('.screen');
  screens.forEach((screen) => {
    screen.hidden = screen.dataset.screen !== screenName;
  });
}

export function renderIntro(intro) {
  setText('#intro-eyebrow', intro.eyebrow);
  setText('#intro-title', intro.title);
  setText('#intro-text', intro.text);
  setText('#start-button', intro.button);
}

// The JSON failed, so there are no texts to read: this message is hardcoded
export function renderLoadError() {
  setText('#intro-title', "No s'ha pogut carregar el test");
  setText('#intro-text', "Torna a carregar la pàgina d'aquí a una estona.");
  document.querySelector('#start-button').hidden = true;
}

/* ---------- Question ---------- */

export function renderQuestion(question, index, total) {
  renderQuestionKicker(question.kicker);
  setText('#question-title', question.question);
  setText('#counter-current', formatNumber(index + 1));
  setText('#counter-total', `/${formatNumber(total)}`);
  renderProgress(index, total);
  renderQuestionImage(question.image, question.imagePosition);
  renderAnswers(question.answers, Boolean(question.image));
}

// Optional: a small label above the question, like "TEST DE MEMÒRIA:"
function renderQuestionKicker(text) {
  const kicker = document.querySelector('#question-kicker');
  kicker.hidden = !text;
  kicker.textContent = text ?? '';
}

// Optional: a general picture for questions whose answers are only text
function renderQuestionImage(src, position) {
  const image = document.querySelector('#question-image');
  image.hidden = !src;
  if (!src) return;

  image.src = src;
  // Which part of the photo stays visible when it's cropped (e.g. "50% 15%" keeps the heads)
  image.style.objectPosition = position ?? '';
}

function renderProgress(currentIndex, total) {
  const progress = document.querySelector('#progress');
  progress.replaceChildren();

  for (let i = 0; i < total; i++) {
    const item = document.createElement('li');
    item.className = 'progress__item';
    item.classList.toggle('is-done', i < currentIndex);
    item.classList.toggle('is-current', i === currentIndex);
    progress.append(item);
  }
}

function renderAnswers(answers, hasQuestionImage) {
  const container = document.querySelector('#answers');
  const hasMedia = answers.some((answer) => answer.type !== 'text');
  // A question picture takes room: 4 text answers go in a 2x2 grid so they still fit
  const isCompact = hasQuestionImage && answers.length === 4;

  container.classList.toggle('answers--media', hasMedia);
  container.classList.toggle('answers--compact', isCompact);
  container.replaceChildren(...answers.map(createAnswerButton));
}

function createAnswerButton(answer, index) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'answer';
  button.dataset.index = String(index);

  const media = createAnswerMedia(answer);
  if (media) button.append(media);

  const key = createSpan('answer__key', String.fromCharCode(LETTER_A_CODE + index));
  key.setAttribute('aria-hidden', 'true');
  button.append(key, createSpan('answer__label', answer.label));
  return button;
}

// The `type` field decides how an answer looks: a new type is just a new branch here
function createAnswerMedia(answer) {
  if (answer.type === 'image') return createAnswerImage(answer.src);
  if (answer.type === 'video') return createAnswerVideo(answer.src);
  return null;
}

function createAnswerImage(src) {
  const image = document.createElement('img');
  image.className = 'answer__media';
  image.src = src;
  // Decorative: the button label already says what the picture is
  image.alt = '';
  return image;
}

function createAnswerVideo(src) {
  const video = document.createElement('video');
  video.className = 'answer__media';
  // iOS only autoplays videos that are muted and inline
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.loop = true;
  video.src = src;
  return video;
}

export function markAnswer(button, isCorrect) {
  button.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
}

// Answers still in play: not failed and not removed by a hint
export function getAvailableAnswerButtons() {
  const buttons = [...document.querySelectorAll('.answer')];
  return buttons.filter((button) => !isOutOfPlay(button));
}

function isOutOfPlay(button) {
  return button.classList.contains('is-wrong') || button.classList.contains('is-eliminated');
}

export function markEliminated(button) {
  button.classList.add('is-eliminated');
  button.disabled = true;
}

// Answers out of play stay disabled so they can't be picked again
export function setAnswersDisabled(isDisabled) {
  const buttons = document.querySelectorAll('.answer');
  buttons.forEach((button) => {
    button.disabled = isDisabled || isOutOfPlay(button);
  });
}

/* ---------- Feedback sheet ---------- */

export function renderFeedback(answer, options) {
  const { question, quiz, isLastQuestion, canGiveHint } = options;
  const labels = quiz.labels;
  const sheet = document.querySelector('#feedback-sheet');
  sheet.classList.toggle('sheet--correct', answer.correct);
  sheet.classList.toggle('sheet--wrong', !answer.correct);

  setText('#feedback-stamp', answer.correct ? labels.correct : labels.wrong);
  setText('#feedback-reply', answer.reply);
  renderFeedbackImage(getFeedbackImage(answer, question, quiz));

  if (answer.correct) {
    renderCorrectActions(isLastQuestion, labels);
    return;
  }
  renderWrongActions(canGiveHint, labels);
}

// From most specific to most general: the answer, then its question, then the whole quiz
function getFeedbackImage(answer, question, quiz) {
  if (answer.replyImage) return answer.replyImage;
  if (answer.correct) return question.correctImage ?? quiz.correctImage;
  return question.wrongImage ?? quiz.wrongImage;
}

function renderFeedbackImage(src) {
  const image = document.querySelector('#feedback-image');
  image.hidden = !src;
  if (!src) return;
  image.src = src;
}

function renderCorrectActions(isLastQuestion, labels) {
  const actions = document.querySelector('#feedback-actions');
  const nextLabel = isLastQuestion ? labels.finish : labels.next;
  actions.replaceChildren(createActionButton(nextLabel, 'next', 'primary'));
}

// The hint only shows up while there is still a wrong answer left to remove
function renderWrongActions(canGiveHint, labels) {
  const actions = document.querySelector('#feedback-actions');
  actions.replaceChildren(createActionButton(labels.retry, 'retry', 'primary'));

  if (!canGiveHint) return;
  actions.append(createActionButton(labels.hint, 'hint', 'secondary'));
}

function createActionButton(text, action, variant) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `btn btn--${variant}`;
  button.dataset.action = action;
  button.textContent = text;
  return button;
}

// Stops a fast double tap from running the same action twice
export function disableFeedbackActions() {
  const buttons = document.querySelectorAll('#feedback-actions .btn');
  buttons.forEach((button) => {
    button.disabled = true;
  });
}

/* ---------- Result ---------- */

export function renderResult(result, total) {
  setText('#result-score', '0');
  setText('#result-total', `/${total}`);
  setText('#result-score-label', result.scoreLabel);
  setText('#result-title', result.title);
  setText('#result-text', result.text);
  setText('#restart-button', result.button);
  renderRevealCard(result);
}

// The card starts closed: the caption only appears once it's flipped
function renderRevealCard(result) {
  const card = document.querySelector('#reveal-card');
  const image = document.querySelector('#reveal-image');
  card.disabled = false;
  card.setAttribute('aria-label', result.revealLabel);
  image.src = result.revealImage;
  image.alt = result.revealAlt;
  setText('#reveal-caption', '');
}

export function disableRevealCard(card) {
  card.disabled = true;
}

export function showRevealCaption(caption) {
  setText('#reveal-caption', caption);
}

/* ---------- Helpers ---------- */

function setText(selector, text) {
  document.querySelector(selector).textContent = text;
}

function createSpan(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

function formatNumber(number) {
  return String(number).padStart(2, '0');
}
