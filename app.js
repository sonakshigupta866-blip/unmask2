/* Unmask — UI controller (bilingual, privacy-first) */
(function () {
  'use strict';
  const E = window.UnmaskEngine, F = window.UnmaskForensics, S = window.UnmaskSamples, T = window.UnmaskI18N;
  const $ = (sel, el = document) => el.querySelector(sel);
  const t = (k, v) => T.t(k, v);

  const scope = key => '<div class="scope">' + esc(t(key)) + '</div>';
  // ---------- utils ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const levelColor = l => `var(--${l})`;
  const levelOf = risk => E.verdictFor(risk).level;
  const hi = () => T.lang === 'hi';
  const sampleTitle = s => (hi() && s.title_hi) || s.title;
  const sampleTech = s => (hi() && s.technique_hi) || s.technique;

  // ---------- render helpers ----------
  function verdictBlock({ value, unit, level, label, sub, pills = [] }) {
    return `<div class="verdict level-${level}">
      <div class="gauge level-${level}" style="--v:${value}" role="img" aria-label="${esc(unit)} ${value} / 100"><b>${value}</b><small>${esc(unit)}</small></div>
      <div><p class="vlabel">${esc(label)}</p>${sub ? `<p class="vsub">${esc(sub)}</p>` : ''}
        <div class="scores">${pills.map(p => `<span class="pill">${esc(p[0])} <b>${esc(p[1])}</b></span>`).join('')}</div></div></div>`;
  }

  function signalsBlock(signals, title) {
    if (!signals.length) return `<h3>${esc(title)}</h3><p class="vsub">${esc(t('res.none'))}</p>`;
    return `<h3>${esc(title)}</h3><ul class="signals">${signals.map(raw => {
      const s = T.signal(raw);
      const lvl = s.weight >= 0.45 ? 'high' : s.weight >= 0.25 ? 'medium' : 'low';
      return `<li class="signal" style="--c:${levelColor(lvl)}"><header><strong>${esc(s.label)}<span class="cat">${esc(T.category(s.category || ''))}</span></strong>
        <span class="w">${Math.round(s.weight * 100)} ${esc(t('res.weight'))}</span></header>
        <div class="ev">${(s.evidence || []).map(e => `<code>${esc(e)}</code>`).join('')}</div>
        <p>${esc(s.explanation)}</p><div class="bar"><i style="width:${Math.round(s.weight * 100)}%"></i></div></li>`;
    }).join('')}</ul>`;
  }

  function resultBar(panel) {
    return `<div class="resbar"><div class="wiped">${esc(t('privacy.wiped'))}</div>
      <button type="button" class="ghost" data-delete="${panel}">${esc(t('privacy.delete'))}</button></div>`;
  }

  function similarScams(types) {
    if (!types.length) return '';
    return `<h3>${esc(t('res.similar'))}</h3><p class="vsub" style="margin-bottom:10px">${esc(t('res.similarHint'))}</p>
      <div class="scamlist">${types.map(ty => {
        const s = T.scam(ty.id); if (!s) return '';
        return `<div class="scam"><h4>${esc(s[0])}</h4><p>${esc(s[1])}</p><p class="flags"><b>${esc(t('res.redFlags'))}:</b> ${esc(s[2])}</p>
          ${ty.trigger ? `<p class="trig">↳ “${esc(ty.trigger)}”</p>` : ''}</div>`;
      }).join('')}</div>`;
  }

  /** Render text with highlights and visible markers for hidden characters. */
  function renderText(text, highlights) {
    const marks = new Map(); for (const h of highlights) marks.set(h.start, h);
    let out = '', open = null;
    for (let i = 0; i < text.length;) {
      if (open && i >= open.end) { out += '</mark>'; open = null; }
      if (!open && marks.has(i)) { open = marks.get(i); out += '<mark>'; }
      const ch = String.fromCodePoint(text.codePointAt(i));
      const revealed = E.revealHidden(ch);
      out += revealed !== ch ? `<span class="hid">${esc(revealed.replace(/[⟦⟧]/g, ''))}</span>` : esc(ch);
      i += ch.length;
    }
    if (open) out += '</mark>';
    return out;
  }

  // Each panel keeps its last result in memory only (never in storage) so it can be redrawn
  // in the other language. "Delete result" and leaving the page erase it.
  const view = { message: null, identity: null, image: null, lab: null };
  const outs = { message: '#msg-out', identity: '#id-out', image: '#img-out', lab: '#lab-out' };
  const emptyKey = { message: 'msg.empty', identity: 'id.empty', image: 'img.empty' };

  function redraw(panel) { if (view[panel]) view[panel](); }
  function deleteResult(panel) {
    view[panel] = null;
    if (panel === 'image' && lastImageUrl) { URL.revokeObjectURL(lastImageUrl); lastImageUrl = null; }
    const out = $(outs[panel]);
    out.classList.remove('filled');
    out.innerHTML = `<div class="empty"><div><p>${esc(t('privacy.deleted'))}</p><p class="vsub">${esc(t(emptyKey[panel]))}</p></div></div>`;
  }
  document.addEventListener('click', e => {
    const del = e.target.closest('[data-delete]'); if (del) deleteResult(del.dataset.delete);
  });

  // ---------- navigation (vertical tabs) ----------
  const tabs = [...document.querySelectorAll('[role=tab]')];
  function selectTab(tb, focus = true) {
    tabs.forEach(x => { const on = x === tb; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    if (tb.id !== 'tab-clip') $('#clip-preview').querySelector('video,audio')?.pause();
    if (focus) tb.focus();
    try { history.replaceState(null, '', location.pathname + location.search + '#' + tb.id.replace('tab-', '')); } catch (e) { /* ignore */ }
    if (window.innerWidth > 820) window.scrollTo({ top: 0 });
  }
  tabs.forEach((tb, i) => {
    tb.addEventListener('click', () => selectTab(tb));
    tb.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); selectTab(tabs[(i + 1) % tabs.length]); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); selectTab(tabs[(i - 1 + tabs.length) % tabs.length]); }
    });
  });

  // ---------- language ----------
  function applyLanguage() {
    document.documentElement.lang = T.lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll('.lang-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === T.lang));
    $('#privacy-body').textContent = t('privacy.body');
    $('#footer-by').textContent = t('footer.by', T.builderVars());
    $('#panel-about').innerHTML = T.section('about');
    buildChips();
    if (currentFile) $('#img-drop-text').textContent = `${t('img.selected')}: ${currentFile.name} (${Math.round(currentFile.size / 1024)} KB)`;
    Object.keys(view).forEach(redraw);
  }
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => {
    T.setLang(b.dataset.lang);
    try { const u = new URL(location.href); u.searchParams.set('lang', T.lang); history.replaceState(null, '', u); } catch (e) { /* ignore */ }
    applyLanguage();
  }));

  // ---------- sample chips ----------
  function chip(text, title, onclick) {
    const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.title = title; b.textContent = text; b.onclick = onclick; return b;
  }
  function buildChips() {
    const m = $('#msg-samples'); m.innerHTML = '';
    S.messages.forEach(s => m.appendChild(chip(sampleTitle(s), sampleTech(s), () => { $('#msg-text').value = s.text; runMessage(); })));
    const id = $('#id-samples'); id.innerHTML = '';
    S.identities.forEach(s => id.appendChild(chip(sampleTitle(s), sampleTech(s), () => { fillForm(s.data); runIdentity(); })));
    const im = $('#img-samples'); im.innerHTML = '';
    S.images.forEach(s => im.appendChild(chip(sampleTitle(s), s.technique, async () => {
      let blob;
      try {
        const response = await fetch(window.demoFiles?.[s.src] || s.src);
        if (!response.ok) throw Error('Missing sample');
        blob = await response.blob();
      } catch {
        deleteResult('image');
        $('#img-out').textContent = t('sample.error');
        return;
      }
      $('#img-caption').value = '';
      setFile(new File([blob], s.src.split('/').pop(), { type: 'image/jpeg' }));
      if (s.id === 'spliced') $('#img-caption').value = hi() ? 'लाइव: शहर के बीच बांध टूटने की चेतावनी लगी — तुरंत घर खाली करें!' : 'LIVE: Dam burst warning sign put up in the city centre — evacuate now!';
      runImage();
    })));
  }

  // ---------- MESSAGE ----------
  $('#msg-run').onclick = runMessage;
  $('#msg-text').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runMessage(); });

  function runMessage() {
    const text = $('#msg-text').value;
    if (!text.trim()) { $('#msg-text').focus(); return; }
    $('#msg-text').value = ''; // privacy: wipe the input as soon as we have it
    const r = E.analyzeMessage(text);
    const types = E.matchScamTypes(text, r);
    const draw = () => {
      const final = r.risk;
      const lvl = E.verdictFor(final).level;
      const out = $('#msg-out'); out.classList.add('filled');
      out.innerHTML = resultBar('message') + scope('msg.scope') + verdictBlock({
        value: final, unit: t('res.risk'), level: lvl, label: t('level.' + lvl),
        sub: t('res.signals', { s: r.signals.length, l: r.stats.links, h: r.stats.hiddenChars }),
        pills: [[t('res.engine'), r.risk]],
      }) +
        (r.hiddenText ? `<div class="alert">${t('res.hidden', { x: `<code>${esc(r.hiddenText)}</code>` })}</div>` : '') +
        (final >= 40 ? scope('pause') + similarScams(types) : final >= 15 ? `<div class="alert">${esc(t('res.lowTip'))}</div>` : '') +
        `<h3>${esc(t('res.highlight'))}</h3><div class="textview">${renderText(text, r.highlights)}</div>` +
        signalsBlock(r.signals, t('res.why'));
    };
    view.message = draw; draw();
  }

  // ---------- IDENTITY ----------
  const idForm = $('#id-form');
  idForm.addEventListener('submit', e => { e.preventDefault(); runIdentity(); });
  function fillForm(d) {
    for (const el of idForm.elements) {
      if (!el.name) continue;
      if (el.type === 'checkbox') el.checked = !!d[el.name]; else el.value = d[el.name] ?? '';
    }
  }
  function readForm() {
    const p = {};
    for (const el of idForm.elements) { if (!el.name) continue; p[el.name] = el.type === 'checkbox' ? el.checked : el.value; }
    return p;
  }
  $('#id-run').onclick = runIdentity;

  function runIdentity() {
    if (!idForm.reportValidity()) return;
    const p = readForm();
    idForm.reset(); // privacy: wipe the form as soon as we have the values
    const r = E.analyzeIdentity(p);
    if (r.risk == null) {
      view.identity = () => { $('#id-out').innerHTML = scope('id.none'); };
      view.identity(); return;
    }
    const draw = () => {
      const lvl = r.verdict.level;
      const out = $('#id-out'); out.classList.add('filled');
      out.innerHTML = resultBar('identity') + scope('id.unknown') + verdictBlock({
        value: r.risk, unit: t('res.risk'), level: lvl, label: t('level.' + lvl),
        sub: t('res.flags', { r: r.signals.length, g: r.positives.length }) }) +
        signalsBlock(r.signals, t('res.red')) +
        (r.positives.length ? `<h3>${esc(t('res.green'))}</h3><ul class="kv">${r.positives.map(x => `<li>${esc(T.line(x))}</li>`).join('')}</ul>` : '');
    };
    view.identity = draw; draw();
  }

  function scopeText(text) {
    const report = E.analyzeMessage(text);
    return '<h3>' + esc(t('clip.transcript')) + ' · ' + report.risk + '/100</h3>' +
      (report.signals.length ? signalsBlock(report.signals, t('res.why')) : scope('level.clean'));
  }
  // ---------- IMAGE ----------
  const imgFile = $('#img-file'), drop = $('#img-drop');
  let imageToken, currentFile = null, lastImageUrl = null;
  function setFile(f) {
    currentFile = f; $('#img-run').disabled = !f;
    $('#img-drop-text').textContent = f ? `${t('img.selected')}: ${f.name} (${Math.round(f.size / 1024)} KB)` : t('img.drop');
  }
  imgFile.onchange = () => setFile(imgFile.files[0]);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) setFile(f); });
  $('#img-run').onclick = runImage;

  async function runImage() {
    if (!currentFile) return;
    const token = Symbol();
    view.image = null;
    imageToken = token;
    if (lastImageUrl) { URL.revokeObjectURL(lastImageUrl); lastImageUrl = null; }
    const file = currentFile, caption = $('#img-caption').value;
    // privacy: wipe the inputs as soon as we have them
    imgFile.value = ''; $('#img-caption').value = ''; setFile(null);
    const out = $('#img-out'); out.classList.add('filled');
    out.innerHTML = `<div class="loading"><span class="spin"></span>${esc(t('img.loading'))}</div>`;
    let r;
    try { r = await F.analyzeImageFile(file); }
    catch (e) { if (token !== imageToken) return; out.innerHTML = `<div class="alert err">${esc(t('err.image', { e: e.message || e }))}</div>`; return; }
    if (token !== imageToken) { URL.revokeObjectURL(r.objectUrl); return; }
    lastImageUrl = r.objectUrl;
    const draw = () => {
      const sig = r.signals;
      const local = r.risk;
      const final = local;
      const lvl = F.imageVerdict(final).level;
      out.innerHTML = resultBar('image') + scope(r.signals.some(x => ['ai-generator','sd-params'].includes(x.id)) ? 'img.signal' : 'img.scope') + verdictBlock({ value: final, unit: t('res.risk'), level: lvl, label: t('iml.' + lvl),
        sub: `${r.file.name} · ${r.dims.w}×${r.dims.h} · ${r.meta.format.toUpperCase()}`,
        pills: [[t('res.forensics'), local]] }) +
        (caption ? `<p class="vsub">“${esc(caption)}”</p>` : '') +
        `<div class="imgs"><figure><img src="${r.objectUrl}" alt="${esc(t('img.orig'))}"><figcaption>${esc(t('img.orig'))}</figcaption></figure>
          <figure><img src="${r.ela.heatmap}" alt="${esc(t('img.ela'))}"><figcaption>${esc(t('img.ela'))}${r.ela.region ? ' · ' + esc(t('img.box')) : ''}</figcaption></figure></div>` +
        (caption ? scopeText(caption) : '') +
        signalsBlock(sig, t('res.forensicWhy')) +
        (r.info.length ? `<h3>${esc(t('res.meta'))}</h3><ul class="kv">${r.info.map(x => `<li>${esc(T.line(x))}</li>`).join('')}</ul>` : '');
    };
    view.image = draw; draw();
  }

  // ---------- Audio & video (local metadata and supplied words only) ----------
  const clipFile = $('#clip-file'), transcript = $('#clip-text'), preview = $('#clip-preview');
  const clipOut = $('#clip-out'), runClip = $('#clip-run');
  let clipUrl, clipVersion = 0;
  function resetClip() {
    ++clipVersion;
    view.clip = null;
    clipFile.value = transcript.value = '';
    runClip.disabled = true;
    runClip.onclick = null;
    preview.replaceChildren();
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = null;
    clipOut.classList.remove('filled');
    clipOut.innerHTML = '<div class="empty" data-i18n="clip.empty">' + esc(t('clip.empty')) + '</div>';
  }
  $('#clip-clear').onclick = resetClip;
  function clipError() {
    resetClip();
    view.clip = () => { clipOut.innerHTML = scope('clip.error'); };
    view.clip();
  }
  async function openClip(file, demo = false) {
    const version = clipVersion;
    if (!file?.size || file.size > 20 * 1024 * 1024 || !/^(video|audio)\//.test(file.type)) return clipError();
    const player = document.createElement(file.type.split('/')[0]);
    player.controls = true;
    player.preload = 'metadata';
    preview.replaceChildren(player);
    clipUrl = URL.createObjectURL(file);
    let timeout;
    try {
      const ready = new Promise((resolve, reject) => {
        timeout = setTimeout(reject, 10000);
        player.onloadedmetadata = resolve;
        player.onerror = reject;
        player.src = clipUrl;
      });
      // Read only the edges. Matches in binary data are hints, never validated credentials.
      const limit = 128 * 1024;
      const [head, tail] = await Promise.all([file.slice(0, limit).text(), file.slice(Math.max(limit, file.size - limit)).text(), ready]);
      if (version !== clipVersion) return;
      if (!Number.isFinite(player.duration) || player.duration <= 0 || player.duration > 180) return clipError();
      const markers = [...new Set((head + '\n' + tail).match(/c2pa|trainedAlgorithmicMedia|synthetic speech/gi) || [])];
      const details = [file.type, Math.ceil(file.size / 1024) + ' KiB', player.duration.toFixed(1) + ' s'];
      if (player.videoWidth) details.push(player.videoWidth + ' × ' + player.videoHeight);
      const run = () => {
        if (version !== clipVersion) return;
        const words = transcript.value.trim();
        view.clip = () => {
          clipOut.classList.add('filled');
          clipOut.innerHTML = '<h2>' + esc(t(demo ? 'clip.fixture' : 'clip.unknown')) + '</h2><p>' + esc(details.join(' · ')) + '</p>' +
            (markers.length ? '<p>' + esc(t('clip.marker')) + ' · ' + esc(markers.join(', ')) + '</p>' : '') +
            scope(demo ? 'clip.known' : 'clip.limit') + (words ? scopeText(words) : scope('clip.noText'));
        };
        view.clip();
      };
      runClip.disabled = false;
      runClip.onclick = run;
      if (demo) {
        transcript.value = 'Hi Mum. My phone broke. This is my new number. Can you transfer two thousand five hundred dirhams to my friend?';
        run();
      }
    } catch { if (version === clipVersion) clipError(); }
    finally { clearTimeout(timeout); player.onloadedmetadata = player.onerror = null; }
  }
  clipFile.onchange = () => {
    const file = clipFile.files[0];
    if (!file) return;
    const words = preview.children.length ? '' : transcript.value;
    resetClip(); transcript.value = words; openClip(file);
  };
  function sampleClip(name, type) {
    return async () => {
      resetClip();
      const version = clipVersion;
      try {
        const response = await fetch(window.demoFiles?.[name] || name);
        if (!response.ok) throw Error('Sample unavailable');
        const blob = await response.blob();
        if (version === clipVersion) await openClip(new File([blob], name, { type }), true);
      } catch { if (version === clipVersion) clipError(); }
    };
  }
  $('#clip-demo').onclick = sampleClip('example.mp3','audio/mpeg');
  $('#video-demo').onclick = sampleClip('family.webm','video/webm');
  transcript.oninput = () => { view.clip = null; clipOut.textContent = ''; };
  // ---------- RED TEAM LAB ----------
  $('#lab-run').onclick = () => showLab(false);
  $('#challenge').onclick = () => showLab(true);
  function showLab(challenge) {
    const rows = challenge ? window.classCases.map((c,i) => ({
      kind: 'message', control: c.label === 'benign', run: () => E.analyzeMessage(c.text),
      s: { title: 'Case ' + (i+1), title_hi: 'उदाहरण ' + (i+1), technique: c.text }
    })) : [
      ...S.messages.map(m => ({ kind: 'message', s: m, control: m.id.startsWith('genuine'), run: () => E.analyzeMessage(m.text), text: m.text })),
      ...S.identities.map(m => ({ kind: 'identity', s: m, control: m.id === 'real-student', run: () => E.analyzeIdentity(m.data) })),
    ];
    rows.forEach(r => { r.res = r.run(); });
    const draw = () => {
      const ok = r => (r.control ? r.res.risk < 40 : r.res.risk >= 40);
      const caught = rows.filter(ok).length;
      const misses = rows.filter(r => !r.control && !ok(r)).length;
      const alarms = rows.filter(r => r.control && !ok(r)).length;
      $('#lab-out').innerHTML = `<p class="labsum">${esc(t('lab.summary', { n: caught, t: rows.length }))}</p>
      <div class="scope">${esc(t("lab.metrics", { m: misses, a: alarms }))}</div>
      <div class="tablewrap" style="border:0"><table class="lab"><thead><tr><th>${esc(t('lab.input'))}</th><th>${esc(t(challenge ? 'challenge.words' : 'lab.tech'))}</th><th>${esc(t('lab.risk'))}</th><th>${esc(t('lab.top'))}</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(sampleTitle(r.s))}</b><small>${esc(t('lab.' + r.kind))}${r.control ? ' · ' + esc(t('lab.control')) : ''}</small></td><td>${esc(sampleTech(r.s))}</td>
        <td class="score" style="--c:${levelColor(levelOf(r.res.risk))}">${r.res.risk}</td>
        <td>${r.res.signals.slice(0, 3).map(s => `<code>${esc(T.signal(s).label)}</code>`).join(' ') || '<small>—</small>'}</td>
        <td class="${ok(r) ? 'caught' : 'missed'}">${ok(r) ? esc(r.control ? t('lab.notFlagged') : t('lab.caught')) : esc(t(r.control ? 'lab.alarm' : 'lab.missed'))}</td></tr>`).join('')}
      </tbody></table></div>`;
    };
    view.lab = draw; draw();
  }

  // ---------- start ----------
  applyLanguage();
  const initial = tabs.find(x => '#' + x.id.replace('tab-', '') === location.hash);
  if (initial) selectTab(initial, false);
})();
