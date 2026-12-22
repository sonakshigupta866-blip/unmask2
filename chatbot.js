/*
 * Unmask Helper — optional guide chatbot.
 * The user describes their problem (English, Hindi or Hinglish); the bot understands the intent
 * with keyword scoring, replies with short guidance and buttons that take them to the right
 * section. Pasted suspicious messages are checked directly. Runs fully in the browser; the
 * conversation is never saved and is erased when the chat is cleared or the page is closed.
 */
(function () {
  'use strict';
  const T = window.UnmaskI18N, E = window.UnmaskEngine;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- intents: keyword lists (English · Hinglish · Hindi) ----------
  const INTENTS = {
    victim: [/\b(lost|lose|losing) (my )?(money|rs|₹|\d)|\b(money|amount|rs\.?|₹ ?\d+) (was |got |has been )?(deducted|debited|gone|stolen|transferred)|\b(i )?(paid|sent money|transferred)\b|\b(shared|gave|told) (my |the |him |her |them )?(otp|pin|password|cvv|card)|\b(scammed|cheated|duped|defrauded|fraud (happened|with me)|been (hacked|scammed))\b|\bhacked\b|\bunauthori[sz]ed (transaction|payment)|\b(paise (kat|chale|gaye|cut)|otp (bata|de) (diya|di)|thag(i|a) (ho|gaya)|fraud ho gaya|hack ho gaya)|पैसे (कट|चले|गए)|ठग(ी|ा|े)|धोखा (हो|हुआ)|ओटीपी बता दिया|OTP बता दिया|हैक हो|खाते से पैसे/iu, 5],
    call: [/\b(phone|video|whatsapp) ?call|\bcalled me|\bcaller\b|\b(digital arrest|police (called|officer)|cbi|customs|narcotics|arrest warrant)\b|\b(call aaya|phone aaya)\b|कॉल (आया|आई)|फोन (आया|आई)|डिजिटल अरेस्ट|पुलिस वाल/iu, 3],
    message: [/\b(message|msg|sms|text|whatsapp|email|e-mail|mail|link|url|forward(ed)?|notification|lottery|kyc|otp request)\b|संदेश|मैसेज|मेसेज|लिंक|ईमेल|फॉरवर्ड|एसएमएस/iu, 2],
    profile: [/\b(profile|account|instagram|facebook|linkedin|twitter|telegram|recruiter|hr|seller|buyer|person|someone|stranger|friend request|pretend(ing)?|impersonat\w*|fake (id|account|profile)|is (he|she|this person) real)\b|प्रोफ़ाइल|प्रोफाइल|अकाउंट|नकली (आईडी|अकाउंट)|कोई (व्यक्ति|आदमी|लड़की)|अनजान/iu, 2],
    image: [/\b(photo|image|picture|pic|screenshot|edited|photoshop(ped)?|morphed|deepfake|ai[- ]generated)\b|फ़ोटो|फोटो|तस्वीर|स्क्रीनशॉट|एडिट/iu, 2],
    law: [/\b(law|legal|punish\w*|jail|prison|section|ipc|bns|it act|fir|case against|complain(t)? against|consequence)\b|कानून|क़ानून|सज़ा|सजा|जेल|धारा|एफआईआर|केस/iu, 2],
    safety: [/\b(safe|safety|protect|prevent|avoid|tips?|careful|precaution|how (do|can|to) i (stay|be|avoid))\b|सुरक्षित|बचें|बचाव|सावधान|कैसे बच/iu, 2],
    about: [/\b(how (does|do) (this|it|unmask) work|what is (this|unmask)|accura\w*|who (made|built)|explain (the )?(app|site|tool))\b|यह कैसे काम|unmask क्या/iu, 2],
    lab: [/\b(demo|test|red ?team|lab|attack|example)\b|उदाहरण|डेमो/iu, 1],
    greet: [/^(hi|hii+|hello|hey|namaste|namaskar|hola|good (morning|evening|afternoon))\b|^(नमस्ते|नमस्कार|हैलो)/iu, 1],
  };

  const STR = {
    en: {
      open: 'Need help? Ask me', title: 'Unmask Helper', sub: 'Tell me what happened — I\'ll take you to the right place',
      privacy: '🔒 This chat is not saved. It disappears when you clear it or close the page.',
      placeholder: 'Describe your problem, or paste a suspicious message…', send: 'Send', clear: 'Clear chat', close: 'Close',
      hello: 'Hi! 👋 I can help you check a suspicious message, profile or photo, or tell you what to do if you\'ve been scammed. What happened?',
      quick: ['I got a suspicious message', 'I lost money / shared my OTP', 'Someone is pretending to be someone', 'Is this photo fake?', 'I got a call from "police"', 'How do I stay safe?', 'What punishment do fraudsters get?'],
      victim: '🆘 I\'m sorry this happened. Act <b>right now</b>: the first hour matters most.<br><b>1.</b> Call <b>1930</b> (national cyber-fraud helpline)<br><b>2.</b> Call your bank to block your card / UPI<br><b>3.</b> Report at <a href="https://cybercrime.gov.in" target="_blank" rel="noopener">cybercrime.gov.in</a><br>I\'ll open the full step-by-step guide for you.',
      call: '📞 Real police, CBI or customs officers <b>never</b> arrest anyone on a video call or ask for money to "close a case". There is no such thing as a "digital arrest". <b>Hang up</b> and don\'t send any money. If you already paid, call <b>1930</b> immediately.',
      message: '💬 Paste the message into the message checker. It will show the risk score, highlight the suspicious parts, and tell you which known scam it looks like. You can also paste it right here and I\'ll check it.',
      pasted: 'I checked the text you pasted: <b>risk {risk}/100: {label}</b>. {extra}Opening the full analysis…',
      pastedHigh: 'Don\'t click any link or share any OTP/PIN. ',
      profile: '🪪 Use the profile checker: enter their name, username, email and what they claim to be (e.g. "bank officer", "recruiter"). It gives a credibility score with red flags, like an official claiming to use Gmail.',
      image: '🖼️ Use the image checker: upload the photo and it will show a heatmap of edited areas and check its hidden metadata for editing apps or AI generators. The photo never leaves your device.',
      law: '⚖️ Cyber fraud can mean up to 7 years in jail under BNS 318(4), up to life imprisonment for organised gangs (BNS 111), and IT Act 66C/66D charges. I\'ll open the full table.',
      safety: '🛡️ The 3 golden rules: <b>never share an OTP or UPI PIN</b>, <b>never install apps a stranger asks for</b>, and <b>always call back on the official number</b>. Here are all 10 rules.',
      about: 'ℹ️ Unmask checks messages, profiles and images with an explainable engine that runs in your browser, and shows the exact evidence for every score. Here\'s how it works.',
      lab: '🧪 The Red Team Lab runs 15 tricky scam samples (including Hindi and Hinglish ones) to show what Unmask catches. Let\'s open it.',
      greet: 'Hello! 😊 Tell me what happened: a message, a call, a profile, a photo, or have you already lost money?',
      fallback: 'I\'m not sure I understood. Could you pick one of these, or describe it in a few more words?',
      go: { message: 'Open message checker', identity: 'Open profile checker', image: 'Open image checker', safety: 'Open safety guide', victim: 'Open "If you\'ve been scammed" steps', law: 'Open law & punishment', about: 'How it works', lab: 'Open Red Team Lab', check: 'Check this text' },
    },
    hi: {
      open: 'मदद चाहिए? मुझसे पूछें', title: 'Unmask सहायक', sub: 'बताइए क्या हुआ — मैं आपको सही जगह ले चलूँगा',
      privacy: '🔒 यह चैट सेव नहीं होती। चैट मिटाने या पेज बंद करने पर गायब हो जाती है।',
      placeholder: 'अपनी समस्या लिखें, या संदिग्ध संदेश यहाँ चिपकाएँ…', send: 'भेजें', clear: 'चैट मिटाएँ', close: 'बंद करें',
      hello: 'नमस्ते! 👋 मैं संदिग्ध संदेश, प्रोफ़ाइल या फ़ोटो जाँचने में, या ठगी हो जाने पर क्या करें यह बताने में मदद कर सकता हूँ। क्या हुआ?',
      quick: ['मुझे एक संदिग्ध संदेश मिला', 'मेरे पैसे कट गए / OTP बता दिया', 'कोई किसी और का रूप धर रहा है', 'क्या यह फ़ोटो नकली है?', '"पुलिस" का कॉल आया', 'सुरक्षित कैसे रहूँ?', 'ठगों को क्या सज़ा मिलती है?'],
      victim: '🆘 दुख है कि ऐसा हुआ। <b>अभी</b> कदम उठाएँ, पहला घंटा सबसे ज़रूरी है:<br><b>1.</b> <b>1930</b> पर कॉल करें (राष्ट्रीय साइबर-धोखाधड़ी हेल्पलाइन)<br><b>2.</b> बैंक को कॉल करके कार्ड / UPI बंद करवाएँ<br><b>3.</b> <a href="https://cybercrime.gov.in" target="_blank" rel="noopener">cybercrime.gov.in</a> पर शिकायत करें<br>मैं आपके लिए पूरी गाइड खोल रहा हूँ।',
      call: '📞 असली पुलिस, CBI या कस्टम अफ़सर वीडियो कॉल पर <b>कभी</b> गिरफ़्तार नहीं करते, और "केस बंद करने" के पैसे नहीं माँगते। "डिजिटल अरेस्ट" जैसा कुछ नहीं होता। <b>फ़ोन काट दें</b> और कोई पैसे न भेजें। अगर पैसे भेज दिए हैं, तो तुरंत <b>1930</b> पर कॉल करें।',
      message: '💬 संदेश को संदेश-जाँच में चिपकाएँ। वह जोखिम स्कोर दिखाएगा, संदिग्ध हिस्से चिह्नित करेगा, और बताएगा कि यह किस जाने-माने घोटाले जैसा है। आप उसे यहीं भी चिपका सकते हैं, मैं जाँच दूँगा।',
      pasted: 'मैंने आपका चिपकाया टेक्स्ट जाँचा: <b>जोखिम {risk}/100: {label}</b>। {extra}पूरा विश्लेषण खोल रहा हूँ…',
      pastedHigh: 'किसी लिंक पर क्लिक न करें और OTP/PIN न बताएँ। ',
      profile: '🪪 प्रोफ़ाइल-जाँच इस्तेमाल करें: उनका नाम, यूज़रनेम, ईमेल और वे ख़ुद को क्या बताते हैं (जैसे "बैंक अफ़सर", "रिक्रूटर") भरें। यह ख़तरे के संकेतों के साथ भरोसे का स्कोर देगा, जैसे सरकारी अफ़सर का Gmail इस्तेमाल करना।',
      image: '🖼️ फ़ोटो-जाँच इस्तेमाल करें: फ़ोटो अपलोड करें, यह बदले गए हिस्सों का हीटमैप दिखाएगा और छिपे मेटाडेटा में एडिटिंग ऐप या AI के निशान जाँचेगा। फ़ोटो आपके डिवाइस से बाहर नहीं जाती।',
      law: '⚖️ साइबर धोखाधड़ी पर BNS 318(4) के तहत 7 साल तक जेल, संगठित गिरोहों पर उम्रक़ैद तक (BNS 111), और IT एक्ट 66C/66D के केस हो सकते हैं। मैं पूरी तालिका खोल रहा हूँ।',
      safety: '🛡️ 3 सुनहरे नियम: <b>OTP या UPI PIN कभी न बताएँ</b>, <b>अनजान के कहने पर कोई ऐप इंस्टॉल न करें</b>, और <b>हमेशा आधिकारिक नंबर पर ख़ुद कॉल करें</b>। यहाँ सभी 10 नियम हैं।',
      about: 'ℹ️ Unmask आपके ब्राउज़र में चलने वाले इंजन से संदेश, प्रोफ़ाइल और फ़ोटो जाँचता है, और हर स्कोर का सटीक सबूत दिखाता है। यह कैसे काम करता है, यहाँ देखें।',
      lab: '🧪 रेड टीम लैब 15 मुश्किल घोटाले वाले उदाहरण (हिंदी और हिंग्लिश वाले भी) चलाकर दिखाती है कि Unmask क्या पकड़ता है। चलिए खोलते हैं।',
      greet: 'नमस्ते! 😊 बताइए क्या हुआ: कोई संदेश, कॉल, प्रोफ़ाइल, फ़ोटो, या पैसे कट चुके हैं?',
      fallback: 'मैं ठीक से समझ नहीं पाया। इनमें से कुछ चुनें, या थोड़ा और विस्तार से बताएँ।',
      go: { message: 'संदेश-जाँच खोलें', identity: 'प्रोफ़ाइल-जाँच खोलें', image: 'फ़ोटो-जाँच खोलें', safety: 'सुरक्षा गाइड खोलें', victim: '"ठगी हो गई तो" वाले कदम खोलें', law: 'कानून और सज़ा खोलें', about: 'यह कैसे काम करता है', lab: 'रेड टीम लैब खोलें', check: 'यह टेक्स्ट जाँचें' },
    },
  };

  // intent → [reply key, buttons, auto-navigate target]
  const ROUTES = {
    victim: ['victim', ['victim', 'message'], 'victim'],
    call: ['call', ['victim', 'safety'], 'safety'],
    message: ['message', ['message'], 'message'],
    profile: ['profile', ['identity'], 'identity'],
    image: ['image', ['image'], 'image'],
    law: ['law', ['law'], 'law'],
    safety: ['safety', ['safety'], 'safety'],
    about: ['about', ['about'], 'about'],
    lab: ['lab', ['lab'], 'lab'],
    greet: ['greet', [], null],
  };
  const TARGET = { message: ['tab-message'], identity: ['tab-identity'], image: ['tab-image'], safety: ['tab-safety'], victim: ['tab-safety', '.card.danger'], law: ['tab-law'], about: ['tab-about'], lab: ['tab-lab'] };

  let chatLang = null; // null = follow the page language
  const L = () => STR[chatLang || T.lang] || STR.en;

  function detectIntents(text) {
    const scores = {};
    for (const [name, [re, w]] of Object.entries(INTENTS)) {
      const m = text.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'));
      if (m) scores[name] = m.length * w;
    }
    return Object.entries(scores).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }

  /** Does the user's text look like a pasted message to check, rather than a description? */
  function looksPasted(text) {
    if (text.length < 70) return null;
    const r = E.analyzeMessage(text);
    const hasLink = r.stats.links > 0;
    const firstPerson = /\b(i|me|my|mujhe|mera|meri|maine)\b|मुझे|मेरा|मेरी|मैंने/i.test(text.slice(0, 80));
    return (hasLink || r.risk >= 40) && !(firstPerson && r.risk < 40) ? r : null;
  }

  // ---------- UI ----------
  const root = document.createElement('div');
  root.className = 'chatbot';
  root.innerHTML = `
    <button type="button" class="cb-fab" aria-expanded="false" aria-controls="cb-panel"><span class="cb-fab-ico" aria-hidden="true">🤖</span><span class="cb-fab-txt"></span></button>
    <section class="cb-panel" id="cb-panel" role="dialog" aria-modal="false" aria-labelledby="cb-title" hidden>
      <header class="cb-head">
        <div class="cb-avatar" aria-hidden="true">🤖</div>
        <div><h2 id="cb-title"></h2><p class="cb-sub"></p></div>
        <button type="button" class="cb-x" data-cb="close">✕</button>
      </header>
      <p class="cb-privacy"></p>
      <div class="cb-log" role="log" aria-live="polite"></div>
      <form class="cb-form">
        <label class="sr" for="cb-input"></label>
        <textarea id="cb-input" rows="2"></textarea>
        <div class="cb-actions"><button type="button" class="cb-clear" data-cb="clear"></button><button type="submit" class="primary cb-send"></button></div>
      </form>
    </section>`;
  document.body.appendChild(root);
  const fab = root.querySelector('.cb-fab'), panel = root.querySelector('.cb-panel'), log = root.querySelector('.cb-log');
  const input = root.querySelector('#cb-input'), form = root.querySelector('.cb-form');

  function labels() {
    const s = L();
    root.querySelector('.cb-fab-txt').textContent = s.open;
    root.querySelector('#cb-title').textContent = s.title;
    root.querySelector('.cb-sub').textContent = s.sub;
    root.querySelector('.cb-privacy').textContent = s.privacy;
    root.querySelector('label[for=cb-input]').textContent = s.placeholder;
    input.placeholder = s.placeholder;
    root.querySelector('.cb-send').textContent = s.send;
    root.querySelector('.cb-clear').textContent = s.clear;
    root.querySelector('.cb-x').setAttribute('aria-label', s.close);
  }

  function bubble(html, who = 'bot') {
    const d = document.createElement('div'); d.className = 'cb-msg ' + who; d.innerHTML = html; log.appendChild(d);
    log.scrollTop = log.scrollHeight; return d;
  }
  function buttons(keys, pastedText) {
    if (!keys.length) return;
    const wrap = document.createElement('div'); wrap.className = 'cb-btns';
    for (const k of keys) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cb-go'; b.textContent = '→ ' + L().go[k];
      b.onclick = () => (k === 'check' ? window.UnmaskApp.checkText(pastedText) : navigate(k));
      wrap.appendChild(b);
    }
    log.appendChild(wrap); log.scrollTop = log.scrollHeight;
  }
  function quickReplies() {
    const wrap = document.createElement('div'); wrap.className = 'cb-quick';
    L().quick.forEach(q => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = q; b.onclick = () => handle(q); wrap.appendChild(b); });
    log.appendChild(wrap); log.scrollTop = log.scrollHeight;
  }
  function navigate(k) {
    const [tab, sel] = TARGET[k];
    window.UnmaskApp.goTo(tab, sel);
    if (window.innerWidth < 700) setOpen(false); // give small screens room to see the section
  }

  function greet() { log.innerHTML = ''; bubble(L().hello); quickReplies(); }

  function handle(text) {
    text = text.trim(); if (!text) return;
    // Reply in Hindi when the user writes in Devanagari or in Hinglish (Hindi typed in English letters)
    const hinglish = (text.match(/\b(mere|mera|meri|mujhe|maine|mujhse|kya|hai|hain|ho|nahi|nahin|kat|gaye|gaya|bata|diya|paise|kaise|karu|karun|karoon|aaya|aayi|kisi|kuch|bhai|ji|kar|raha|rahi)\b/gi) || []).length;
    if (/[\u0900-\u097F]/.test(text) || hinglish >= 3) chatLang = 'hi';
    bubble(esc(text), 'user');
    const s = L();
    const pasted = looksPasted(text);
    const intents = detectIntents(text);
    setTimeout(() => {
      if (intents[0] === 'victim') { reply('victim'); return; }
      if (pasted) {
        const lvl = E.verdictFor(pasted.risk).level;
        bubble(s.pasted.replace('{risk}', pasted.risk).replace('{label}', esc(T.t('level.' + lvl))).replace('{extra}', pasted.risk >= 40 ? s.pastedHigh : ''));
        setTimeout(() => window.UnmaskApp.checkText(text), 600);
        return;
      }
      if (intents.length) { reply(intents[0], intents[1]); return; }
      bubble(s.fallback); quickReplies();
    }, 250);
  }

  function reply(intent, second) {
    const [key, btns, auto] = ROUTES[intent];
    bubble(L()[key]);
    let keys = [...btns];
    if (second && ROUTES[second] && second !== 'greet') for (const b of ROUTES[second][1]) if (!keys.includes(b)) keys.push(b);
    if (intent === 'greet') { quickReplies(); return; }
    buttons(keys.slice(0, 3));
    if (auto) setTimeout(() => navigate(auto), 500);
  }

  function setOpen(open) {
    panel.hidden = !open; fab.setAttribute('aria-expanded', open); root.classList.toggle('open', open);
    if (open) { if (!log.children.length) greet(); setTimeout(() => input.focus(), 50); } else fab.focus();
  }
  fab.onclick = () => setOpen(panel.hidden);
  root.addEventListener('click', e => {
    const a = e.target.closest('[data-cb]'); if (!a) return;
    if (a.dataset.cb === 'close') setOpen(false);
    if (a.dataset.cb === 'clear') { chatLang = null; greet(); input.value = ''; input.focus(); }
  });
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; handle(v); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });

  // Follow the page's language switch: relabel, and restart a chat that hasn't been used yet.
  document.addEventListener('unmask:lang', () => {
    labels();
    if (!log.querySelector('.cb-msg.user')) { chatLang = null; if (log.children.length) greet(); }
  });
  labels();
  window.UnmaskChat = { handle, detectIntents, looksPasted, open: () => setOpen(true) };
})();
