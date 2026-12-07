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
  setText('#question-title', question.question);
  setText('#counter-current', formatNumber(index + 1));
  setText('#counter-total', `/${formatNumber(total)}`);
  renderProgress(index, total);
  renderAnswers(question.answers);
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

function renderAnswers(answers) {
  const container = document.querySelector('#answers');
  const hasMedia = answers.some((answer) => answer.type !== 'text');
  container.classList.toggle('answers--media', hasMedia);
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

// Failed answers stay disabled so they can't be picked twice
export function setAnswersDisabled(isDisabled) {
  const buttons = document.querySelectorAll('.answer');
  buttons.forEach((button) => {
    button.disabled = isDisabled || button.classList.contains('is-wrong');
  });
}

/* ---------- Feedback sheet ---------- */

export function renderFeedback(answer, isLastQuestion, labels) {
  const sheet = document.querySelector('#feedback-sheet');
  sheet.classList.toggle('sheet--correct', answer.correct);
  sheet.classList.toggle('sheet--wrong', !answer.correct);

  setText('#feedback-stamp', answer.correct ? labels.correct : labels.wrong);
  setText('#feedback-reply', answer.reply);
  renderFeedbackImage(answer.replyImage);
  renderFeedbackActions(answer.correct, isLastQuestion, labels);
}

function renderFeedbackImage(src) {
  const image = document.querySelector('#feedback-image');
  image.hidden = !src;
  if (!src) return;
  image.src = src;
}

function renderFeedbackActions(isCorrect, isLastQuestion, labels) {
  const actions = document.querySelector('#feedback-actions');
  const nextLabel = isLastQuestion ? labels.finish : labels.next;

  if (isCorrect) {
    actions.replaceChildren(createActionButton(nextLabel, 'next', 'primary'));
    return;
  }

  actions.replaceChildren(
    createActionButton(labels.retry, 'retry', 'primary'),
    createActionButton(labels.skip, 'next', 'secondary'),
  );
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
