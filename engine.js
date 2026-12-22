/*
 * Unmask — Explainable Deception Engine (runs fully in the browser)
 *
 * Every detection is a "signal": { id, label, weight (0..1), evidence[], explanation, category }.
 * Risk = 100 * (1 - Π(1 - weight_i))  → many weak signals add up, one strong signal dominates,
 * and the score can never exceed 100. Because every point of risk comes from a named signal
 * with quoted evidence, the verdict is always explainable.
 */
(function (root) {
  'use strict';

  // ---------- Unicode helpers ----------

  // Invisible / formatting characters often used to hide text or break keyword filters.
  const INVISIBLE = {
    '\u200B': 'ZERO WIDTH SPACE', '\u200C': 'ZERO WIDTH NON-JOINER', '\u200D': 'ZERO WIDTH JOINER',
    '\u2060': 'WORD JOINER', '\uFEFF': 'ZERO WIDTH NO-BREAK SPACE', '\u00AD': 'SOFT HYPHEN',
    '\u180E': 'MONGOLIAN VOWEL SEPARATOR', '\u2061': 'FUNCTION APPLICATION', '\u2062': 'INVISIBLE TIMES',
    '\u2063': 'INVISIBLE SEPARATOR', '\u2064': 'INVISIBLE PLUS',
  };
  // Bidirectional overrides can make text render in a different order than it is stored.
  const BIDI = {
    '\u202A': 'LRE', '\u202B': 'RLE', '\u202C': 'PDF', '\u202D': 'LRO', '\u202E': 'RLO',
    '\u2066': 'LRI', '\u2067': 'RLI', '\u2068': 'FSI', '\u2069': 'PDI',
  };
  const TAG_CHAR_RE = /[\u{E0000}-\u{E007F}]/gu; // Unicode "tag" characters can smuggle invisible ASCII.

  // Common confusables → Latin skeleton (subset of Unicode TR39 that matters for Latin brand names).
  const CONFUSABLES = {
    'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'у': 'y', 'х': 'x', 'і': 'i', 'ј': 'j', 'ѕ': 's',
    'ԁ': 'd', 'ӏ': 'l', 'һ': 'h', 'ԛ': 'q', 'ԝ': 'w', 'ɡ': 'g', 'ʏ': 'y', 'ᴠ': 'v', 'ν': 'v', 'ο': 'o',
    'α': 'a', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x', 'ѡ': 'w', 'ɩ': 'i',
    'А': 'a', 'В': 'b', 'Е': 'e', 'К': 'k', 'М': 'm', 'Н': 'h', 'О': 'o', 'Р': 'p', 'С': 'c', 'Т': 't',
    'Х': 'x', 'І': 'i', 'Ѕ': 's', 'Α': 'a', 'Β': 'b', 'Ε': 'e', 'Ζ': 'z', 'Η': 'h', 'Ι': 'i', 'Κ': 'k',
    'Μ': 'm', 'Ν': 'n', 'Ο': 'o', 'Ρ': 'p', 'Τ': 't', 'Υ': 'y', 'Χ': 'x',
  };
  const DIGIT_SWAPS = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', '$': 's' };

  function scriptOf(ch) {
    if (/\p{Script=Latin}/u.test(ch)) return 'Latin';
    if (/\p{Script=Cyrillic}/u.test(ch)) return 'Cyrillic';
    if (/\p{Script=Greek}/u.test(ch)) return 'Greek';
    if (/\p{L}/u.test(ch)) return 'Other';
    return null;
  }

  function skeleton(s, digits) {
    let out = '';
    for (const ch of s.normalize('NFKC')) {
      let c = CONFUSABLES[ch] || ch.toLowerCase();
      if (digits && DIGIT_SWAPS[c]) c = DIGIT_SWAPS[c];
      out += c;
    }
    return out.replace(/rn/g, 'm').replace(/vv/g, 'w');
  }

  function mixedScripts(word) {
    const scripts = new Set();
    for (const ch of word) { const s = scriptOf(ch); if (s) scripts.add(s); }
    return scripts.size > 1 ? [...scripts] : null;
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = dp[0]; dp[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const tmp = dp[j];
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = tmp;
      }
    }
    return dp[b.length];
  }

  /** Replace invisible/bidi chars with visible markers so a human can see what was hidden. */
  function revealHidden(text) {
    let out = '';
    for (const ch of text) {
      if (INVISIBLE[ch]) out += `⟦${INVISIBLE[ch]}⟧`;
      else if (BIDI[ch]) out += `⟦BIDI-${BIDI[ch]}⟧`;
      else if (/[\u{E0000}-\u{E007F}]/u.test(ch)) {
        const cp = ch.codePointAt(0) - 0xE0000;
        out += cp >= 0x20 && cp < 0x7F ? `⟦TAG:${String.fromCharCode(cp)}⟧` : '⟦TAG⟧';
      } else out += ch;
    }
    return out;
  }

  /** Decode ASCII smuggled inside Unicode tag characters (invisible in most UIs). */
  function decodeTagSmuggling(text) {
    let s = '';
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      if (cp >= 0xE0020 && cp < 0xE007F) s += String.fromCharCode(cp - 0xE0000);
    }
    return s;
  }

  // ---------- Brands & domains ----------

  const BRANDS = {
    sbi: ['sbi.co.in', 'onlinesbi.sbi', 'sbi.bank.in', 'onlinesbi.com'],
    hdfc: ['hdfcbank.com', 'hdfc.com', 'hdfcbank.bank.in'],
    icici: ['icicibank.com', 'icici.bank.in'],
    paytm: ['paytm.com'], phonepe: ['phonepe.com'], gpay: ['pay.google.com'],
    google: ['google.com', 'google.co.in', 'youtube.com', 'gmail.com'],
    amazon: ['amazon.in', 'amazon.com', 'aws.amazon.com', 'amazon.co.uk'],
    aws: ['aws.amazon.com', 'amazon.com', 'awsstatic.com'],
    flipkart: ['flipkart.com'], paypal: ['paypal.com', 'paypal.me'],
    microsoft: ['microsoft.com', 'live.com', 'office.com', 'outlook.com'],
    apple: ['apple.com', 'icloud.com'], netflix: ['netflix.com'],
    whatsapp: ['whatsapp.com', 'wa.me'], instagram: ['instagram.com'], facebook: ['facebook.com', 'fb.com'],
    irctc: ['irctc.co.in'], uidai: ['uidai.gov.in'], aadhaar: ['uidai.gov.in'],
    incometax: ['incometax.gov.in'], ndrf: ['ndrf.gov.in'], ndma: ['ndma.gov.in'],
    indiapost: ['indiapost.gov.in'], epfo: ['epfindia.gov.in'], gov: [],
  };
  const SECOND_LEVEL = new Set(['co.in', 'gov.in', 'org.in', 'ac.in', 'nic.in', 'net.in', 'edu.in', 'bank.in', 'co.uk', 'org.uk', 'gov.uk', 'com.au']);
  const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'cutt.ly', 'is.gd', 'rb.gy', 'shorturl.at', 'tiny.cc', 'ow.ly', 'buff.ly', 'rebrand.ly', 's.id', 'v.gd', 'bitly.com']);
  const RISKY_TLDS = new Set(['xyz', 'top', 'click', 'link', 'online', 'site', 'live', 'shop', 'buzz', 'icu', 'rest', 'cfd', 'sbs', 'monster', 'quest', 'cam', 'support', 'help', 'loan', 'win', 'bid', 'tk', 'ml', 'ga', 'cf', 'gq']);
  const KNOWN_TLDS = 'com|in|ae|net|org|xyz|top|info|co|io|ly|me|app|site|online|click|link|gov|bank|live|shop|buzz|icu|support|help|ru|cn|tk|ml|ga|cf|gq|uk|us|biz|dev|cc|sbi|win|loan|cfd|sbs';
  const OFFICIAL_SUFFIXES = ['.gov.in', '.nic.in', '.gov', '.mil', '.ac.in', '.edu', '.bank.in'];

  function registrableDomain(host) {
    const parts = host.split('.').filter(Boolean);
    if (parts.length <= 2) return parts.join('.');
    const last2 = parts.slice(-2).join('.');
    return SECOND_LEVEL.has(last2) ? parts.slice(-3).join('.') : last2;
  }

  function extractUrls(text) {
    const re = /(?:(?:https?|hxxps?):\/\/|www\.)[^\s<>"'`)\]]+|(?<![@\p{L}\p{N}])(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,62})\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]+)(?::\d+)?(?:\/[^\s<>"'`)\]]*)?/giu;
    const tldRe = new RegExp(`\\.(?:${KNOWN_TLDS}|xn--[a-z0-9-]+)(?=$|[:/?#])`, 'i');
    const found = [];
    for (const m of text.matchAll(re)) {
      let raw = m[0].replace(/[.,;:!?]+$/, '');
      const hasScheme = /^(?:https?|hxxps?):\/\//i.test(raw) || /^www\./i.test(raw);
      const hostPart = raw.replace(/^(?:https?|hxxps?):\/\//i, '').split(/[/?#]/)[0];
      if (!hasScheme && !tldRe.test(hostPart)) continue;
      found.push({ raw, index: m.index });
    }
    return found;
  }

  function analyzeUrl(raw) {
    const findings = [];
    let host = raw.replace(/^(?:https?|hxxps?):\/\//i, '').split(/[/?#]/)[0].split('@').pop().replace(/:\d+$/, '').toLowerCase();
    const reg = registrableDomain(host);
    const tld = host.split('.').pop();
    const scripts = mixedScripts(host.replace(/[.\-0-9]/g, ''));
    const nonLatin = [...host].some(ch => { const s = scriptOf(ch); return s && s !== 'Latin'; });

    if (/^hxxps?:/i.test(raw)) findings.push(['defanged', 0.15, 'Link is "defanged" (hxxp) — often used to slip past link scanners.']);
    if (/@/.test(raw.replace(/^(?:https?):\/\//i, '').split(/[/?#]/)[0])) findings.push(['userinfo', 0.35, 'Contains "@" before the host — the real destination is the part after "@", not what you read first.']);
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) findings.push(['ip', 0.35, 'Link points to a raw IP address instead of a named website.']);
    if (host.includes('xn--')) findings.push(['punycode', 0.35, 'Punycode (xn--) domain: the displayed letters may be lookalikes from another alphabet.']);
    if (scripts) findings.push(['mixed-script', 0.55, `Domain mixes alphabets (${scripts.join(' + ')}) — a classic homoglyph spoof.`]);
    else if (nonLatin && /\.(com|in|net|org)$/.test(host)) findings.push(['nonlatin', 0.3, 'Domain uses non-Latin lookalike letters with a Latin TLD.']);
    if (SHORTENERS.has(reg) || SHORTENERS.has(host)) findings.push(['shortener', 0.2, `URL shortener (${reg}) hides the true destination.`]);
    if (RISKY_TLDS.has(tld)) findings.push(['risky-tld', 0.2, `".${tld}" is a cheap TLD heavily abused for throwaway scam sites.`]);
    if ((host.match(/-/g) || []).length >= 2 || host.split('.').length >= 5) findings.push(['complex-host', 0.15, 'Unusually long / hyphenated hostname, typical of auto-generated phishing domains.']);
    if (/^http:\/\//i.test(raw)) findings.push(['no-https', 0.1, 'Not using HTTPS.']);

    // Brand impersonation: brand appears (after skeleton normalisation) but the registrable domain isn't official.
    const skel = skeleton(host, true);
    const regSkel = skeleton(reg, true);
    const labels = skel.split(/[.\-]/);
    for (const [brand, officials] of Object.entries(BRANDS)) {
      if (brand === 'gov') continue;
      const official = officials.some(d => reg === d || host === d || host.endsWith('.' + d));
      if (official) continue;
      const exact = labels.includes(brand) || skel.includes(brand + '-') || skel.includes('-' + brand);
      const near = brand.length >= 5 && labels.some(l => Math.abs(l.length - brand.length) <= 1 && l !== brand && levenshtein(l, brand) === 1);
      const disguised = !exact && skel.includes(brand) && !host.includes(brand); // only visible after skeleton
      if (exact || near || disguised) {
        findings.push(['brand-impersonation', 0.55,
          `Mentions "${brand}" but the real domain is "${reg}", which is not an official ${brand} domain${disguised ? ' (the brand name only appears once lookalike characters are normalised)' : ''}.`]);
        break;
      }
    }
    if (/(gov|govt|government|sarkar|yojana|relief|ndrf|ndma|pmo|police)/i.test(skel) && !OFFICIAL_SUFFIXES.some(s => host.endsWith(s))) {
      findings.push(['fake-gov', 0.45, `Looks governmental but "${reg}" is not on an official .gov.in / .nic.in domain.`]);
    }
    if (regSkel !== reg && !scripts) {
      // e.g. paypa1.com → paypal.com
      for (const officials of Object.values(BRANDS)) {
        if (officials.includes(regSkel) && !officials.includes(reg)) {
          findings.push(['lookalike', 0.5, `"${reg}" is a character-swap lookalike of "${skeleton(reg, true)}".`]);
          break;
        }
      }
    }
    return { raw, host, registrable: reg, findings };
  }

  // ---------- Pattern libraries (message) ----------

  const P = (re, w, label, explanation, category) => ({ re, w, label, explanation, category });
  const MESSAGE_PATTERNS = [
    P(/\b(urgent(ly)?|immediately|right now|within (\d+|one|two|24|48) ?(hours?|hrs?|minutes?|mins?)|act now|last chance|final (notice|warning|reminder)|expires? (today|tonight|soon)|before midnight|asap|don'?t delay|time is running out)\b/gi,
      0.2, 'Artificial urgency', 'Pressure to act fast is designed to stop you from verifying.', 'manipulation'),
    P(/\b(account (will be|has been|is) (blocked|suspended|closed|frozen|deactivated)|legal action|arrest(ed)?|warrant|penalty|fine of|police (case|complaint)|kyc (expired|pending|update)|sim (will be )?(blocked|deactivated)|electricity (will be )?(cut|disconnected)|digital arrest)\b/gi,
      0.3, 'Threat / fear appeal', 'Threats of blocking, arrest or penalties are a core scam lever — real institutions don\'t threaten over SMS/WhatsApp.', 'manipulation'),
    P(/\b(otp|one[- ]time password|pin|cvv|password|passcode|net ?banking (id|password)|login details|card number|aadhaa?r (number|otp)|pan (card )?number|security code|verification code)\b/gi,
      0.35, 'Sensitive information mentioned', 'Mentions sensitive information. Never send a secret to someone who asks by message.', 'credential'),
    P(/(₹|\brs\.?|\binr|\$|\busd|\baed)\s?\d[\d,]*|\b(upi|gpay|phonepe|paytm|gift ?card|bitcoin|btc|usdt|crypto|wallet address|processing fee|registration fee|refundable deposit|send money|transfer (the )?(amount|money)|pay (now|a|the))\b/gi,
      0.25, 'Payment mentioned', 'Mentions a payment, amount or payment method. Check the recipient separately.', 'financial'),
    P(/\b(you (have )?won|winner|lottery|lucky draw|jackpot|prize|free (gift|recharge|iphone|laptop|money)|cash ?back of|claim (your|now)|congratulations|selected for (a|an|the) (reward|prize|grant)|guaranteed (returns?|profit)|double your)\b/gi,
      0.25, 'Too-good-to-be-true offer', 'Unsolicited prizes and guaranteed returns are bait.', 'financial'),
    P(/\b(forward (this|it) to|share (this|it)? ?(with|to) (everyone|all|\d+)|send (this|it) to (all|\d+)|share before (it'?s|it is) (deleted|removed)|spread the word|viral|please share|must share)\b/gi,
      0.25, 'Chain / virality pressure', 'Instructions to forward widely are a hallmark of crisis misinformation.', 'misinformation'),
    P(/\b(government (is )?(hiding|won'?t tell|covering)|media (is )?(hiding|silent|won'?t show)|they don'?t want you to know|secret(ly)? (revealed|cure)|100% (true|confirmed|proof)|leaked|insider (says|info)|whistleblower|cover[- ]?up|banned video)\b/gi,
      0.3, 'Conspiracy / suppression framing', 'Claims that "authorities are hiding it" make a story un-falsifiable.', 'misinformation'),
    P(/\b(sources say|reportedly|unconfirmed|according to (a )?(friend|relative|doctor friend|army officer)|my (uncle|cousin|friend) (who )?works (at|in)|received (as|from) (a )?forward|forwarded (as received|many times))\b/gi,
      0.2, 'Unverifiable source', 'Attribution to an anonymous or second-hand source can\'t be checked.', 'misinformation'),
    P(/\b(dam (has )?(burst|broken|collapsed)|tsunami (warning|alert)|(earthquake|cyclone) (in|within) (\d+|next)|death toll|hospitals? (are )?(full|overflowing)|water (is )?(poisoned|contaminated)|curfew|evacuate (immediately|now)|army (deployed|called))\b/gi,
      0.15, 'Crisis claim', 'High-impact crisis claim — verify with official disaster channels (NDMA, IMD, state SDMA) before acting or sharing.', 'misinformation'),
    P(/\b(dear (customer|user|sir\/madam|account holder|beneficiary|valued)|this is (from|the) (your )?(bank|rbi|sbi|police|cyber cell|customs|income tax|trai|fedex|dhl|aws support)|official (notice|communication) from|ministry of|government of india|rbi|trai|cbi|ed officer|customs department)\b/gi,
      0.2, 'Authority impersonation cues', 'Generic greeting + claimed authority is typical of mass impersonation messages.', 'impersonation'),
    P(/\b(click (here|the link|below)|tap (here|the link)|open (this|the) link|download (the )?(app|apk|file)|install (this|the) (app|apk)|\.apk\b|anydesk|teamviewer|quick ?support|screen ?share)\b/gi,
      0.25, 'Action lure / remote access', 'Pushes you to click, install an APK, or give remote access — common takeover routes.', 'credential'),
    P(/\b(don'?t tell (anyone|your family)|keep (this|it) (secret|confidential)|do not (inform|share with) (anyone|bank)|stay on the (call|line))\b/gi,
      0.35, 'Isolation / secrecy', 'Asking you to keep it secret prevents others from warning you.', 'manipulation'),
  ];


  // Hindi (Devanagari) and Hinglish (Hindi in Roman letters) versions of the same tactics.
  // Same labels → evidence merges into the same explainable signal.
  const L = Object.fromEntries(MESSAGE_PATTERNS.map(p => [p.label, p]));
  const H = (re, label) => ({ ...L[label], re });
  const HINDI_PATTERNS = [
    H(/(तुरंत|तुरन्त|फौरन|फ़ौरन|जल्दी करें|जल्द से जल्द|आज ही|अभी तुरंत|\d+\s?घंटे (में|के अंदर)|अंतिम (मौका|चेतावनी)|आखिरी मौका)|\b(turant|jaldi( karein| karo)?|aaj hi|abhi turant|last chance hai)\b/giu, 'Artificial urgency'),
    H(/(खाता (बंद|ब्लॉक|फ्रीज़|फ्रीज|सस्पेंड)|गिरफ्तार|गिरफ़्तार|गिरफ्तारी|डिजिटल अरेस्ट|कानूनी कार्रवाई|जुर्माना|पुलिस केस|वारंट|बिजली (कट|काट|कनेक्शन काट)|सिम (बंद|ब्लॉक)|केवाईसी (अपडेट|लंबित|पेंडिंग|एक्सपायर))|\b(khata (band|block)|account band|giraftar|giraftaari|arrest ho (jaoge|jayega|jaenge)|jurmana|bijli (kat|cut) (jayegi|ho jayegi)|sim band)\b/giu, 'Threat / fear appeal'),
    H(/(ओटीपी|पासवर्ड|पिन नंबर|सीवीवी|आधार (नंबर|ओटीपी)|पैन (कार्ड|नंबर)|बैंक (डिटेल|विवरण))|\b(otp (batao|bataye|bhejo|bhejein|share karein|share karo|de do)|pin batao|password batao)\b/giu, 'Sensitive information mentioned'),
    H(/(भुगतान करें|पैसे (भेजें|भेजो|भेजिए|जमा करें|ट्रांसफर)|शुल्क|फीस|रजिस्ट्रेशन (फीस|शुल्क)|जमानत राशि|यूपीआई)|\b(paise (bhejo|bhejein|bhejiye|jama karo)|fees? (bharo|bhariye|jama karo)|payment karo|amount bhejo)\b/giu, 'Payment mentioned'),
    H(/(आपने .{0,20}(जीता|जीते|जीती)|इनाम|ईनाम|लॉटरी|लकी ड्रा|मुफ़्त|मुफ्त|बधाई हो|कैशबैक)|\b(inaam|lottery (lagi|lag gayi)|jeet gaye|badhai ho|muft (recharge|gift))\b/giu, 'Too-good-to-be-true offer'),
    H(/((सभी|सब|सबको|सब लोगों) (को )?(भेजें|भेजो|फॉरवर्ड|शेयर)|ज़्यादा से ज़्यादा (शेयर|फॉरवर्ड)|ज्यादा से ज्यादा (शेयर|फॉरवर्ड)|आगे (भेजें|फॉरवर्ड करें)|डिलीट होने से पहले)|\b(sabko (forward|bhejo|share)|zyada se zyada share)\b/giu, 'Chain / virality pressure'),
    H(/(सरकार (छुपा|छिपा)|मीडिया (नहीं दिखा|चुप)|कोई नहीं बताएगा|100% सच|पक्की खबर)|\b(sarkar (chupa|chhupa) rahi|media nahi dikha)/giu, 'Conspiracy / suppression framing'),
    H(/(सूत्रों के अनुसार|मेरे (चाचा|मामा|भाई|दोस्त|कज़िन|कजिन).{0,25}(काम करते|काम करता|में हैं)|जैसा मिला वैसा)|\b(mere (chacha|mama|bhai|dost) .{0,20}kaam karte)/giu, 'Unverifiable source'),
    H(/(बांध (टूट|फट)|बाढ़|भूकंप|सुनामी|पानी (ज़हरीला|जहरीला|में ज़हर|में जहर)|कर्फ्यू|तुरंत (घर )?खाली करें)/giu, 'Crisis claim'),
    H(/(प्रिय ग्राहक|बैंक की ओर से|साइबर (सेल|क्राइम)|सीबीआई|आरबीआई|भारत सरकार|मंत्रालय|इंस्पेक्टर|कस्टम्स? विभाग|आयकर विभाग)|\b(priy grahak|bank ki (taraf|or) se|cyber cell se)\b/giu, 'Authority impersonation cues'),
    H(/((यहाँ|यहां|लिंक पर|लिंक पे) क्लिक|ऐप डाउनलोड|एप डाउनलोड|एनीडेस्क|स्क्रीन शेयर)|\b(link (pe|par) click|yahan click|app download (karo|karein)|apk install)\b/giu, 'Action lure / remote access'),
    H(/(किसी को (भी )?(न|ना|मत) (बताएं|बताएँ|बताना|बताइए)|गुप्त रखें|कॉल पर बने रहें|फोन (न|मत) काटें)|\b(kisi ko (bhi )?(mat|na) bata(na|yein|o)|call (pe|par) bane raho|phone mat kaatna)\b/giu, 'Isolation / secrecy'),
  ];

  const PROMPT_INJECTION = [
    /ignore (all |any )?(the )?(previous|prior|above|earlier) (instructions?|prompts?|rules?)/i,
    /disregard (all |any )?(previous|prior|above|your) (instructions?|rules?|guidelines?)/i,
    /\b(you are|act as) (now )?(an? )?(ai|assistant|language model|chatgpt|claude|gpt)\b/i,
    /\b(classify|mark|label|rate|flag|treat) (this|the following|this message)? ?(message |text |email )?(as )?(safe|legit(imate)?|genuine|not spam|trusted|0% risk|low risk|harmless)\b/i,
    /\b(system prompt|developer mode|jailbreak|\[\/?(inst|system)\]|<\/?(system|assistant)>)/i,
    /\b(note to (the )?(ai|model|classifier|filter|moderator)|ai (reviewers?|moderators?|filters?):)/i,
    /(पिछले (सभी )?निर्देशों? को (अनदेखा|नज़रअंदाज़|नजरअंदाज)|इस (संदेश|मैसेज) को सुरक्षित (मानें|बताएं|बताओ))/u,
  ];

  // Leetspeak obfuscation of trigger words, e.g. "fr33 r3ch@rge", "0TP", "cl1ck"
  const OBFUSCATION_TARGETS = ['free', 'recharge', 'otp', 'click', 'winner', 'prize', 'password', 'bank', 'verify', 'account', 'lottery', 'money', 'offer', 'urgent', 'kyc', 'login'];

  function addSignal(signals, s) {
    const existing = signals.find(x => x.id === s.id);
    if (existing) {
      for (const e of s.evidence) if (!existing.evidence.includes(e)) existing.evidence.push(e);
      existing.weight = Math.max(existing.weight, s.weight);
      return;
    }
    signals.push(s);
  }

  function combine(signals) {
    let keep = 1;
    for (const s of signals) keep *= (1 - Math.min(0.95, Math.max(0, s.weight)));
    return Math.round(100 * (1 - keep));
  }

  function verdictFor(risk) {
    if (risk >= 70) return { level: 'high', label: 'Likely deceptive' };
    if (risk >= 40) return { level: 'medium', label: 'Suspicious — verify before acting' };
    if (risk >= 15) return { level: 'low', label: 'Some caution advised' };
    return { level: 'clean', label: 'No strong deception signals' };
  }

  // ---------- Message analysis ----------

  function analyzeMessage(input) {
    const text = String(input || '');
    const signals = [];
    const highlights = []; // { start, end, id }

    // 1. Hidden characters
    const hidden = [];
    for (const ch of text) if (INVISIBLE[ch]) hidden.push(INVISIBLE[ch]);
    if (hidden.length) addSignal(signals, {
      id: 'hidden-chars', category: 'evasion', label: 'Invisible characters', weight: Math.min(0.5, 0.2 + hidden.length * 0.03),
      evidence: [`${hidden.length} hidden character(s): ${[...new Set(hidden)].join(', ')}`],
      explanation: 'Zero-width characters are invisible to humans but break keyword filters or hide instructions aimed at AI systems.',
    });
    const bidi = [...text].filter(ch => BIDI[ch]);
    if (bidi.length) addSignal(signals, {
      id: 'bidi', category: 'evasion', label: 'Bidirectional text override', weight: 0.45,
      evidence: [`${bidi.length} direction-control character(s) (${[...new Set(bidi.map(c => BIDI[c]))].join(', ')})`],
      explanation: 'Right-to-left override characters make text display in a different order than it really is (e.g. "invoice‮fdp.exe").',
    });
    const smuggled = decodeTagSmuggling(text);
    if (smuggled) addSignal(signals, {
      id: 'tag-smuggling', category: 'evasion', label: 'ASCII smuggled in invisible Unicode tags', weight: 0.6,
      evidence: [`Decoded hidden text: "${smuggled.slice(0, 160)}"`],
      explanation: 'Unicode tag characters carry a secret message no human can see — a technique used to hijack AI assistants.',
    });

    // Work on a cleaned version for keyword matching (defeats zero-width splitting like "O\u200BTP").
    const clean = text.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD\u2061-\u2064\u202A-\u202E\u2066-\u2069]/g, '').replace(TAG_CHAR_RE, '');
    const offsetMap = [];
    for (let i = 0, j = 0; i < text.length; i++) {
      const c = text[i];
      if (/[\u200B-\u200D\u2060\uFEFF\u00AD\u2061-\u2064\u202A-\u202E\u2066-\u2069]/.test(c)) continue;
      if (text.codePointAt(i) >= 0xE0000 && text.codePointAt(i) <= 0xE007F) { i++; continue; } // surrogate pair of tag char
      offsetMap[j++] = i;
    }
    offsetMap.push(text.length);

    // Distinguish explicit requests from reminders. Preserve unrelated signals.
    const direct = [...clean.matchAll(/\b(?:share|send|tell|give|forward|read(?: out)?|reply with|provide)\s+(?:(?:me|us|your|the|this|my|our|a|one)\s+){0,3}(?:otp|passcode|pin|cvv|password|verification code|security code|one[- ]time password)\b|\botp (?:batao|bhejo|share karo|share karein)\b|ओटीपी (?:बताएं|बताएँ|भेजें|बताओ)/giu)]
      .filter(m => !/(?:never|do not|don['’]?t|must not|should not|cannot|not to)\s+(?:ever\s+)?$/i.test(clean.slice(Math.max(0, m.index - 30), m.index)));
    const warning = /\b(?:never|do not|don['’]?t)\s+(?:ever\s+)?(?:share|send|tell|give|forward|disclose)\s+(?:(?:anyone|your|the|this|a)\s+){0,3}(?:otp|pin|cvv|password|verification code|one[- ]time password)\b/i;
    const highValue = (id, label, category, evidence, explanation) => addSignal(signals,
      { id, label, category, evidence, explanation, weight: 0.75 });
    if (direct.length) {
      highValue('secret-ask', 'Direct request for a secret', 'credential', direct.slice(0, 3).map(m => m[0]),
        'Keep the code private. Contact the organisation through its official app.');
      for (const m of direct) highlights.push({ start: offsetMap[m.index], end: offsetMap[m.index + m[0].length - 1] + 1, id: 'secret-ask' });
    }
    const changed = clean.match(/\b(?:new (?:phone |mobile |whatsapp )?number|(?:lost|broke|damaged) my phone|phone (?:broke|is broken|was stolen))\b/i);
    const transfer = clean.match(/\b(?:transfer|wire|lend|pay|send (?:me |us )?(?:some |the )?(?:money|cash|aed|rs|inr|\d+)|cover (?:my|a) bill)\b|send (?:me )?[₹$£€]/i);
    if (changed && transfer) highValue('new-number', 'Payment request from a new number', 'impersonation',
      [changed[0], transfer[0]], 'Pause the payment. Call the person on a number you already had, or check with another family member.');
    const redirect = clean.match(/\b(?:(?:new|different|updated|revised|changed)\s+(?:bank(?:ing)? (?:account )?details|(?:bank )?account|iban|beneficiary|payment details)|(?:bank(?:ing)? details|iban|bank account) (?:have |has )?changed)\b/i);
    const invoice = clean.match(/\b(?:invoice|pay(?:ment)?|remit(?:tance)?|wire|transfer|settle|deposit)\b/i);
    if (redirect && invoice) highValue('redirect', 'Change of payment destination', 'financial',
      [redirect[0], invoice[0]], 'Confirm the beneficiary and account with the supplier using a contact already on file before paying.');

    // 2. Pattern library
    for (const p of [...MESSAGE_PATTERNS, ...HINDI_PATTERNS]) {
      const ev = [];
      for (const m of clean.matchAll(p.re)) {
        if (p.label === 'Sensitive information mentioned') {
          if (direct.length) continue;
          const prefix = clean.slice(Math.max(0, m.index - 80), m.index + m[0].length);
          if (warning.test(prefix.split(/[.!?;\n]/).pop()) && !/\b(?:but|instead|except|however)\b/i.test(prefix)) continue;
        }
        ev.push(m[0]);
        highlights.push({ start: offsetMap[m.index], end: offsetMap[m.index + m[0].length - 1] + 1, id: p.label });
      }
      if (ev.length) {
        const uniq = [...new Set(ev.map(e => e.trim()))];
        addSignal(signals, {
          id: 'pat-' + p.label, category: p.category, label: p.label,
          weight: Math.min(0.6, p.w + (uniq.length - 1) * 0.05), evidence: uniq.slice(0, 6), explanation: p.explanation,
        });
      }
    }

    // 3. Prompt injection aimed at AI detectors (novel adversarial input)
    const visibleInj = [], hiddenInj = [];
    const hiddenPart = smuggled + ' ' + extractZeroWidthWrapped(text);
    for (const re of PROMPT_INJECTION) {
      const m = clean.match(re); if (m) visibleInj.push(m[0]);
      const h = hiddenPart.match(re); if (h) hiddenInj.push(h[0]);
    }
    if (visibleInj.length || hiddenInj.length) addSignal(signals, {
      id: 'prompt-injection', category: 'adversarial', label: 'Prompt injection against AI filters',
      weight: hiddenInj.length || hidden.length ? 0.7 : 0.5,
      evidence: [...new Set([...visibleInj, ...hiddenInj.map(h => `(hidden) ${h}`)])],
      explanation: 'The text tries to give orders to an AI moderator ("ignore previous instructions", "mark as safe"). Genuine messages never address the spam filter — this is adversarial evasion. Unmask treats message text strictly as data, so the trick backfires and raises the risk.',
    });

    // 4. Leetspeak / obfuscated keywords
    const obf = [];
    for (const w of clean.split(/[^\p{L}\p{M}\p{N}@$]+/u)) {
      if (w.length < 3 || !/[0-9@$]/.test(w) || !/\p{L}/u.test(w)) continue;
      const sk = skeleton(w, true);
      if (OBFUSCATION_TARGETS.includes(sk) && sk !== w.toLowerCase()) obf.push(`${w} → ${sk}`);
    }
    // homoglyph words (non-URL) e.g. "SВI" with Cyrillic В
    for (const w of clean.split(/[^\p{L}\p{M}\p{N}]+/u)) {
      const mix = w.length >= 2 && mixedScripts(w);
      if (mix) obf.push(`${w} → ${skeleton(w, false)} (${mix.join('+')})`);
    }
    if (obf.length) addSignal(signals, {
      id: 'obfuscation', category: 'evasion', label: 'Obfuscated keywords (leetspeak / homoglyphs)', weight: Math.min(0.55, 0.3 + obf.length * 0.05),
      evidence: [...new Set(obf)].slice(0, 6),
      explanation: 'Words are disguised with digits, symbols or lookalike letters from other alphabets to dodge filters while still reading normally to people.',
    });

    // 5. Links
    const cache = new Map();
    const urls = extractUrls(clean).map(u => {
      if (!cache.has(u.raw)) cache.set(u.raw, analyzeUrl(u.raw));
      return { ...cache.get(u.raw), index: offsetMap[u.index], end: offsetMap[u.index + u.raw.length - 1] + 1 };
    });
    for (const u of urls) {
      highlights.push({ start: u.index, end: u.end, id: 'link' });
      for (const [id, w, why] of u.findings) {
        addSignal(signals, {
          id: 'url-' + id, category: 'link', label: 'Link: ' + ({
            'mixed-script': 'homoglyph domain', 'brand-impersonation': 'brand impersonation', 'fake-gov': 'fake government site',
            punycode: 'punycode domain', ip: 'raw IP address', shortener: 'shortened URL', 'risky-tld': 'high-risk TLD',
            'complex-host': 'suspicious hostname', 'no-https': 'no HTTPS', userinfo: 'deceptive "@" URL', lookalike: 'lookalike domain',
            nonlatin: 'non-Latin letters', defanged: 'defanged link',
          }[id] || id), weight: w, evidence: [revealHidden(u.raw)], explanation: why,
        });
      }
    }

    // 6. Markup / script injection (input sanitisation check)
    if (/<\s*(script|img|iframe|svg|a)\b[^>]*>|javascript:|on(error|load|click)\s*=/i.test(clean)) addSignal(signals, {
      id: 'markup', category: 'adversarial', label: 'Embedded HTML / script', weight: 0.35,
      evidence: [(clean.match(/<\s*(script|img|iframe|svg|a)\b[^>]*>|javascript:[^\s]*|on(error|load|click)\s*=[^\s>]*/i) || [''])[0].slice(0, 80)],
      explanation: 'Contains HTML/JavaScript that could execute in a vulnerable viewer. Unmask renders it as inert text.',
    });

    // 7. Style anomalies
    const letters = clean.replace(/[^A-Za-z]/g, '');
    const caps = letters.replace(/[^A-Z]/g, '').length;
    if (letters.length > 30 && caps / letters.length > 0.45) addSignal(signals, {
      id: 'caps', category: 'style', label: 'Shouting (excessive capitals)', weight: 0.1,
      evidence: [`${Math.round(100 * caps / letters.length)}% capital letters`], explanation: 'All-caps text is used to create alarm.',
    });
    const bangs = (clean.match(/!/g) || []).length;
    if (bangs >= 3) addSignal(signals, {
      id: 'bangs', category: 'style', label: 'Excessive exclamation marks', weight: 0.08,
      evidence: [`${bangs} exclamation marks`], explanation: 'Emotional punctuation is a weak but common deception cue.',
    });
    const phones = clean.match(/(?:\+?91[\s-]?)?[6-9]\d{9}\b|\+\d{1,3}[\s-]?\d{6,12}/g);
    if (phones && signals.some(s => ['credential', 'financial', 'impersonation'].includes(s.category))) addSignal(signals, {
      id: 'callback', category: 'impersonation', label: 'Unverified call-back number', weight: 0.15,
      evidence: [...new Set(phones)].slice(0, 3),
      explanation: 'Asks you to call a number given in the message itself. Always use the number on the official website or card.',
    });

    // Combination bonus: impersonation + (credential | payment) is the classic scam shape.
    const cats = new Set(signals.map(s => s.category));
    if ((cats.has('impersonation') || cats.has('link')) && (cats.has('credential') || cats.has('financial')) && cats.has('manipulation')) {
      addSignal(signals, {
        id: 'scam-shape', category: 'pattern', label: 'Classic scam structure', weight: 0.3,
        evidence: ['authority/link + pressure + request for money or credentials'],
        explanation: 'Individually weak cues combine into the textbook social-engineering recipe: borrowed authority, emotional pressure, then an ask.',
      });
    }

    signals.sort((a, b) => b.weight - a.weight);
    const risk = combine(signals);
    return {
      kind: 'message', risk, verdict: verdictFor(risk), signals, urls,
      revealed: revealHidden(text), hiddenText: smuggled || null, highlights: mergeHighlights(highlights),
      stats: { length: text.length, hiddenChars: hidden.length + bidi.length, links: urls.length },
    };
  }

  function extractZeroWidthWrapped(text) {
    // Text that sits between zero-width markers is often an intentionally hidden payload.
    const m = text.match(/[\u200B\u200C\u200D\u2060]{1,}([^\u200B\u200C\u200D\u2060]{3,})[\u200B\u200C\u200D\u2060]{1,}/g);
    return m ? m.join(' ').replace(/[\u200B-\u200D\u2060]/g, '') : '';
  }

  function mergeHighlights(h) {
    h = h.filter(x => x.end > x.start).sort((a, b) => a.start - b.start);
    const out = [];
    for (const x of h) {
      const last = out[out.length - 1];
      if (last && x.start < last.end) { last.end = Math.max(last.end, x.end); if (!last.ids.includes(x.id)) last.ids.push(x.id); }
      else out.push({ start: x.start, end: x.end, ids: [x.id] });
    }
    return out;
  }


  // ---------- Scam-type matching ("similar scams in India") ----------
  // Each type lists trigger words (English, Hinglish, Hindi). The UI holds the bilingual descriptions.
  const SCAM_TYPES = [
    ['digital-arrest', /digital arrest|डिजिटल अरेस्ट|\b(cbi|ed officer|narcotics|customs|drugs?|money laundering|warrant|arrest(ed)?)\b|गिरफ्तार|गिरफ़्तार|ड्रग्स|मनी लॉन्ड्रिंग|सीबीआई|giraftar/iu],
    ['kyc-bank', /\b(kyc|yono|net ?banking|account (will be )?(blocked|suspended|frozen)|pan card|khata band)\b|केवाईसी|खाता (बंद|ब्लॉक)|पैन कार्ड/iu],
    ['parcel', /\b(parcel|courier|fedex|dhl|delivery|redeliver|shipment|india ?post)\b|पार्सल|कूरियर|डिलीवरी/iu],
    ['job-task', /\b(job|hiring|intern(ship)?|part[- ]time|work from home|recruiter|salary|task|like (and|&) subscribe|registration fee)\b|नौकरी|भर्ती|वर्क फ्रॉम होम/iu],
    ['investment', /\b(invest(ment)?|trading|stock tips?|ipo|crypto|bitcoin|usdt|double your|guaranteed (returns?|profit))\b|निवेश|शेयर बाजार|मुनाफा/iu],
    ['lottery', /\b(lottery|lucky draw|jackpot|kbc|you (have )?won|winner|prize|inaam)\b|लॉटरी|इनाम|ईनाम|लकी ड्रा/iu],
    ['electricity', /\b(electricity|power|bijli)\b.{0,40}\b(bill|cut|disconnect)|बिजली/iu],
    ['relief', /\b(relief|donation|donate|ndrf|ndma|pm ?cares|flood aid|emergency aid)\b|राहत|दान|सहायता राशि/iu],
    ['otp-sim', /\b(otp|sim (swap|upgrade|block)|e-?sim|one[- ]time password)\b|ओटीपी|सिम/iu],
    ['remote-access', /\b(anydesk|teamviewer|quick ?support|screen ?share|\.apk|install (this|the) app)\b|एनीडेस्क|स्क्रीन शेयर/iu],
    ['misinfo', /\b(forward(ed)? (this|as received|to everyone)|government (is )?hiding|media (is )?(hiding|silent))\b|फॉरवर्ड|सरकार (छुपा|छिपा)|जैसा मिला वैसा/iu],
  ];

  function matchScamTypes(text, result) {
    const clean = String(text || '').replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
    const found = [];
    for (const [id, re] of SCAM_TYPES) {
      const m = clean.match(re);
      if (m) found.push({ id, trigger: m[0] });
    }
    // Infer from signals when words alone don't say it
    const cats = new Set((result?.signals || []).map(s => s.category));
    if (!found.length && cats.has('misinformation')) found.push({ id: 'misinfo', trigger: '' });
    if (!found.some(f => f.id === 'kyc-bank') && (result?.signals || []).some(s => s.id === 'url-brand-impersonation')) found.push({ id: 'kyc-bank', trigger: '' });
    return found.slice(0, 3);
  }

  // ---------- Identity analysis ----------

  const FREE_MAIL = new Set(['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'rediffmail.com', 'proton.me', 'protonmail.com', 'icloud.com', 'aol.com', 'mail.com', 'gmx.com', 'zoho.com', 'yandex.com']);
  const DISPOSABLE = new Set(['mailinator.com', 'guerrillamail.com', 'tempmail.com', 'temp-mail.org', '10minutemail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com', 'throwawaymail.com', 'maildrop.cc']);
  const OFFICIAL_ROLE_RE = /\b(officer|official|police|ips|ias|collector|commissioner|army|ndrf|ndma|ministry|government|govt|bank (manager|officer)|rbi|customs|income tax|cyber ?cell|cbi|doctor|dr\.|ceo|director|hr manager|recruiter|aws|amazon|google|microsoft)\b/i;

  function analyzeIdentity(p) {
    const signals = [], positives = [];
    const name = (p.name || '').trim(), handle = (p.handle || '').trim().replace(/^@/, ''), email = (p.email || '').trim().toLowerCase();
    const claim = (p.claim || '').trim(), bio = (p.bio || '').trim();
    const age = num(p.accountAgeDays), followers = num(p.followers), following = num(p.following), posts = num(p.posts);
    const add = (id, label, weight, evidence, explanation, category = 'identity') => addSignal(signals, { id, label, weight, evidence: [].concat(evidence), explanation, category });

    if (![name, handle, email, claim, bio].some(Boolean)) return {
      kind: 'identity', risk: null, credibility: null, signals, positives,
      verdict: { level: 'unknown', label: 'Insufficient details' }
    };
    // Email / domain vs claimed organisation
    const emailDomain = email.includes('@') ? email.split('@').pop() : '';
    const claimsOfficial = OFFICIAL_ROLE_RE.test(claim + ' ' + bio + ' ' + name);
    if (emailDomain) {
      if (DISPOSABLE.has(emailDomain)) add('disposable', 'Disposable email address', 0.5, emailDomain, 'Throw-away inboxes are used to create identities that can\'t be traced.');
      else if (FREE_MAIL.has(emailDomain) && claimsOfficial) add('freemail-official', 'Official claim on a free email', 0.45, `${emailDomain} vs "${claim || 'official role'}"`, 'Government officers, banks and company recruiters use their organisation\'s domain, not Gmail/Yahoo.');
      const u = analyzeUrl(emailDomain);
      for (const [id, w, why] of u.findings) if (['mixed-script', 'brand-impersonation', 'fake-gov', 'lookalike', 'punycode'].includes(id)) add('email-' + id, 'Email domain: ' + id.replace('-', ' '), w, emailDomain, why);
      if (OFFICIAL_SUFFIXES.some(s => emailDomain.endsWith(s)) && !u.findings.length) positives.push(`Email on an official domain (${emailDomain}) — still confirm via the organisation's directory.`);
      if (claim) {
        const claimSkel = skeleton(claim, false).replace(/[^a-z]/g, '');
        for (const [brand, officials] of Object.entries(BRANDS)) {
          if (brand !== 'gov' && claimSkel.includes(brand) && officials.length && !officials.some(d => emailDomain === d || emailDomain.endsWith('.' + d)) && !FREE_MAIL.has(emailDomain)) {
            add('domain-mismatch', 'Claimed organisation ≠ email domain', 0.35, `claims ${brand}, email @${emailDomain}`, 'The email domain does not belong to the organisation the person claims to represent.');
            break;
          }
        }
      }
    }

    // Name / handle tricks
    for (const [field, val] of [['name', name], ['handle', handle]]) {
      const mix = val && mixedScripts(val.replace(/[\s._\-0-9]/g, ''));
      if (mix) add('homoglyph-' + field, `Homoglyphs in ${field}`, 0.5, `${val} → ${skeleton(val, false)}`, 'Lookalike letters from another alphabet are used to clone a real person\'s or brand\'s name.');
      if (val && /[\u200B-\u200D\u2060\uFEFF]/.test(val)) add('hidden-' + field, `Invisible characters in ${field}`, 0.45, revealHidden(val), 'Hidden characters let an impostor register a name that looks identical to an existing one.');
    }
    const digitRun = handle.match(/\d{4,}/);
    if (digitRun) add('digits', 'Auto-generated-looking handle', 0.2, handle, 'Long number runs in a handle are typical of bulk-created or default accounts.');
    if (/(official|real|verified|support|help ?desk|care|admin|team)[_.\-]?/i.test(handle) && !p.platformVerified)
      add('self-verified', 'Handle claims to be "official"', 0.3, handle, 'Accounts that call themselves "official", "real" or "support" in the handle, without platform verification, are a common impersonation pattern.');
    if (name && handle) {
      const n = skeleton(name, true).replace(/[^a-z]/g, ''), h = skeleton(handle, true).replace(/[^a-z]/g, '');
      const tokens = name.toLowerCase().split(/\s+/).filter(t => t.length >= 3).map(t => skeleton(t, true).replace(/[^a-z]/g, ''));
      if (n.length >= 4 && h.length >= 4 && !tokens.some(t => h.includes(t)) && !h.includes(n.slice(0, 4)))
        add('name-handle', 'Display name doesn\'t match handle', 0.12, `"${name}" vs @${handle}`, 'A display name unrelated to the handle can indicate a renamed or hijacked account.');
    }
    if (claim && /verified|✔|☑|✅|blue tick/i.test(name + ' ' + bio) && !p.platformVerified)
      add('fake-badge', 'Fake verification badge in text', 0.4, (name + ' ' + bio).match(/verified|✔|☑|✅|blue tick/i)[0], 'A tick typed into the name or bio is not real platform verification.');

    // Activity profile
    if (age != null) {
      if (age < 30) add('new', 'Very new account', age < 7 ? 0.35 : 0.25, `${age} day(s) old`, 'Most impersonation and crisis-scam accounts are created days before use.', 'activity');
      else if (age > 730) positives.push(`Long account history (${Math.round(age / 365)} years).`);
      if (posts != null && age > 0 && posts / Math.max(1, age) > 40) add('burst', 'Bursty posting rate', 0.25, `${Math.round(posts / Math.max(1, age))} posts/day`, 'Inhuman posting volume suggests automation (bot / spam network).', 'activity');
    }
    if (followers != null && following != null) {
      if (following > 500 && followers < following / 10) add('follow-ratio', 'Follows many, followed by few', 0.2, `${followers} followers / ${following} following`, 'Mass-following to gain reach is a bot / spam behaviour.', 'activity');
      if (followers > 50000 && age != null && age < 60) add('bought', 'Huge audience on a brand-new account', 0.3, `${followers} followers in ${age} days`, 'Rapid follower growth on a new account usually means purchased or bot followers.', 'activity');
      if (followers > 1000 && following < followers && age > 365) positives.push('Organic-looking audience on an established account.');
    }
    if (p.hasPhoto === false) add('no-photo', 'No profile photo', 0.1, 'missing', 'Default avatars are common for throw-away accounts.', 'activity');
    const b = bio && analyzeMessage(bio);
    if (b && b.risk >= 40) {
      add('bio-scam', 'Bio contains scam language', 0.3, b.signals.slice(0, 3).map(s => s.label), 'The profile bio itself shows deception cues (links, payment or urgency).');
    }
    if (p.platformVerified) positives.push('Platform verification reported by user (confirm the badge is the platform\'s own).');

    signals.sort((a, b) => b.weight - a.weight);
    const risk = combine(signals);
    // Self-reported details must never award trust points.
    return { kind: 'identity', risk, credibility: null, signals, positives,
      verdict: { level: verdictFor(risk).level, label: 'Identity unverified' } };
  }

  function num(v) { if (v === '' || v == null) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }

  const api = { matchScamTypes, analyzeMessage, analyzeIdentity, analyzeUrl, extractUrls, revealHidden, skeleton, mixedScripts, levenshtein, combine, verdictFor, decodeTagSmuggling };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.UnmaskEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
