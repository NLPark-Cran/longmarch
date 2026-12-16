// 剧本推进器。四幕四渡，一幕一个判断，选完看真实历史。
//
// 选择不改变历史。它只是让玩家停在那一刻，替自己判断一次。

import { SCRIPT } from './script.js?v=99';

const root = document.getElementById('play');
const eyebrow = document.getElementById('play-eyebrow');
const title = document.getElementById('play-title');
const body = document.getElementById('play-body');
const choices = document.getElementById('play-choices');
const progress = document.getElementById('play-progress');
const cover = document.getElementById('cover');
const landing = document.getElementById('landing');

let index = 0;
let phase = 'cover';
let picked = null;

// 由 main.js 注入，避免这里直接 import history。
let MARCH_LOOKUP = [];
export function setMarchLookup(march) {
  MARCH_LOOKUP = march;
}

let onAdvance = () => {};
let onJourney = () => {};

export function initPlay(advance, journey) {
  onAdvance = advance;
  onJourney = journey;

  document.getElementById('cover-start').addEventListener('click', () => {
    cover.classList.add('gone');
    document.body.classList.add('started');
    root.classList.add('on');
    index = 0;
    show();
  });

  document.getElementById('landing-again').addEventListener('click', () => {
    location.reload();
  });

  addEventListener('keydown', (event) => {
    if (event.code !== 'Space') return;
    if (document.getElementById('cover').classList.contains('gone') === false) return;
    event.preventDefault();
    if (phase === 'result') {
      next();
    }
  });
}

function rich(text) {
  const span = document.createElement('span');
  // **bold** → strong, *gold* → em；先拆 bold 再拆 gold
  const parts = text.split('\*\*');
  parts.forEach((chunk, i) => {
    if (!chunk) return;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = chunk;
      span.appendChild(strong);
    } else {
      chunk.split(/\*([^*]+)\*/g).forEach((piece, j) => {
        if (!piece) return;
        if (j % 2 === 1) {
          const em = document.createElement('em');
          em.textContent = piece;
          span.appendChild(em);
        } else {
          span.appendChild(document.createTextNode(piece));
        }
      });
    }
  });
  return span;
}

function show() {
  const step = SCRIPT[index];
  picked = null;
  phase = 'scene';

  eyebrow.textContent = (step.mark ? step.mark + '渡 · ' : '') + step.date + ' · ' + step.place;
  title.textContent = step.title;

  body.innerHTML = '';
  for (const line of step.scene) {
    const p = document.createElement('p');
    p.appendChild(rich(line));
    body.appendChild(p);
  }

  progress.textContent = (index + 1) + ' / ' + SCRIPT.length;

  choices.innerHTML = '';
  step.choices.forEach((choice, i) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.type = 'button';

    const label = document.createElement('span');
    label.className = 'choice-label';
    label.textContent = choice.label;
    button.appendChild(label);

    if (choice.outcome) {
      const outcome = document.createElement('span');
      outcome.className = 'choice-outcome';
      outcome.textContent = choice.outcome;
      button.appendChild(outcome);
    }

    button.addEventListener('click', () => choose(i));
    choices.appendChild(button);
  });

  root.classList.remove('fading');
  void root.offsetWidth;
  root.classList.add('fading');

  onAdvance(step.day, step.focus || null);
}

function choose(i) {
  if (phase !== 'scene') return;
  phase = 'marching';
  const step = SCRIPT[index];
  picked = step.choices[i];

  const buttons = choices.querySelectorAll('.choice');
  buttons.forEach((button, j) => {
    button.disabled = true;
    if (j === i) button.classList.add('picked');
    else button.classList.add('dim');
  });

  const stepIndex = findMarchIndex(step.day);
  onJourney(stepIndex, () => reveal());
}

function findMarchIndex(day) {
  for (let i = MARCH_LOOKUP.length - 1; i >= 0; i--) {
    if (MARCH_LOOKUP[i].day <= day) return i;
  }
  return 0;
}

function reveal() {
  phase = 'result';
  const step = SCRIPT[index];
  const choice = picked;

  body.innerHTML = '';

  if (choice.correct === false && choice.alternative) {
    const alt = document.createElement('p');
    alt.className = 'alternative';
    alt.appendChild(rich(choice.alternative));
    body.appendChild(alt);

    const divider = document.createElement('p');
    divider.className = 'divider';
    divider.textContent = '真实历史上';
    body.appendChild(divider);
  }

  for (const line of choice.result) {
    const p = document.createElement('p');
    p.appendChild(rich(line));
    body.appendChild(p);
  }

  stamp(step.mark);

  choices.innerHTML = '';
  const nextButton = document.createElement('button');
  nextButton.className = 'choice next';
  nextButton.type = 'button';
  nextButton.textContent = index === SCRIPT.length - 1 ? '合上地图' : '继续';
  nextButton.addEventListener('click', next);
  choices.appendChild(nextButton);
}

function stamp(mark) {
  const node = document.querySelector('#stamps .stamp[data-mark="' + mark + '"]');
  if (node) node.classList.add('got');
}

function next() {
  if (index >= SCRIPT.length - 1) {
    finish();
    return;
  }
  index += 1;
  show();
}

function finish() {
  root.classList.remove('on');
  document.body.classList.add('ended');
  landing.classList.add('open');
}
