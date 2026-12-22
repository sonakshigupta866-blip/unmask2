/* Unmask — UI controller (bilingual, privacy-first) */
(function () {
  'use strict';
  const E = window.UnmaskEngine, F = window.UnmaskForensics, S = window.UnmaskSamples, T = window.UnmaskI18N;
  const API = ((window.UNMASK_CONFIG || {}).apiUrl || '').replace(/\/+$/, '');
  const $ = (sel, el = document) => el.querySelector(sel);
  const t = (k, v) => T.t(k, v);

  // ---------- utils ----------
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const levelColor = l => `var(--${l})`;
  const levelOf = risk => E.verdictFor(risk).level;
  const hi = () => T.lang === 'hi';
  const sampleTitle = s => (hi() && s.title_hi) || s.title;
  const sampleTech = s => (hi() && s.technique_hi) || s.technique;

  async function callApi(task, payload) {
    if (!API) return null;
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 35000);
    try {
      const r = await fetch(API + '/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task, lang: T.lang, ...payload }), signal: ctrl.signal });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      return data;
    } finally { clearTimeout(tm); }
  }

  let apiState = API ? 'checking' : 'local', apiModel = '';
  async function checkHealth() {
    if (!API) return renderStatus();
    try { const d = await (await fetch(API + '/health')).json(); apiState = d.ok ? 'ok' : 'down'; apiModel = d.model || ''; }
    catch { apiState = 'down'; }
    renderStatus();
  }
  function renderStatus() {
    const el = $('#status');
    el.className = 'status ' + (apiState === 'ok' ? 'ok' : 'local');
    $('.txt', el).textContent = apiState === 'ok' ? `${t('status.ok')} · ${apiModel}` : apiState === 'down' ? t('status.down') : t('status.local');
    $('#lab-ai-wrap').hidden = apiState !== 'ok';
  }

  /** Blend rule engine and AI: leans toward the more cautious score, never hides disagreement. */
  function fuse(local, ai) {
    if (ai == null || Number.isNaN(ai)) return local;
    return Math.round(Math.max(local, ai) * 0.6 + Math.min(local, ai) * 0.4);
  }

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
        <span class="w">+${Math.round(s.weight * 100)} ${esc(t('res.weight'))}</span></header>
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

  function victimBox() {
    return `<div class="victim"><h4>${esc(t('res.victimTitle'))}</h4><p>${t('res.victimBody')}</p>
      <button type="button" class="linkbtn" data-goto="tab-safety">${esc(t('res.victimMore'))}</button></div>`;
  }

  function aiList(items, fmt) { return items && items.length ? `<ul>${items.map(fmt).join('')}</ul>` : ''; }
  const tacticLi = x => `<li><b>${esc(x.name)}</b>${x.evidence ? ` — <code>${esc(x.evidence)}</code>` : ''}${x.why ? `<br><span class="vsub">${esc(x.why)}</span>` : ''}</li>`;
  const aiLoading = () => `<h3>${esc(t('ai.title'))}</h3><div class="ai"><div class="loading"><span class="spin"></span>${esc(t('ai.loading'))}</div></div>`;
  const aiError = e => `<h3>${esc(t('ai.title'))}</h3><div class="alert err">${esc(t('ai.err', { e: e.message || e }))}</div>`;
  const metaLine = m => m ? `<p class="src">${esc(m.model)} · ${m.latency_ms} ms</p>` : '';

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
    const go = e.target.closest('[data-goto]'); if (go) selectTab($('#' + go.dataset.goto));
  });

  // ---------- navigation (vertical tabs) ----------
  const tabs = [...document.querySelectorAll('[role=tab]')];
  function selectTab(tb, focus = true) {
    tabs.forEach(x => { const on = x === tb; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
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
    $('#privacy-body').textContent = API ? t('privacy.bodyApi') : t('privacy.body');
    $('#footer-by').textContent = t('footer.by', T.builderVars());
    for (const name of ['safety', 'law', 'about']) $('#panel-' + name).innerHTML = T.section(name);
    buildChips();
    if (currentFile) $('#img-drop-text').textContent = `${t('img.selected')}: ${currentFile.name} (${Math.round(currentFile.size / 1024)} KB)`;
    renderStatus();
    Object.keys(view).forEach(redraw);
    document.dispatchEvent(new Event('unmask:lang'));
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
      const blob = await (await fetch(s.src)).blob();
      setFile(new File([blob], s.src.split('/').pop(), { type: 'image/jpeg' }));
      if (s.id === 'spliced') $('#img-caption').value = hi() ? 'लाइव: शहर के बीच बांध टूटने की चेतावनी लगी — तुरंत घर खाली करें!' : 'LIVE: Dam burst warning sign put up in the city centre — evacuate now!';
      runImage();
    })));
  }

  // ---------- MESSAGE ----------
  $('#msg-run').onclick = runMessage;
  $('#msg-text').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runMessage(); });

  async function runMessage() {
    const text = $('#msg-text').value;
    if (!text.trim()) { $('#msg-text').focus(); return; }
    $('#msg-text').value = ''; // privacy: wipe the input as soon as we have it
    const r = E.analyzeMessage(text);
    const types = E.matchScamTypes(text, r);
    let aiRes = null, aiState = API ? 'loading' : 'none', aiErr = null;
    const draw = () => {
      const aiRisk = aiRes?.ai?.risk;
      const final = fuse(r.risk, aiRisk);
      const lvl = E.verdictFor(final).level;
      const out = $('#msg-out'); out.classList.add('filled');
      out.innerHTML = resultBar('message') + verdictBlock({
        value: final, unit: t('res.risk'), level: lvl, label: t('level.' + lvl),
        sub: t('res.signals', { s: r.signals.length, l: r.stats.links, h: r.stats.hiddenChars }),
        pills: [[t('res.engine'), r.risk], ...(aiRisk != null ? [[t('res.ai'), aiRisk]] : [])],
      }) +
        (r.hiddenText ? `<div class="alert">${t('res.hidden', { x: `<code>${esc(r.hiddenText)}</code>` })}</div>` : '') +
        (final >= 40 ? similarScams(types) + victimBox() : final >= 15 ? `<div class="alert">${esc(t('res.lowTip'))}</div>` : '') +
        `<h3>${esc(t('res.highlight'))}</h3><div class="textview">${renderText(text, r.highlights)}</div>` +
        signalsBlock(r.signals, t('res.why')) + aiBlock();
    };
    const aiBlock = () => {
      if (aiState === 'none') return `<p class="vsub" style="margin-top:14px">🔒 ${esc(t('res.aiNote'))}</p>`;
      if (aiState === 'loading') return aiLoading();
      if (aiState === 'error') return aiError(aiErr);
      const a = aiRes.ai || {};
      return `<h3>${esc(t('ai.title'))}</h3><div class="ai"><p><b>${esc((a.category || '').toUpperCase())}</b> ${esc(a.summary || '')}</p>
        ${aiList(a.tactics, tacticLi)}${a.advice?.length ? `<h3>${esc(t('ai.todo'))}</h3>` + aiList(a.advice, x => `<li>${esc(x)}</li>`) : ''}
        ${a.verify_with?.length ? `<h3>${esc(t('ai.verify'))}</h3>` + aiList(a.verify_with, x => `<li>${esc(x)}</li>`) : ''}${metaLine(aiRes.meta)}</div>`;
    };
    view.message = draw; draw();
    if (!API) return;
    try { aiRes = await callApi('message', { text, revealed: r.revealed, signals: r.signals }); aiState = 'done'; }
    catch (e) { aiState = 'error'; aiErr = e; }
    if (view.message === draw) draw();
  }

  // ---------- IDENTITY ----------
  const idForm = $('#id-form');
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

  async function runIdentity() {
    const p = readForm();
    idForm.reset(); // privacy: wipe the form as soon as we have the values
    const r = E.analyzeIdentity(p);
    let aiRes = null, aiState = API ? 'loading' : 'none', aiErr = null;
    const draw = () => {
      const aiCred = aiRes?.ai?.credibility;
      const finalRisk = fuse(100 - r.credibility, aiCred != null ? 100 - aiCred : null);
      const cred = 100 - finalRisk;
      const lvl = cred >= 75 ? 'clean' : cred >= 50 ? 'low' : cred >= 30 ? 'medium' : 'high';
      const out = $('#id-out'); out.classList.add('filled');
      out.innerHTML = resultBar('identity') + verdictBlock({ value: cred, unit: t('res.cred'), level: lvl, label: t('idl.' + lvl),
        sub: t('res.flags', { r: r.signals.length, g: r.positives.length }),
        pills: [[t('res.engine'), r.credibility], ...(aiCred != null ? [[t('res.ai'), aiCred]] : [])] }) +
        (cred < 50 ? victimBox() : '') +
        signalsBlock(r.signals, t('res.red')) +
        (r.positives.length ? `<h3>${esc(t('res.green'))}</h3><ul class="kv">${r.positives.map(x => `<li>${esc(T.line(x))}</li>`).join('')}</ul>` : '') +
        (aiState === 'none' ? `<p class="vsub" style="margin-top:14px">🔒 ${esc(t('res.aiNote'))}</p>` : aiState === 'loading' ? aiLoading() : aiState === 'error' ? aiError(aiErr) :
          `<h3>${esc(t('ai.title'))}</h3><div class="ai"><p>${esc(aiRes.ai?.summary || '')}</p>${aiList(aiRes.ai?.red_flags, tacticLi)}
          ${aiRes.ai?.how_to_verify?.length ? `<h3>${esc(t('ai.how'))}</h3>` + aiList(aiRes.ai.how_to_verify, x => `<li>${esc(x)}</li>`) : ''}${metaLine(aiRes.meta)}</div>`);
    };
    view.identity = draw; draw();
    if (!API) return;
    try { aiRes = await callApi('identity', { profile: p, signals: r.signals }); aiState = 'done'; }
    catch (e) { aiState = 'error'; aiErr = e; }
    if (view.identity === draw) draw();
  }

  // ---------- IMAGE ----------
  const imgFile = $('#img-file'), drop = $('#img-drop');
  let currentFile = null, lastImageUrl = null;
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
    const file = currentFile, caption = $('#img-caption').value;
    // privacy: wipe the inputs as soon as we have them
    imgFile.value = ''; $('#img-caption').value = ''; setFile(null);
    const out = $('#img-out'); out.classList.add('filled');
    out.innerHTML = `<div class="loading"><span class="spin"></span>${esc(t('img.loading'))}</div>`;
    let r;
    try { r = await F.analyzeImageFile(file); }
    catch (e) { out.innerHTML = `<div class="alert err">${esc(t('err.image', { e: e.message || e }))}</div>`; return; }
    if (lastImageUrl) URL.revokeObjectURL(lastImageUrl);
    lastImageUrl = r.objectUrl;
    const extra = [];
    let aiRes = null, aiState = API ? 'loading' : 'none', aiErr = null;
    const draw = () => {
      const sig = [...r.signals, ...extra].sort((a, b) => b.weight - a.weight);
      const local = E.combine(sig);
      const aiRisk = aiRes?.ai?.manipulation_risk;
      const final = fuse(local, aiRisk);
      const lvl = F.imageVerdict(final).level;
      out.innerHTML = resultBar('image') + verdictBlock({ value: final, unit: t('res.risk'), level: lvl, label: t('iml.' + lvl),
        sub: `${r.file.name} · ${r.dims.w}×${r.dims.h} · ${r.meta.format.toUpperCase()}`,
        pills: [[t('res.forensics'), local], ...(aiRisk != null ? [[t('res.ai'), aiRisk]] : [])] }) +
        (caption ? `<p class="vsub">“${esc(caption)}”</p>` : '') +
        `<div class="imgs"><figure><img src="${r.objectUrl}" alt="${esc(t('img.orig'))}"><figcaption>${esc(t('img.orig'))}</figcaption></figure>
          <figure><img src="${r.ela.heatmap}" alt="${esc(t('img.ela'))}"><figcaption>${esc(t('img.ela'))}${r.ela.region ? ' · ' + esc(t('img.box')) : ''}</figcaption></figure></div>` +
        (final >= 35 ? similarScams([{ id: 'misinfo', trigger: '' }]) : '') +
        signalsBlock(sig, t('res.forensicWhy')) +
        (r.info.length ? `<h3>${esc(t('res.meta'))}</h3><ul class="kv">${r.info.map(x => `<li>${esc(T.line(x))}</li>`).join('')}</ul>` : '') +
        (aiState === 'none' ? `<p class="vsub" style="margin-top:14px">🔒 ${esc(t('res.aiNote'))}</p>` : aiState === 'loading' ? aiLoading() : aiState === 'error' ? aiError(aiErr) :
          `<h3>${esc(t('ai.title'))}</h3><div class="ai"><p>${esc(aiRes.ai?.summary || '')}</p>${aiList(aiRes.ai?.findings, tacticLi)}
          ${aiRes.ai?.caption_consistency ? `<h3>${esc(t('ai.caption'))}</h3><p>${esc(aiRes.ai.caption_consistency)}</p>` : ''}${metaLine(aiRes.meta)}</div>`);
    };
    view.image = draw; draw();
    if (!API) return;
    try {
      const image = await F.toUploadJpeg(file, 1280);
      const forensics = { format: r.meta.format, jpegQuality: r.meta.quality, ela: { meanError: r.ela.meanError, hotBlocks: r.ela.hotBlocks, region: r.ela.region, peakZ: r.ela.maxZ },
        localSignals: r.signals.map(s => `${s.label}: ${s.evidence.join('; ')}`) };
      aiRes = await callApi('image', { image, caption, forensics });
      const lines = aiRes.rekognition?.text_lines || [];
      if (lines.length) {
        const tr = E.analyzeMessage(lines.join('\n'));
        if (tr.risk >= 25) extra.push({ id: 'ocr', category: 'text-in-image', label: 'Deceptive text inside the image', weight: Math.min(0.5, tr.risk / 200),
          evidence: tr.signals.slice(0, 3).map(s => T.signal(s).label), explanation: 'Text in the image shows deception cues (e.g. a screenshot of a scam or a fake alert).' });
      }
      aiState = 'done';
    } catch (e) { aiState = 'error'; aiErr = e; }
    if (view.image === draw) draw();
  }

  // ---------- RED TEAM LAB ----------
  $('#lab-run').onclick = async () => {
    const withAi = $('#lab-ai').checked && apiState === 'ok';
    const rows = [
      ...S.messages.map(m => ({ kind: 'message', s: m, control: m.id.startsWith('genuine'), run: () => E.analyzeMessage(m.text), text: m.text })),
      ...S.identities.map(m => ({ kind: 'identity', s: m, control: m.id === 'real-student', run: () => { const r = E.analyzeIdentity(m.data); r.risk = 100 - r.credibility; return r; } })),
    ];
    rows.forEach(r => { r.res = r.run(); });
    const draw = () => {
      const ok = r => (r.control ? r.res.risk < 40 : r.res.risk >= 40);
      const caught = rows.filter(ok).length;
      $('#lab-out').innerHTML = `<p class="labsum">${esc(t('lab.summary', { n: caught, t: rows.length }))}</p>
      <div class="tablewrap" style="border:0"><table class="lab"><thead><tr><th>${esc(t('lab.input'))}</th><th>${esc(t('lab.tech'))}</th><th>${esc(t('lab.risk'))}</th>${withAi ? `<th>${esc(t('res.ai'))}</th>` : ''}<th>${esc(t('lab.top'))}</th><th></th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(sampleTitle(r.s))}</b><small>${esc(t('lab.' + r.kind))}${r.control ? ' · ' + esc(t('lab.control')) : ''}</small></td><td>${esc(sampleTech(r.s))}</td>
        <td class="score" style="--c:${levelColor(levelOf(r.res.risk))}">${r.res.risk}</td>
        ${withAi ? `<td class="score" style="--c:${levelColor(levelOf(r.ai ?? 0))}">${r.ai ?? (r.aiErr ? '—' : '…')}</td>` : ''}
        <td>${r.res.signals.slice(0, 3).map(s => `<code>${esc(T.signal(s).label)}</code>`).join(' ') || '<small>—</small>'}</td>
        <td class="${ok(r) ? 'caught' : 'missed'}">${ok(r) ? esc(r.control ? t('lab.notFlagged') : t('lab.caught')) : '✗'}</td></tr>`).join('')}
      </tbody></table></div>`;
    };
    view.lab = draw; draw();
    if (!withAi) return;
    for (const r of rows.filter(x => x.kind === 'message')) {
      try { const res = await callApi('message', { text: r.text, revealed: r.res.revealed, signals: r.res.signals }); r.ai = res.ai?.risk; }
      catch { r.aiErr = true; }
      if (view.lab === draw) draw();
    }
  };

  // ---------- API for the helper chatbot ----------
  window.UnmaskApp = {
    goTo(tabId, selector) {
      const tb = $('#' + tabId); if (!tb) return;
      selectTab(tb, false);
      if (selector) {
        const el = $(selector, $('#' + tb.getAttribute('aria-controls')));
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
      }
    },
    checkText(text) { selectTab($('#tab-message'), false); $('#msg-text').value = text; runMessage(); },
  };

  // ---------- start ----------
  applyLanguage();
  const initial = tabs.find(x => '#' + x.id.replace('tab-', '') === location.hash);
  if (initial) selectTab(initial, false);
  checkHealth();
})();
