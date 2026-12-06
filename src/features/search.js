/**
 * Header search: type a country name or code, pick with mouse or arrow keys + Enter.
 */
import { $, esc } from '../core/utils.js';
import { store } from '../core/store.js';
import { guide, nameOf, flagSrc } from '../core/lookup.js';
import { go } from '../router.js';

export function initSearch() {
  const input = $('#q');
  const list = $('#sugg');
  let results = [];
  let active = 0;

  const close = () => {
    list.style.display = 'none';
  };
  const choose = (code) => {
    go(code);
    input.value = '';
    close();
    input.blur();
  };

  function run() {
    const v = input.value.trim().toLowerCase();
    if (!v) return close();
    const starts = (m) => m.n.toLowerCase().startsWith(v);
    results = store.meta
      .filter(
        (m) =>
          m.n.toLowerCase().includes(v) ||
          m.c.toLowerCase() === v ||
          (m.of || '').toLowerCase().includes(v) ||
          (guide(m.c)?.name || '').toLowerCase().includes(v),
      )
      .sort((a, b) => !!guide(b.c) - !!guide(a.c) || starts(b) - starts(a))
      .slice(0, 9);
    active = 0;
    list.innerHTML =
      results
        .map(
          (m, i) =>
            `<button role="option" data-c="${m.c}" class="${i === 0 ? 'on' : ''}"><img src="${flagSrc(m.c)}" alt="">${esc(nameOf(m.c))}${guide(m.c) ? '' : ' <span class="note">basic</span>'}</button>`,
        )
        .join('') || '<p style="padding:10px;margin:0">No match</p>';
    list.style.display = 'block';
  }

  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % Math.max(1, results.length);
      list.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === active));
    }
    if (e.key === 'Enter' && results[active]) choose(results[active].c);
    if (e.key === 'Escape') close();
  });
  list.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) choose(b.dataset.c);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.srch')) close();
  });
}
