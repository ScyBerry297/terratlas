/**
 * Practice quiz. Each question type is an entry in QUESTION_TYPES with a make() function;
 * add a new type there and it appears as a filter button and in the mixed rotation.
 */
import { esc, fmt, pick, sample } from '../core/utils.js';
import { store } from '../core/store.js';
import { CONTINENTS } from '../core/config.js';
import { guide, meta, nameOf, continentOf, drivesLeft, flagSrc } from '../core/lookup.js';
import { bollardSVG, roadSVG, lineCaption, plateSVG, stopSignSVG, scriptSampleHTML } from '../illustrations/index.js';
import { photosForCountry, countriesWithPhotos, photoSrc } from './photos.js';

let quiz = null;

/** Countries with a guide and official or limited coverage, within the quiz scope. */
const guidePool = () =>
  Object.keys(store.countries).filter(
    (c) => meta(c) && guide(c).streetView !== 'none' && (!quiz.scope || continentOf(c) === quiz.scope),
  );

/** Three wrong answers, preferring the same continent. */
function optionsFor(answer, pool) {
  const same = pool.filter((x) => x !== answer && continentOf(x) === continentOf(answer));
  const others = sample(same.length >= 3 ? same : pool.filter((x) => x !== answer), 3);
  return sample([answer, ...others], 4).map((x) => [x, nameOf(x)]);
}

/** Helper for guide-based question types. */
function fromGuide(build) {
  return () => {
    const pool = guidePool();
    if (pool.length < 4) return null;
    const code = pick(pool);
    const q = build(code, guide(code));
    return q && Object.assign({ code, answer: code, options: optionsFor(code, pool) }, q);
  };
}

export const QUESTION_TYPES = [
  {
    id: 'photo',
    label: 'Real photos',
    weight: 3,
    make: () => {
      const pool = countriesWithPhotos().filter((c) => !quiz.scope || continentOf(c) === quiz.scope);
      if (pool.length < 4) return null;
      const code = pick(pool);
      const p = pick(photosForCountry(code));
      return {
        code,
        answer: code,
        options: optionsFor(code, pool),
        art: `<img class="qph" src="${photoSrc(p)}" alt="Street photo">`,
        prompt: 'Where was this photo taken?',
        explain: `${p.caption}. Photo © ${p.author} (${p.source.split(' via ')[0]}, ${p.license}).`,
      };
    },
  },
  {
    id: 'bollard',
    label: 'Bollards',
    weight: 1,
    make: fromGuide((code, g) => {
      const list = g.roads?.bollards;
      if (!list?.length) return null;
      const b = pick(list);
      return { art: bollardSVG(b), prompt: 'Which country uses this bollard?', explain: b.label || '' };
    }),
  },
  {
    id: 'lines',
    label: 'Road lines',
    weight: 1,
    make: fromGuide((code, g) => {
      const list = g.roads?.lines;
      if (!list?.length) return null;
      const l = pick(list);
      return { art: roadSVG(l), prompt: 'These road markings are typical of…', explain: lineCaption(l) };
    }),
  },
  {
    id: 'script',
    label: 'Scripts',
    weight: 1,
    make: fromGuide((code, g) =>
      g.language?.sample
        ? {
            art: scriptSampleHTML({ text: g.language.sample, letters: g.language.letters }),
            prompt: 'Which country writes like this?',
            explain: g.language.summary || '',
          }
        : null,
    ),
  },
  {
    id: 'plate',
    label: 'Plates & signs',
    weight: 1,
    make: fromGuide((code, g) => {
      const r = g.roads || {};
      if (r.stopSign && r.stopSign !== 'STOP' && Math.random() < 0.4)
        return { art: stopSignSVG(r.stopSign), prompt: 'This stop sign belongs to…', explain: '' };
      return r.plate
        ? { art: plateSVG(r.plate), prompt: 'Whose number plates are these?', explain: r.plate.label || '' }
        : null;
    }),
  },
  {
    id: 'flag',
    label: 'Flags',
    weight: 1,
    make: fromGuide(() => ({ art: '', prompt: 'Whose flag is this?', explain: '', flag: true })),
  },
  {
    id: 'driving',
    label: 'Driving side',
    weight: 1,
    make: fromGuide((code) => {
      const left = drivesLeft(code);
      return {
        art: `<img src="${flagSrc(code)}" alt="flag">`,
        prompt: `Does ${nameOf(code)} drive on the left or the right?`,
        answer: left ? 'L' : 'R',
        options: [
          ['L', 'Left'],
          ['R', 'Right'],
        ],
        explain: left ? 'Left-hand traffic' : 'Right-hand traffic',
      };
    }),
  },
];

