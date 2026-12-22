/*
 * Unmask — intro animation (skippable).
 * Circuit traces draw toward the centre, the shield powers up, a scanner sweeps it, the name types
 * out, then the screen splits open like a mask to reveal the app. Skip with the button, a click,
 * or Esc / Enter / Space. Users who prefer reduced motion get a short, calm fade instead.
 */
(function () {
  'use strict';
  const intro = document.getElementById('intro');
  if (!intro) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hi = false;
  try { hi = new URLSearchParams(location.search).get('lang') === 'hi'; } catch (e) { /* ignore */ }

  const TXT = hi ? {
    skip: 'इंट्रो छोड़ें', hint: 'या Esc दबाएँ', tagline: 'धोखे की पहचान, नए अंदाज़ में',
    steps: ['डिटेक्शन इंजन शुरू हो रहा है…', 'छिपी चालों की जाँच…', 'धोखे से नक़ाब हटाया जा रहा है…', 'तैयार ✓'],
  } : {
    skip: 'Skip intro', hint: 'or press Esc', tagline: 'Fraud detection. Redefined.',
    steps: ['Initialising detection engine…', 'Scanning for hidden tricks…', 'Unmasking deception…', 'Ready ✓'],
  };
  intro.querySelector('.intro-skip-txt').textContent = TXT.skip;
  intro.querySelector('.intro-hint').textContent = TXT.hint;
  intro.querySelector('.intro-tagline').textContent = TXT.tagline;
  if (hi) intro.querySelector('.intro-tagline').lang = 'hi';

  // ---- circuit traces: generated symmetric paths that run from the screen edges to the shield ----
  const svg = intro.querySelector('.intro-circuits');
  const traces = [
    // [startY, path] for the left side; mirrored for the right. Upper traces reach the shield,
    // lower ones stop short so they never cross the name / tagline / status text.
    [90, 'H260 L320 150 H380 L405 185 H414'], [150, 'H180 L230 200 H360 L390 215 H412'],
    [230, 'H140 L180 250 H380 L400 240 H418'], [300, 'H200 L230 270 H370 L395 262 H416'],
    [260, 'H60 L90 300 H230 L250 320 H275'], [370, 'H120 L170 400 H255 L275 385 H285'],
    [450, 'H200 L240 420 H290'], [520, 'H230 L270 480 H300'],
  ];
  let paths = '';
  traces.forEach(([y, d], i) => {
    const delay = (0.08 * i).toFixed(2);
    const left = `M0 ${y} ${d}`;
    const right = left.replace(/([HL])\s?(\d+)/g, (m, c, x) => c + (1000 - +x)).replace(/^M0/, 'M1000');
    for (const p of [left, right]) {
      paths += `<path class="trace" d="${p}" style="animation-delay:${delay}s"/>`;
    }
    const end = d.match(/H(\d+)$/)[1];
    const lastY = (d.match(/L\d+ (\d+) H\d+$/) || [0, y])[1];
    paths += `<circle class="node" cx="${end}" cy="${lastY}" r="4" style="animation-delay:${(0.9 + 0.08 * i).toFixed(2)}s"/>`;
    paths += `<circle class="node" cx="${1000 - end}" cy="${lastY}" r="4" style="animation-delay:${(0.9 + 0.08 * i).toFixed(2)}s"/>`;
  });
  // travelling light pulses along two traces
  paths += `<circle class="pulse" r="3.5"><animateMotion dur="1.6s" begin="0.4s" repeatCount="indefinite" path="M0 300 H200 L230 270 H370 L395 262 H416"/></circle>`;
  paths += `<circle class="pulse" r="3.5"><animateMotion dur="1.6s" begin="0.9s" repeatCount="indefinite" path="M1000 230 H860 L820 250 H620 L600 240 H582"/></circle>`;
  svg.innerHTML = paths;

  // ---- typed status line ----
  const status = intro.querySelector('.intro-status');
  const timers = [];
  const stepTimes = reduce ? [0, 200, 400, 600] : [900, 1800, 2700, 3600];
  TXT.steps.forEach((s, i) => timers.push(setTimeout(() => { status.textContent = s; status.classList.toggle('done', i === TXT.steps.length - 1); }, stepTimes[i])));

  // ---- finish / skip ----
  document.body.classList.add('intro-active');
  let finished = false;
  function finish() {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout);
    intro.classList.add('opening');
    document.body.classList.remove('intro-active');
    setTimeout(() => {
      intro.remove();
      const first = document.querySelector('[role=tab][aria-selected=true]');
      if (first) first.focus({ preventScroll: true });
    }, reduce ? 300 : 1000);
  }
  timers.push(setTimeout(finish, reduce ? 900 : 4700));
  intro.querySelector('.intro-skip').addEventListener('click', e => { e.stopPropagation(); finish(); });
  intro.addEventListener('click', finish);
  document.addEventListener('keydown', function onKey(e) {
    if (finished) { document.removeEventListener('keydown', onKey); return; }
    if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); finish(); }
  });
  setTimeout(() => { if (!finished) intro.querySelector('.intro-skip').focus({ preventScroll: true }); }, 50);
})();
