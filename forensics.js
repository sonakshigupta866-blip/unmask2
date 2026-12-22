/*
 * Unmask — client-side image forensics.
 *  1. Metadata forensics: parses JPEG EXIF/XMP/APP segments and PNG text chunks with no libraries,
 *     looking for editing software, AI-generator fingerprints, C2PA content credentials and
 *     timestamp inconsistencies.
 *  2. Error Level Analysis (ELA): re-saves the image at a known JPEG quality and measures how much
 *     each region changes. Regions with a different compression history (pasted / retouched) stand
 *     out. A block grid + z-score turns the heatmap into a numeric, explainable finding.
 */
(function (root) {
  'use strict';

  // ---------- Metadata ----------

  function parseMetadata(buf) {
    const bytes = new Uint8Array(buf);
    const meta = { format: 'unknown', tags: {}, segments: [], xmp: '', textChunks: {}, quality: null };
    if (bytes[0] === 0xFF && bytes[1] === 0xD8) { meta.format = 'jpeg'; parseJpeg(bytes, meta); }
    else if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) { meta.format = 'png'; parsePng(bytes, meta); }
    else if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[8] === 0x57 && bytes[9] === 0x45) meta.format = 'webp';
    return meta;
  }

  function ascii(bytes, start, len) { let s = ''; for (let i = 0; i < len && start + i < bytes.length; i++) s += String.fromCharCode(bytes[start + i]); return s; }

  function parseJpeg(b, meta) {
    let i = 2;
    while (i < b.length - 4 && meta.segments.length < 2048) {
      if (b[i] !== 0xFF) { i++; continue; }
      const marker = b[i + 1];
      if (marker === 0xD9 || marker === 0xDA) { meta.segments.push(marker === 0xDA ? 'SOS' : 'EOI'); break; }
      if (marker >= 0xD0 && marker <= 0xD7) { i += 2; continue; }
      const len = (b[i + 2] << 8) | b[i + 3];
      if (len < 2 || i + 2 + len > b.length) break;
      const start = i + 4;
      const name = marker >= 0xE0 && marker <= 0xEF ? 'APP' + (marker - 0xE0) : marker === 0xDB ? 'DQT' : marker === 0xFE ? 'COM' : marker === 0xC0 || marker === 0xC2 ? 'SOF' : 'M' + marker.toString(16);
      meta.segments.push(name);
      if (marker === 0xE1) {
        const id = ascii(b, start, 6);
        if (id === 'Exif\0\0') parseTiff(b, start + 6, meta);
        else if (ascii(b, start, 28).startsWith('http://ns.adobe.com/xap/1.0/')) meta.xmp += ascii(b, start, len - 2);
      } else if (marker === 0xED) meta.tags.PhotoshopIRB = true;
      else if (marker === 0xEB) { const s = ascii(b, start, Math.min(len - 2, 200)); if (/jumb|c2pa/i.test(s)) meta.tags.C2PA = true; }
      else if (marker === 0xFE) meta.tags.Comment = ascii(b, start, Math.min(len - 2, 200));
      else if (marker === 0xDB && meta.quality == null) meta.quality = estimateQuality(b, start, len - 2);
      else if (marker === 0xEE && ascii(b, start, 5) === 'Adobe') meta.tags.AdobeAPP14 = true;
      i = start + len - 2;
    }
  }

  // Estimate JPEG quality from the first (luminance) quantisation table, IJG scaling.
  const STD_LUMA = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
  function estimateQuality(b, start, len) {
    if (len < 65) return null;
    const precision = b[start] >> 4;
    if (precision !== 0) return null;
    let sumQ = 0, sumS = 0;
    for (let k = 0; k < 64; k++) { sumQ += b[start + 1 + k]; sumS += STD_LUMA[k]; }
    const scale = (sumQ * 100) / sumS;
    const q = scale <= 100 ? (200 - scale) / 2 : 5000 / scale;
    return Math.max(1, Math.min(100, Math.round(q)));
  }

  const TIFF_TAGS = { 0x010F: 'Make', 0x0110: 'Model', 0x0131: 'Software', 0x0132: 'DateTime', 0x013B: 'Artist', 0x8298: 'Copyright', 0x010E: 'ImageDescription', 0x9003: 'DateTimeOriginal', 0x9004: 'DateTimeDigitized', 0xA434: 'LensModel', 0x8827: 'ISO', 0x829A: 'ExposureTime', 0x829D: 'FNumber' };
  function parseTiff(b, base, meta) {
    const le = b[base] === 0x49;
    const u16 = o => le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1];
    const u32 = o => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3])) >>> 0;
    if (u16(base + 2) !== 42) return;
    const seen = new Set();
    const readIfd = (off, depth) => {
      if (!off || depth > 3 || seen.has(off) || base + off + 2 > b.length) return;
      seen.add(off);
      const n = u16(base + off);
      for (let k = 0; k < n && k < 200; k++) {
        const e = base + off + 2 + k * 12;
        if (e + 12 > b.length) break;
        const tag = u16(e), type = u16(e + 2), count = u32(e + 4);
        if (tag === 0x8769) { readIfd(u32(e + 8), depth + 1); continue; }
        if (tag === 0x8825) { meta.tags.GPS = true; continue; }
        const name = TIFF_TAGS[tag];
        if (!name) continue;
        if (type === 2) { const p = count > 4 ? base + u32(e + 8) : e + 8; meta.tags[name] = ascii(b, p, Math.min(count, 1024)).replace(/\0+$/, '').trim(); }
        else if (type === 3) meta.tags[name] = u16(e + 8);
        else if (type === 4) meta.tags[name] = u32(e + 8);
        else if (type === 5) { const p = base + u32(e + 8); const d = u32(p + 4); meta.tags[name] = d ? +(u32(p) / d).toFixed(4) : null; }
      }
    };
    readIfd(u32(base + 4), 0);
  }

  function parsePng(b, meta) {
    let i = 8;
    while (i + 8 < b.length && meta.segments.length < 2048) {
      const len = (b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0;
      if (i + 12 + len > b.length) break;
      const type = ascii(b, i + 4, 4);
      meta.segments.push(type);
      if (type === 'tEXt' || type === 'iTXt') {
        const body = ascii(b, i + 8, Math.min(len, 4000));
        const [k, ...rest] = body.split('\0');
        meta.textChunks[k] = rest.join(' ').replace(/\0/g, ' ').slice(0, 600);
        if (k === 'XML:com.adobe.xmp') meta.xmp += body;
      }
      if (type === 'eXIf') parseTiff(b, i + 8, meta);
      if (type === 'caBX') meta.tags.C2PA = true;
      if (type === 'IEND') break;
      i += 12 + len;
    }
  }

  const EDITORS = /photoshop|gimp|lightroom|snapseed|picsart|canva|facetune|pixlr|affinity|paint\.net|meitu|faceapp|remini|photoroom|capcut/i;
  const AI_GEN = /dall[-·\s]?e|midjourney|stable[\s-]?diffusion|firefly|imagen|gemini|ideogram|leonardo|flux|sdxl|comfyui|automatic1111|novelai|trainedAlgorithmicMedia|compositeWithTrainedAlgorithmicMedia|openai|bing image creator|nano banana|titan image|amazon nova canvas/i;

  function metadataSignals(meta, file) {
    const s = [], info = [];
    const t = meta.tags;
    const add = (id, label, weight, evidence, explanation) => s.push({ id, label, weight, evidence: [].concat(evidence), explanation, category: 'metadata' });
    const all = [t.Software, t.Comment, t.ImageDescription, t.Artist, meta.xmp, ...Object.entries(meta.textChunks).map(([k, v]) => k + ' ' + v)].filter(Boolean).join(' \n ');

    const ai = all.match(AI_GEN);
    if (ai) add('ai-generator', 'Possible AI reference in metadata', 0.7, ai[0], 'A metadata field mentions a generator or synthetic source. Descriptions, edits or copied tags may also cause this match.');
    if (meta.textChunks.parameters || meta.textChunks.prompt || meta.textChunks.workflow) add('sd-params', 'Diffusion-model generation parameters', 0.7, Object.keys(meta.textChunks).filter(k => /parameters|prompt|workflow/.test(k)), 'PNG text chunks contain prompts / sampler settings that Stable Diffusion tools embed in generated images.');
    const ed = all.match(EDITORS) || (t.PhotoshopIRB && ['Photoshop resource block']);
    if (ed) add('editor', 'Edited with image software', 0.3, t.Software || ed[0], 'Editing software left its signature. Editing is not proof of deception, but the content may differ from what the camera captured.');
    if (t.DateTime && t.DateTimeOriginal && t.DateTime !== t.DateTimeOriginal) add('time-mismatch', 'Modified after capture', 0.2, `captured ${t.DateTimeOriginal}, modified ${t.DateTime}`, 'The file was re-saved after it was taken.');
    if (meta.format === 'jpeg' && !t.Make && !t.Model && !t.DateTimeOriginal) add('no-camera', 'No camera metadata', 0.12, 'EXIF camera fields missing', 'Camera originals normally record make, model and capture time. Missing EXIF means the image was stripped, screenshotted, downloaded from social media or generated — provenance is unknown.');
    if (meta.quality != null && meta.quality < 70) add('low-quality', 'Heavily recompressed', 0.1, `estimated JPEG quality ≈ ${meta.quality}`, 'Repeated recompression (forwarding chains) destroys forensic traces and is typical of viral images.');
    if (meta.format === 'png' && !Object.keys(meta.textChunks).length && file && /screenshot/i.test(file.name)) info.push('PNG screenshot — screenshots can depict fabricated chats or posts; verify the original source.');

    if (t.C2PA) info.push('C2PA Content Credentials marker found. Signature and trust were not checked.');
    if (t.Make || t.Model) info.push(`Camera: ${[t.Make, t.Model].filter(Boolean).join(' ')}`);
    if (t.DateTimeOriginal) info.push(`Captured: ${t.DateTimeOriginal}`);
    if (t.GPS) info.push('Contains GPS location (privacy note: strip before sharing).');
    if (meta.quality != null) info.push(`Estimated JPEG quality: ${meta.quality}`);
    return { signals: s, info };
  }

  // ---------- Error Level Analysis ----------

  function loadImage(src) {
    return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = src; });
  }

  async function errorLevelAnalysis(img, opts = {}) {
    const quality = opts.quality || 0.9, maxSide = opts.maxSide || 1024, block = opts.block || 16;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c1 = document.createElement('canvas'); c1.width = w; c1.height = h;
    const x1 = c1.getContext('2d', { willReadFrequently: true }); x1.drawImage(img, 0, 0, w, h);
    const a = x1.getImageData(0, 0, w, h).data;
    const re = await loadImage(c1.toDataURL('image/jpeg', quality));
    const c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
    const x2 = c2.getContext('2d', { willReadFrequently: true }); x2.drawImage(re, 0, 0);
    const b = x2.getImageData(0, 0, w, h).data;

    const out = x2.createImageData(w, h);
    const bw = Math.ceil(w / block), bh = Math.ceil(h / block);
    const sums = new Float64Array(bw * bh), counts = new Uint32Array(bw * bh);
    let total = 0, maxDiff = 1;
    const diffs = new Float32Array(w * h);
    for (let p = 0, i = 0; p < a.length; p += 4, i++) {
      const d = (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2])) / 3;
      diffs[i] = d; total += d; if (d > maxDiff) maxDiff = d;
      const bx = Math.floor((i % w) / block), by = Math.floor(i / w / block);
      sums[by * bw + bx] += d; counts[by * bw + bx]++;
    }
    const amp = 255 / Math.max(8, maxDiff * 0.7);
    for (let i = 0; i < diffs.length; i++) {
      const v = Math.min(255, diffs[i] * amp);
      // perceptual "heat": dark blue → teal → yellow → white
      out.data[i * 4] = v > 128 ? 255 : v * 2;
      out.data[i * 4 + 1] = Math.min(255, v * 1.6);
      out.data[i * 4 + 2] = v < 128 ? 90 + v : Math.max(0, 255 - (v - 128) * 2);
      out.data[i * 4 + 3] = 255;
    }
    x2.putImageData(out, 0, 0);

    // Block statistics → localised anomaly detection (robust z-score with median/MAD)
    const means = []; for (let k = 0; k < sums.length; k++) if (counts[k]) means.push(sums[k] / counts[k]);
    const sorted = [...means].sort((p, q) => p - q);
    const med = sorted[Math.floor(sorted.length / 2)] || 0;
    const mad = [...means].map(m => Math.abs(m - med)).sort((p, q) => p - q)[Math.floor(means.length / 2)] || 0.001;
    const hot = [];
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const k = by * bw + bx; if (!counts[k]) continue;
      const z = (sums[k] / counts[k] - med) / (1.4826 * mad + 0.05);
      if (z > 4) hot.push({ bx, by, z });
    }
    // Mark hot blocks on overlay
    x2.strokeStyle = 'rgba(255,60,90,0.95)'; x2.lineWidth = 2;
    const hotBox = hot.length ? hot.reduce((r, q) => ({ x0: Math.min(r.x0, q.bx), y0: Math.min(r.y0, q.by), x1: Math.max(r.x1, q.bx), y1: Math.max(r.y1, q.by) }), { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }) : null;
    const hotFraction = hot.length / Math.max(1, means.length);
    // Only outline when anomalies are concentrated (a splice), not spread everywhere (texture)
    let concentrated = false;
    if (hotBox) {
      const boxArea = (hotBox.x1 - hotBox.x0 + 1) * (hotBox.y1 - hotBox.y0 + 1);
      concentrated = hot.length >= 3 && hot.length / boxArea > 0.35 && hotFraction < 0.35;
      if (concentrated) x2.strokeRect(hotBox.x0 * block, hotBox.y0 * block, (hotBox.x1 - hotBox.x0 + 1) * block, (hotBox.y1 - hotBox.y0 + 1) * block);
    }
    const region = hotBox && concentrated ? describeRegion(hotBox, bw, bh) : null;
    return {
      heatmap: c2.toDataURL('image/png'), width: w, height: h,
      meanError: +(total / diffs.length).toFixed(2), hotBlocks: hot.length, hotFraction: +hotFraction.toFixed(3),
      concentrated, region, maxZ: hot.length ? +Math.max(...hot.map(q => q.z)).toFixed(1) : 0,
    };
  }

  function describeRegion(box, bw, bh) {
    const cx = (box.x0 + box.x1 + 1) / 2 / bw, cy = (box.y0 + box.y1 + 1) / 2 / bh;
    const v = cy < 0.34 ? 'top' : cy > 0.66 ? 'bottom' : 'middle';
    const hz = cx < 0.34 ? 'left' : cx > 0.66 ? 'right' : 'centre';
    const pct = Math.round(100 * ((box.x1 - box.x0 + 1) * (box.y1 - box.y0 + 1)) / (bw * bh));
    return { position: v === 'middle' && hz === 'centre' ? 'centre' : `${v}-${hz}`, areaPercent: pct };
  }

  function elaSignals(ela, meta) {
    const s = [];
    if (ela.concentrated && ela.region) {
      const w = Math.min(0.6, 0.3 + ela.maxZ / 60);
      s.push({ id: 'ela-local', category: 'pixels', label: 'Localised compression inconsistency', weight: w,
        evidence: [`${ela.hotBlocks} anomalous blocks in the ${ela.region.position} (~${ela.region.areaPercent}% of image), peak z-score ${ela.maxZ}`],
        explanation: 'Error Level Analysis shows one area re-compressing very differently from the rest. Texture, rescaling and edits can all produce this effect. See the outlined box on the heatmap.' });
    } else if (ela.hotFraction > 0.35) {
      s.push({ id: 'ela-uniform', category: 'pixels', label: 'High error level across the image', weight: 0.08,
        evidence: [`${Math.round(ela.hotFraction * 100)}% of blocks elevated`], explanation: 'Widespread high error level usually reflects texture/edges or a never-compressed source (PNG/AI render) rather than a local edit — weak evidence on its own.' });
    }
    if (meta.format === 'png' && ela.meanError > 2.5) s.push({ id: 'ela-png', category: 'pixels', label: 'Lossless image with no compression history', weight: 0.05, evidence: [`mean error ${ela.meanError}`], explanation: 'PNG images have no JPEG history, so ELA is less informative; AI generators and screenshots commonly output PNG.' });
    return s;
  }

  async function analyzeImageFile(file) {
    if (!file.size || file.size > 12 * 1024 * 1024) throw new Error('Select a file up to 12 MiB');
    const buf = await file.arrayBuffer();
    const meta = parseMetadata(buf);
    if (meta.format === 'unknown') throw new Error('Expected JPEG, PNG or WebP');
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      if (img.naturalWidth * img.naturalHeight > 32000000) throw new Error('Maximum 32 megapixels');
      const ela = await errorLevelAnalysis(img);
      const md = metadataSignals(meta, file);
      const signals = [...md.signals, ...elaSignals(ela, meta)].sort((a, b) => b.weight - a.weight);
      const E = root.UnmaskEngine;
      const risk = E.combine(signals);
      return { kind: 'image', risk, verdict: imageVerdict(risk), signals, info: md.info, meta, ela, objectUrl: url,
        dims: { w: img.naturalWidth, h: img.naturalHeight }, file: { name: file.name, size: file.size, type: file.type } };
    } catch (e) { URL.revokeObjectURL(url); throw e; }
  }

  function imageVerdict(risk) {
    if (risk >= 60) return { level: 'high', label: 'Strong file clues — verify source' };
    if (risk >= 35) return { level: 'medium', label: 'Possible manipulation — verify source' };
    if (risk >= 15) return { level: 'low', label: 'Provenance unclear' };
    return { level: 'clean', label: 'No manipulation signals found' };
  }

  const api = { parseMetadata, metadataSignals, analyzeImageFile, estimateQuality, imageVerdict };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UnmaskForensics = api;
})(typeof window !== 'undefined' ? window : globalThis);