function makeQuestion() {
  for (let tries = 0; tries < 60; tries++) {
    let type;
    if (quiz.type === 'mix') {
      const weighted = QUESTION_TYPES.flatMap((t) => Array(t.weight).fill(t));
      type = pick(weighted);
    } else type = QUESTION_TYPES.find((t) => t.id === quiz.type);
    const q = type.make();
    if (!q) continue;
    if (q.flag) q.art = `<img src="${flagSrc(q.code)}" alt="flag">`;
    return Object.assign({ type: type.id }, q);
  }
  return null;
}

function scoreLine() {
  return `Score: <b>${quiz.right}</b> / ${quiz.asked}${quiz.scope ? ` · questions from ${esc(CONTINENTS[quiz.scope].name)}` : ' · questions from every covered country'}`;
}

function draw() {
  const el = document.querySelector('#quiz');
  if (!el) return;
  const q = (quiz.current = makeQuestion());
  const filters = [['mix', 'Mixed'], ...QUESTION_TYPES.map((t) => [t.id, t.label])];
  const head = `<div class="seg">${filters.map(([id, label]) => `<button data-qk="${id}" class="${quiz.type === id ? 'on' : ''}">${label}</button>`).join('')}</div><p class="note" id="qscore">${scoreLine()}</p>`;
  if (!q) {
    el.innerHTML = `${head}<p>Not enough material for this question type here — try another.</p>`;
    return;
  }
  const showFlags = q.type !== 'flag';
  el.innerHTML = `${head}<div class="art">${q.art}</div><p class="q">${esc(q.prompt)}</p><div class="opts">${q.options.map(([value, label]) => `<button data-ans="${esc(value)}">${showFlags && value.length === 2 && meta(value) ? `<img src="${flagSrc(value)}" alt="">` : ''}${esc(label)}</button>`).join('')}</div><div id="qfb"></div>`;
}

function answer(button) {
  const q = quiz.current;
  if (!q || q.done) return;
  q.done = true;
  quiz.asked++;
  const ok = button.dataset.ans === q.answer;
  if (ok) quiz.right++;
  document.querySelectorAll('#quiz .opts button').forEach((b) => {
    if (b.dataset.ans === q.answer) b.classList.add('ok');
    else if (b === button) b.classList.add('bad');
    b.disabled = true;
  });
  const tell = guide(q.code)?.tells?.[0];
  document.querySelector('#qfb').innerHTML =
    `<div class="vs" style="border-color:${ok ? '#1f9d55' : 'var(--red)'}"><b>${ok ? 'Correct' : `It was ${esc(nameOf(q.code))}`}.</b> ${fmt(q.explain)}${tell ? `<br><span class="note">Top tell: ${fmt(tell)}</span>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-next="1">Next question</button><button class="btn alt" data-go="${q.code}">Open ${esc(nameOf(q.code))}</button></div>`;
  document.querySelector('#qscore').innerHTML = scoreLine();
}

/** View fragment for a Practice tab. scope = continent id or null for the world. */
export function practiceView(scope) {
  quiz = { scope, type: 'mix', asked: 0, right: 0, current: null };
  return { html: '<div class="quiz" id="quiz"></div>', after: draw };
}

/** Handle quiz clicks delegated from the panel. Returns true if handled. */
export function handleQuizClick(target) {
  if (!quiz) return false;
  if (target.dataset.ans !== undefined) {
    answer(target);
    return true;
  }
  if (target.dataset.next) {
    draw();
    return true;
  }
  if (target.dataset.qk) {
    quiz.type = target.dataset.qk;
    draw();
    return true;
  }
  return false;
}
