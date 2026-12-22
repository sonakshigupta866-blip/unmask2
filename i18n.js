/*
 * Unmask — English / हिंदी text.
 * UI strings, translations for every detection signal, scam-type descriptions,
 * and the project overview.
 */
(function (root) {
  'use strict';

  // ✏️ Builder details shown in the sidebar, footer and About section — edit here.
  const BUILDER = {
    name: 'Sonakshi Gupta', name_hi: 'सोनाक्षी गुप्ता',
    event: 'DOOMSDAY 2026 · AWS Student Builder Group', event_hi: 'DOOMSDAY 2026 · AWS स्टूडेंट बिल्डर ग्रुप',
  };

  const UI = {
    en: {
      tagline: 'Spot the scam before it spots you',
      'nav.message': 'Check a message', 'nav.identity': 'Check a profile', 'nav.image': 'Check an image', 'nav.lab': "Test the rules",
      'nav.safety': 'Stay safe · India', 'nav.law': 'Indian law', 'nav.about': 'How it works',
      'nav.tools': 'Detect', 'nav.learn': 'Learn',
      'lang.label': 'Language',
      'privacy.short': "Runs in your browser",
      'privacy.title': "Classroom demo",
      'privacy.body': "Your inputs stay on this device. Scores reflect warning signs. A low score cannot establish authenticity.",
      'privacy.wiped': "Input cleared. Results may contain the original content.",
      'privacy.delete': '🗑 Delete result now',
      'privacy.deleted': "Result cleared from this panel.",
      'msg.title': 'Is this message trying to deceive you?',
      'msg.hint': 'Paste an SMS, WhatsApp forward, email or post — in English, Hindi or Hinglish.',
      'msg.placeholder': 'e.g. URGENT: your account will be blocked…  /  आपका खाता आज बंद हो जाएगा…',
      'msg.run': 'Check message', 'msg.or': 'or try a sample:',
      'msg.empty': 'Your result appears here — every score comes with the evidence behind it.',
      'id.title': 'Is this person who they claim to be?',
      'id.hint': "Enter a name, handle, email, claim or bio. This screens supplied details only.",
      'id.name': 'Display name', 'id.handle': 'Handle / username', 'id.email': 'Email', 'id.claim': 'Claimed role / organisation',
      'id.bio': 'Bio / signature', 'id.age': 'Account age (days)', 'id.posts': 'Posts', 'id.followers': 'Followers', 'id.following': 'Following',
      'id.photo': 'Has a profile photo', 'id.verified': 'Platform-verified badge',
      'id.run': "Check for warning signs", 'id.or': 'or load:',
      'id.empty': "A profile can look ordinary and still belong to an impostor.",
      'img.title': 'Has this image been manipulated?',
      'img.hint': "JPEG, PNG or WebP up to 12 MiB. Inspect metadata and compression differences.",
      'img.drop': 'Drop an image here or choose a file', 'img.selected': 'Selected',
      'img.caption': 'How was it shared? (caption / claim — optional)',
      'img.captionPh': "e.g. 'Dam burst in Gwalior right now, evacuate!'",
      'img.run': 'Check image', 'img.or': 'or try:',
      'img.empty': "See where recompression changes the image and which metadata survived.",
      'img.loading': 'Running Error Level Analysis and metadata forensics…',
      'img.orig': 'Original', 'img.ela': 'ELA heatmap — bright = high error', 'img.box': "red box = compression difference",
      'lab.title': "How often do the rules work?",
      'lab.hint': "Try the 18 built-in examples, then challenge the same rules with 12 harder messages. A score of 40 or more raises an alert.",
      'lab.run': "Run 18 examples",
      'lab.summary': "{n} of {t} matched the expected result",
      'lab.input': 'Input', 'lab.tech': 'Evasion technique', 'lab.risk': 'Risk', 'lab.top': 'Top evidence',
      'lab.caught': '✓ caught', 'lab.notFlagged': '✓ not flagged', 'lab.control': 'control', 'lab.message': 'Message', 'lab.identity': 'Profile',
      'res.risk': "CUES", 'res.engine': 'Rule engine', 'res.forensics': 'Forensics',
      'res.signals': '{s} signal(s) · {l} link(s) · {h} hidden char(s)',
      'res.why': 'Why — the evidence', 'res.none': 'No deception signals fired.',
      'res.highlight': 'Message with evidence highlighted',
      'res.hidden': '<b>Hidden message decoded:</b> {x}<br>This text is invisible on screen but readable by AI systems.',
      'res.red': 'Red flags', 'res.green': "Other reported details", 'res.flags': "{r} warnings · {g} contextual details",
      'res.meta': 'Metadata', 'res.forensicWhy': 'Why — forensic evidence', 'res.weight': "weight",
      'res.similar': "Similar scam patterns",
      'res.similarHint': 'These examples come from a fixed list of scam patterns.',
      'res.redFlags': 'Watch for',
      'res.lowTip': 'Low risk does not mean guaranteed safe. If anyone asks for money, an OTP or a PIN, verify through an official channel first.',
      'status.local': 'Runs in your browser · private',
      'level.high': "Strong warning signs", 'level.medium': 'Suspicious — verify before acting', 'level.low': 'Some caution advised', 'level.clean': 'No strong deception signals',
      'iml.high': "Strong file clues · verify source", 'iml.medium': "File clues · verify source", 'iml.low': 'Provenance unclear', 'iml.clean': 'No manipulation signals found',
      'err.image': 'Could not read this image: {e}',
      'footer': "Educational use only. Check the original source before acting.",
      'footer.by': "Adapted from Unmask by {name} · {event}",
      'clip.nav': "Audio & video",
      'clip.hint': "Play a short clip and check the words for scam tactics. Local checks cannot identify a cloned voice or a face swap.",
      'clip.select': "Choose a recording · up to 20 MiB and 3 minutes",
      'clip.words': "What was said or shown? Paste or type it here (optional).",
      'clip.run': "Check clip",
      'clip.clear': "Clear",
      'clip.demo': "Try a voice note",
      'clip.empty': "Clip details and transcript warnings will appear separately.",
      'clip.unknown': "AI origin unknown",
      'clip.limit': "Only playback details and limited metadata were checked locally. Confirm unexpected requests using a number you already know.",
      'clip.error': "Choose a playable audio or video file under the limits. Try MP3, WAV, WebM or MP4.",
      'clip.transcript': "Scam cues in supplied text",
      'clip.noText': "No transcript supplied. Speech was not analysed.",
      'clip.known': "We created this recording with Flite and supplied the transcript. The checker scores the words. It cannot identify the speaker or detect a cloned voice.",
      'clip.marker': "Unverified file marker",
      'id.none': "Insufficient details. Enter a name, handle, email, claim or bio.",
      'id.unknown': "Sender unverified. Confirm using an independently obtained contact.",
      'msg.scope': "AI authorship unknown · Sender unverified",
      'img.scope': "AI origin unknown. Editing and compression clues alone cannot establish synthetic origin.",
      'img.signal': "Possible AI metadata. These tags can be added or removed. No signature was verified.",
      'challenge.run': "Try 12 harder cases",
      'challenge.words': "Message",
      'lab.metrics': "Missed scams · {m}   /   False alarms · {a}. These fictional examples illustrate the limits of the rules.",
      'lab.alarm': "False alarm",
      'lab.missed': "Missed",
      'video.demo': "Try a video",
      'clip.fixture': "Demo · Synthetic speech",
      'pause': "Pause before sharing a code or paying. Call a number you already trust to check the request.",
      'sample.error': "Sample unavailable. Use the published site or the standalone HTML file.",
    },
    hi: {
      tagline: 'धोखे को पहचानें, इससे पहले कि वह आपको पहचान ले',
      'nav.message': 'संदेश जाँचें', 'nav.identity': 'प्रोफ़ाइल जाँचें', 'nav.image': 'फ़ोटो जाँचें', 'nav.lab': "नियम परखें",
      'nav.safety': 'सुरक्षित रहें', 'nav.law': 'कानून और सज़ा', 'nav.about': 'यह कैसे काम करता है',
      'nav.tools': 'जाँच', 'nav.learn': 'जानकारी',
      'lang.label': 'भाषा',
      'privacy.short': "आपके ब्राउज़र में जाँच",
      'privacy.title': "कक्षा का डेमो",
      'privacy.body': "जानकारी आपके डिवाइस पर रहती है। स्कोर खतरे के संकेत दिखाता है। कम स्कोर असली होने का प्रमाण नहीं है।",
      'privacy.wiped': "इनपुट हटाया। मूल जानकारी नतीजे में हो सकती है।",
      'privacy.delete': '🗑 नतीजा अभी मिटाएँ',
      'privacy.deleted': "यह नतीजा हटा दिया गया।",
      'msg.title': 'क्या यह संदेश आपको धोखा देने की कोशिश कर रहा है?',
      'msg.hint': 'कोई SMS, WhatsApp फॉरवर्ड, ईमेल या पोस्ट यहाँ चिपकाएँ — हिंदी, अंग्रेज़ी या हिंग्लिश में।',
      'msg.placeholder': 'जैसे: आपका खाता आज बंद हो जाएगा, तुरंत OTP बताएँ…',
      'msg.run': 'संदेश जाँचें', 'msg.or': 'या कोई उदाहरण आज़माएँ:',
      'msg.empty': 'नतीजा यहाँ दिखेगा — हर स्कोर के साथ उसका कारण और सबूत भी।',
      'id.title': 'क्या यह व्यक्ति सच में वही है जो होने का दावा करता है?',
      'id.hint': "नाम, हैंडल, ईमेल, दावा या परिचय दें। केवल दी गई जानकारी जाँची जाएगी।",
      'id.name': 'दिखने वाला नाम', 'id.handle': 'यूज़रनेम / हैंडल', 'id.email': 'ईमेल', 'id.claim': 'बताया गया पद / संस्था',
      'id.bio': 'बायो / परिचय', 'id.age': 'अकाउंट कितने दिन पुराना है', 'id.posts': 'पोस्ट', 'id.followers': 'फ़ॉलोअर्स', 'id.following': 'फ़ॉलोइंग',
      'id.photo': 'प्रोफ़ाइल फ़ोटो लगी है', 'id.verified': 'प्लेटफ़ॉर्म का वेरिफ़ाइड बैज है',
      'id.run': "खतरे के संकेत जाँचें", 'id.or': 'या उदाहरण चुनें:',
      'id.empty': "सामान्य दिखने वाली प्रोफ़ाइल भी नकली हो सकती है।",
      'img.title': 'क्या इस फ़ोटो से छेड़छाड़ हुई है?',
      'img.hint': "12 MiB तक JPEG, PNG या WebP। मेटाडेटा और कंप्रेशन की जाँच करें।",
      'img.drop': 'फ़ोटो यहाँ छोड़ें या फ़ाइल चुनें', 'img.selected': 'चुनी गई फ़ाइल',
      'img.caption': 'यह फ़ोटो किस दावे के साथ भेजी गई? (वैकल्पिक)',
      'img.captionPh': "जैसे: 'ग्वालियर में अभी बांध टूटा, घर खाली करो!'",
      'img.run': 'फ़ोटो जाँचें', 'img.or': 'या आज़माएँ:',
      'img.empty': "देखें कंप्रेशन से फ़ोटो कहाँ बदलती है और कौन सा मेटाडेटा बचा है।",
      'img.loading': 'एरर लेवल एनालिसिस और मेटाडेटा जाँच चल रही है…',
      'img.orig': 'असली फ़ोटो', 'img.ela': 'ELA हीटमैप — जितना चमकीला, उतना ज़्यादा फ़र्क', 'img.box': "लाल घेरा = कंप्रेशन में अंतर",
      'lab.title': "नियम कितने कारगर हैं?",
      'lab.hint': "पहले 18 उदाहरण चलाएँ। फिर 12 कठिन संदेशों पर वही नियम परखें। 40 या अधिक पर चेतावनी मिलती है।",
      'lab.run': "18 उदाहरण चलाएँ",
      'lab.summary': "{t} में से {n} नतीजे अपेक्षा के अनुसार",
      'lab.input': 'इनपुट', 'lab.tech': 'धोखे का तरीका', 'lab.risk': 'जोखिम', 'lab.top': 'मुख्य सबूत',
      'lab.caught': '✓ पकड़ा गया', 'lab.notFlagged': '✓ सुरक्षित माना', 'lab.control': 'तुलना', 'lab.message': 'संदेश', 'lab.identity': 'प्रोफ़ाइल',
      'res.risk': "संकेत", 'res.engine': 'नियम इंजन', 'res.forensics': 'फ़ोरेंसिक',
      'res.signals': '{s} संकेत · {l} लिंक · {h} छिपे अक्षर',
      'res.why': 'क्यों — सबूत', 'res.none': 'धोखे का कोई संकेत नहीं मिला।',
      'res.highlight': 'संदेश — संदिग्ध हिस्से रंग से चिह्नित',
      'res.hidden': '<b>छिपा हुआ संदेश पढ़ा गया:</b> {x}<br>यह टेक्स्ट स्क्रीन पर नहीं दिखता, लेकिन AI सिस्टम इसे पढ़ लेते हैं।',
      'res.red': 'ख़तरे के संकेत', 'res.green': "अन्य जानकारी", 'res.flags': "{r} चेतावनियाँ · {g} अन्य जानकारी",
      'res.meta': 'मेटाडेटा', 'res.forensicWhy': 'क्यों — फ़ोरेंसिक सबूत', 'res.weight': "वज़न",
      'res.similar': "मिलते-जुलते घोटाले",
      'res.similarHint': 'यह संदेश उन घोटालों से मेल खाता है जिनकी शिकायतें पूरे देश में आ रही हैं:',
      'res.redFlags': 'पहचान',
      'res.lowTip': 'कम जोखिम का मतलब पक्का सुरक्षित नहीं है। अगर कोई पैसे, OTP या PIN माँगे, तो पहले आधिकारिक माध्यम से पुष्टि करें।',
      'status.local': 'आपके ब्राउज़र में चलता है · निजी',
      'level.high': "खतरे के प्रबल संकेत", 'level.medium': 'संदिग्ध — कुछ करने से पहले पुष्टि करें', 'level.low': 'थोड़ी सावधानी रखें', 'level.clean': 'धोखे के कोई ठोस संकेत नहीं',
      'iml.high': "फ़ाइल में कई संकेत · स्रोत जाँचें", 'iml.medium': "फ़ाइल के संकेत · स्रोत जाँचें", 'iml.low': 'फ़ोटो का स्रोत साफ़ नहीं', 'iml.clean': 'छेड़छाड़ के कोई संकेत नहीं',
      'err.image': 'यह फ़ोटो पढ़ी नहीं जा सकी: {e}',
      'footer': "केवल सीखने के लिए। कार्रवाई से पहले स्रोत जाँचें।",
      'footer.by': "{name} के Unmask पर आधारित · {event}",
      'clip.nav': "ऑडियो और वीडियो",
      'clip.hint': "क्लिप सुनें और शब्दों में धोखे के संकेत जाँचें। स्थानीय जाँच आवाज़ की नकल या बदला चेहरा नहीं पहचानती।",
      'clip.select': "रिकॉर्डिंग चुनें · अधिकतम 20 MiB और 3 मिनट",
      'clip.words': "क्या कहा या दिखाया गया? यहाँ लिखें या पेस्ट करें (वैकल्पिक)।",
      'clip.run': "क्लिप जाँचें",
      'clip.clear': "हटाएँ",
      'clip.demo': "वॉइस नोट सुनें",
      'clip.empty': "क्लिप का विवरण और टेक्स्ट की चेतावनियाँ अलग दिखाई देंगी।",
      'clip.unknown': "AI से बना या नहीं, अज्ञात",
      'clip.limit': "केवल प्लेबैक और सीमित मेटाडेटा जाँचे गए। पहले से परिचित नंबर पर पुष्टि करें।",
      'clip.error': "सीमा के अंदर चलने वाली MP3, WAV, WebM या MP4 फ़ाइल चुनें।",
      'clip.transcript': "दिए गए टेक्स्ट में धोखे के संकेत",
      'clip.noText': "टेक्स्ट नहीं दिया गया। आवाज़ की जाँच नहीं हुई।",
      'clip.known': "यह आवाज़ Flite से बनाई गई और टेक्स्ट पहले से दिया गया है। स्कोर शब्दों का है। बोलने वाले या आवाज़ की नकल की पहचान नहीं होती।",
      'clip.marker': "फ़ाइल में अपुष्ट संकेत",
      'id.none': "जानकारी अधूरी है। नाम, हैंडल, ईमेल, दावा या परिचय दें।",
      'id.unknown': "भेजने वाले की पुष्टि नहीं हुई। दूसरे भरोसेमंद माध्यम से संपर्क करें।",
      'msg.scope': "AI लेखन अज्ञात · भेजने वाला अपुष्ट",
      'img.scope': "AI से बनने की पुष्टि नहीं। एडिटिंग और कंप्रेशन के संकेत पर्याप्त नहीं हैं।",
      'img.signal': "AI का संभावित टैग मिला। इसे बदला या हटाया जा सकता है। हस्ताक्षर की जाँच नहीं हुई।",
      'challenge.run': "12 कठिन उदाहरण",
      'challenge.words': "संदेश",
      'lab.metrics': "छूटे घोटाले · {m}   /   गलत चेतावनियाँ · {a}। काल्पनिक उदाहरण नियमों की सीमा दिखाते हैं।",
      'lab.alarm': "गलत चेतावनी",
      'lab.missed': "चूके",
      'video.demo': "वीडियो देखें",
      'clip.fixture': "डेमो · कृत्रिम आवाज़",
      'pause': "कोड या पैसे भेजने से पहले रुकें। पहले से परिचित नंबर पर बात करके पुष्टि करें।",
      'sample.error': "उदाहरण उपलब्ध नहीं है। प्रकाशित साइट या एकल HTML फ़ाइल खोलें।",
    },
  };

  const CATEGORY_HI = {
    manipulation: 'मानसिक दबाव', credential: 'गोपनीय जानकारी', financial: 'पैसा', misinformation: 'झूठी ख़बर', impersonation: 'नकली पहचान',
    evasion: 'छिपाने की चाल', adversarial: 'AI पर हमला', link: 'लिंक', style: 'लिखने का ढंग', pattern: 'पैटर्न', identity: 'पहचान',
    activity: 'गतिविधि', metadata: 'मेटाडेटा', pixels: 'पिक्सेल', photo: 'फ़ोटो', 'text-in-image': 'फ़ोटो में लिखा टेक्स्ट',
  };

  // Hindi label + explanation for every signal the engines can produce (keyed by signal id).
  const SIG_HI = {
    'new-number': ['नए नंबर से पैसों की माँग', 'भुगतान रोकें। पहले से सहेजे गए नंबर पर फ़ोन करके पुष्टि करें।'],
    'redirect': ['बैंक विवरण में बदलाव', 'भुगतान से पहले पुराने संपर्क से खाता जाँचें।'],
    'secret-ask': ['गोपनीय कोड की माँग', 'कोड किसी को न दें। आधिकारिक ऐप से पुष्टि करें।'],
    'hidden-chars': ['अदृश्य अक्षर', 'ये अक्षर इंसानों को नहीं दिखते, लेकिन कीवर्ड फ़िल्टर को तोड़ देते हैं या AI के लिए छिपे निर्देश रखते हैं।'],
    'bidi': ['उल्टी दिशा वाला टेक्स्ट', 'दाएँ-से-बाएँ चिह्न टेक्स्ट को असल से अलग क्रम में दिखाते हैं (जैसे वायरस वाली .exe फ़ाइल .pdf जैसी दिखती है)।'],
    'tag-smuggling': ['अदृश्य यूनिकोड में छिपा संदेश', 'यूनिकोड "टैग" अक्षरों में ऐसा गुप्त संदेश छिपा है जिसे कोई इंसान नहीं देख सकता — इसका इस्तेमाल AI सहायकों को भटकाने के लिए होता है।'],
    'pat-Artificial urgency': ['बनावटी जल्दबाज़ी', 'जल्दी करने का दबाव इसलिए डाला जाता है ताकि आप पुष्टि न कर सकें।'],
    'pat-Threat / fear appeal': ['धमकी / डर दिखाना', 'खाता बंद करने, गिरफ्तारी या जुर्माने की धमकी घोटाले का मुख्य हथियार है — असली संस्थाएँ SMS/WhatsApp पर ऐसी धमकी नहीं देतीं।'],
    'pat-Sensitive information mentioned': ['गोपनीय जानकारी का ज़िक्र', 'OTP, PIN, पासवर्ड जैसी जानकारी कोई भी असली बैंक या संस्था संदेश पर कभी नहीं माँगती।'],
    'pat-Payment mentioned': ['भुगतान का ज़िक्र', 'राशि या भुगतान के तरीके का ज़िक्र है। प्राप्तकर्ता की पुष्टि करें।'],
    'pat-Too-good-to-be-true offer': ['ज़रूरत से ज़्यादा अच्छा ऑफ़र', 'बिना माँगे इनाम, लॉटरी या पक्के मुनाफ़े का वादा जाल होता है।'],
    'pat-Chain / virality pressure': ['सबको फॉरवर्ड करने का दबाव', '"सबको भेजो" जैसे निर्देश आपदा के समय फैलने वाली झूठी ख़बरों की पहचान हैं।'],
    'pat-Conspiracy / suppression framing': ['"सरकार छुपा रही है" वाली बात', 'यह दावा कि अधिकारी सच छुपा रहे हैं, ख़बर को जाँचने लायक ही नहीं छोड़ता।'],
    'pat-Unverifiable source': ['अपुष्ट स्रोत', '"मेरे चाचा बताते हैं" या "जैसा मिला वैसा" — ऐसे स्रोत की पुष्टि नहीं हो सकती।'],
    'pat-Crisis claim': ['आपदा से जुड़ा दावा', 'बड़े आपदा-दावे पर भरोसा या शेयर करने से पहले NDMA, IMD या राज्य आपदा प्राधिकरण जैसे आधिकारिक स्रोत से जाँच करें।'],
    'pat-Authority impersonation cues': ['किसी अधिकारी/संस्था का रूप धरना', '"प्रिय ग्राहक" जैसा आम संबोधन और किसी अधिकारी/संस्था का दावा — यह बड़े पैमाने पर भेजे गए नकली संदेशों का पैटर्न है।'],
    'pat-Action lure / remote access': ['क्लिक / ऐप इंस्टॉल का लालच', 'लिंक पर क्लिक करने, APK इंस्टॉल करने या स्क्रीन-शेयर ऐप देने को कहा जा रहा है — फ़ोन पर क़ब्ज़ा करने का आम तरीका।'],
    'pat-Isolation / secrecy': ['गुप्त रखने को कहना', '"किसी को मत बताना" इसलिए कहा जाता है ताकि कोई आपको सावधान न कर सके।'],
    'prompt-injection': ['AI फ़िल्टर पर प्रॉम्प्ट-इंजेक्शन हमला', 'यह टेक्स्ट AI मॉडरेटर को आदेश देने की कोशिश करता है ("पिछले निर्देश अनदेखा करो", "इसे सुरक्षित बताओ")। असली संदेश कभी स्पैम फ़िल्टर से बात नहीं करते। Unmask संदेश को सिर्फ़ डेटा मानता है, इसलिए यह चाल उल्टी पड़ती है और जोखिम बढ़ जाता है।'],
    'obfuscation': ['छिपाए गए शब्द (अंक / नकली अक्षर)', 'शब्दों में अंक, चिह्न या दूसरी लिपि के मिलते-जुलते अक्षर डाले गए हैं ताकि फ़िल्टर न पकड़ें पर इंसान आराम से पढ़ ले।'],
    'url-defanged': ['लिंक: बदला हुआ "hxxp"', 'लिंक स्कैनर से बचने के लिए http को hxxp लिखा गया है।'],
    'url-userinfo': ['लिंक: धोखे वाला "@"', 'लिंक में "@" है — असली वेबसाइट "@" के बाद वाला हिस्सा है, जो पहले पढ़ा वह नहीं।'],
    'url-ip': ['लिंक: सिर्फ़ IP पता', 'लिंक किसी नाम वाली वेबसाइट की बजाय सीधे IP पते पर जाता है।'],
    'url-punycode': ['लिंक: पुनीकोड डोमेन', 'xn-- वाला डोमेन — दिखने वाले अक्षर किसी दूसरी लिपि के नकली अक्षर हो सकते हैं।'],
    'url-mixed-script': ['लिंक: नकली अक्षरों वाला डोमेन', 'डोमेन में अलग-अलग लिपियों के अक्षर मिले हैं (जैसे रूसी "і" अंग्रेज़ी "i" की जगह) — यह क्लासिक नकली-वेबसाइट चाल है।'],
    'url-nonlatin': ['लिंक: गैर-अंग्रेज़ी अक्षर', 'अंग्रेज़ी डोमेन में दूसरी लिपि के मिलते-जुलते अक्षर हैं।'],
    'url-shortener': ['लिंक: छोटा किया गया URL', 'छोटा लिंक असली वेबसाइट को छुपा देता है।'],
    'url-risky-tld': ['लिंक: जोखिम वाला डोमेन', 'यह सस्ता डोमेन-एक्सटेंशन (.xyz, .online आदि) घोटाले वाली वेबसाइटों में बहुत इस्तेमाल होता है।'],
    'url-complex-host': ['लिंक: संदिग्ध वेबसाइट नाम', 'असामान्य रूप से लंबा या कई हाइफ़न वाला नाम — अपने-आप बने फ़िशिंग डोमेन का पैटर्न।'],
    'url-no-https': ['लिंक: HTTPS नहीं', 'वेबसाइट सुरक्षित (HTTPS) कनेक्शन इस्तेमाल नहीं करती।'],
    'url-brand-impersonation': ['लिंक: किसी ब्रांड की नकल', 'लिंक में किसी बैंक/कंपनी/सरकारी संस्था का नाम है, लेकिन असली डोमेन उसका आधिकारिक डोमेन नहीं है।'],
    'url-fake-gov': ['लिंक: नकली सरकारी वेबसाइट', 'सरकारी दिखती है, लेकिन आधिकारिक .gov.in / .nic.in डोमेन पर नहीं है।'],
    'url-lookalike': ['लिंक: मिलता-जुलता नकली डोमेन', 'असली डोमेन से एक-दो अक्षर बदलकर बनाया गया नकली डोमेन (जैसे paypa1)।'],
    'markup': ['छिपा HTML / स्क्रिप्ट कोड', 'इसमें ऐसा कोड है जो कमज़ोर ऐप में चल सकता है। Unmask इसे सिर्फ़ टेक्स्ट की तरह दिखाता है।'],
    'caps': ['बहुत ज़्यादा बड़े अक्षर', 'सब कुछ बड़े अक्षरों में लिखना घबराहट पैदा करने का तरीका है।'],
    'bangs': ['बहुत सारे विस्मयादिबोधक चिह्न (!!!)', 'भावनात्मक विराम-चिह्न धोखे का कमज़ोर पर आम संकेत है।'],
    'callback': ['संदेश में दिया गया फ़ोन नंबर', 'संदेश के अंदर दिए नंबर पर कॉल करने को कहा गया है। हमेशा आधिकारिक वेबसाइट या कार्ड पर छपा नंबर ही इस्तेमाल करें।'],
    'scam-shape': ['घोटाले का क्लासिक ढाँचा', 'अलग-अलग कमज़ोर संकेत मिलकर सोशल-इंजीनियरिंग का पूरा नुस्ख़ा बनाते हैं: अधिकारी का नाम, दबाव, फिर पैसे या जानकारी की माँग।'],
    // identity
    'disposable': ['एक बार इस्तेमाल वाला ईमेल', 'ऐसे अस्थायी ईमेल से बनी पहचान का पता नहीं लगाया जा सकता।'],
    'freemail-official': ['सरकारी/आधिकारिक दावा, पर Gmail जैसा ईमेल', 'पुलिस अफ़सर, बैंक और कंपनी के HR अपनी संस्था के ईमेल का इस्तेमाल करते हैं, Gmail/Yahoo का नहीं।'],
    'domain-mismatch': ['संस्था का दावा ≠ ईमेल डोमेन', 'ईमेल का डोमेन उस संस्था का नहीं है जिसका व्यक्ति दावा कर रहा है।'],
    'homoglyph-name': ['नाम में नकली अक्षर', 'दूसरी लिपि के मिलते-जुलते अक्षरों से किसी असली व्यक्ति या ब्रांड का नाम कॉपी किया गया है।'],
    'homoglyph-handle': ['यूज़रनेम में नकली अक्षर', 'दूसरी लिपि के मिलते-जुलते अक्षरों से किसी असली व्यक्ति या ब्रांड का नाम कॉपी किया गया है।'],
    'hidden-name': ['नाम में अदृश्य अक्षर', 'छिपे अक्षरों से धोखेबाज़ ऐसा नाम बना लेता है जो असली नाम जैसा ही दिखता है।'],
    'hidden-handle': ['यूज़रनेम में अदृश्य अक्षर', 'छिपे अक्षरों से धोखेबाज़ ऐसा नाम बना लेता है जो असली नाम जैसा ही दिखता है।'],
    'digits': ['अपने-आप बना हुआ यूज़रनेम', 'यूज़रनेम में लंबी संख्या थोक में बनाए गए अकाउंट की निशानी है।'],
    'self-verified': ['यूज़रनेम में "official" का दावा', 'बिना असली वेरिफ़िकेशन के खुद को "official", "real" या "support" कहने वाले अकाउंट अक्सर नकली होते हैं।'],
    'name-handle': ['नाम और यूज़रनेम मेल नहीं खाते', 'नाम और यूज़रनेम का कोई संबंध नहीं — अकाउंट बदला या हैक किया गया हो सकता है।'],
    'fake-badge': ['टेक्स्ट में लिखा नकली टिक ✔', 'नाम या बायो में टाइप किया गया टिक असली प्लेटफ़ॉर्म वेरिफ़िकेशन नहीं है।'],
    'new': ['बिल्कुल नया अकाउंट', 'ज़्यादातर नकली और आपदा-घोटाले वाले अकाउंट इस्तेमाल से कुछ ही दिन पहले बनाए जाते हैं।'],
    'burst': ['असामान्य रूप से ज़्यादा पोस्ट', 'इतनी ज़्यादा पोस्ट किसी इंसान की नहीं — यह बॉट/स्पैम नेटवर्क का संकेत है।'],
    'follow-ratio': ['बहुतों को फ़ॉलो, पर फ़ॉलोअर्स कम', 'पहुँच बढ़ाने के लिए अंधाधुंध फ़ॉलो करना बॉट/स्पैम का व्यवहार है।'],
    'bought': ['नए अकाउंट पर बहुत ज़्यादा फ़ॉलोअर्स', 'नए अकाउंट पर अचानक इतने फ़ॉलोअर्स आमतौर पर ख़रीदे हुए या बॉट होते हैं।'],
    'no-photo': ['प्रोफ़ाइल फ़ोटो नहीं', 'बिना फ़ोटो वाले अकाउंट अक्सर अस्थायी/नकली होते हैं।'],
    'bio-scam': ['बायो में घोटाले वाली भाषा', 'प्रोफ़ाइल के बायो में ही धोखे के संकेत हैं (लिंक, पैसे की माँग या जल्दबाज़ी)।'],
    'celeb': ['प्रोफ़ाइल फ़ोटो किसी मशहूर व्यक्ति की है', 'फ़ोटो किसी जाने-माने व्यक्ति से मेल खाती है जिसका नाम अकाउंट के नाम से अलग है — चोरी की फ़ोटो का पक्का संकेत।'],
    'noface': ['प्रोफ़ाइल फ़ोटो में कोई चेहरा नहीं', 'नकली "आधिकारिक" अकाउंट अक्सर चेहरे की जगह लोगो या स्टॉक फ़ोटो लगाते हैं।'],
    // image
    'ai-generator': ['मेटाडेटा में AI से बनने का निशान', 'टैग बदला जा सकता है। इससे अकेले AI की पुष्टि नहीं होती।'],
    'sd-params': ['AI मॉडल की सेटिंग फ़ाइल में मौजूद', 'PNG फ़ाइल में वह प्रॉम्प्ट/सेटिंग है जो Stable Diffusion जैसे टूल बनाई गई तस्वीर में जोड़ते हैं।'],
    'editor': ['फ़ोटो एडिटिंग सॉफ़्टवेयर से बदली गई', 'एडिटिंग सॉफ़्टवेयर का निशान मिला है। एडिट करना हमेशा धोखा नहीं, लेकिन तस्वीर कैमरे से ली गई असली तस्वीर से अलग हो सकती है।'],
    'time-mismatch': ['खींचने के बाद बदली गई', 'फ़ोटो लेने के बाद फ़ाइल दोबारा सेव की गई है।'],
    'no-camera': ['कैमरे की जानकारी नहीं', 'असली कैमरा फ़ोटो में कैमरे का नाम और समय होता है। जानकारी न होने का मतलब है फ़ोटो स्क्रीनशॉट, डाउनलोड या AI से बनी हो सकती है — स्रोत पता नहीं।'],
    'low-quality': ['बार-बार कंप्रेस हुई फ़ोटो', 'बार-बार फॉरवर्ड होने से फ़ोटो की गुणवत्ता गिरती है — वायरल तस्वीरों में आम।'],
    'ela-local': ['एक हिस्से में अलग तरह का कंप्रेशन', 'एरर लेवल एनालिसिस में एक हिस्सा बाकी फ़ोटो से बिल्कुल अलग दिखता है। इसका कारण बनावट या एडिटिंग हो सकता है। हीटमैप पर लाल घेरा देखें।'],
    'ela-uniform': ['पूरी फ़ोटो में ज़्यादा एरर', 'पूरी फ़ोटो में फैला एरर आमतौर पर बनावट या बिना कंप्रेशन वाली फ़ाइल से आता है — अकेले यह कमज़ोर सबूत है।'],
    'ela-png': ['बिना कंप्रेशन इतिहास वाली फ़ाइल', 'PNG फ़ाइल में JPEG इतिहास नहीं होता, इसलिए ELA कम जानकारी देता है; AI और स्क्रीनशॉट अक्सर PNG होते हैं।'],
    'ocr': ['फ़ोटो में लिखे टेक्स्ट में धोखा', 'फ़ोटो में लिखा टेक्स्ट पढ़ा गया और उसमें धोखे के संकेत मिले (जैसे घोटाले का स्क्रीनशॉट या नकली अलर्ट)।'],
  };
  const SIG_HI_PREFIX = { 'email-': ['ईमेल डोमेन संदिग्ध', 'ईमेल का डोमेन नकली अक्षरों, किसी ब्रांड की नकल या नकली सरकारी नाम का इस्तेमाल करता है।'] };

  // Dynamic sentences produced by the engines → Hindi.
  const LINE_HI = [
    [/^Email on an official domain \((.+)\) — still confirm via the organisation's directory\.$/, 'ईमेल आधिकारिक डोमेन ($1) पर है — फिर भी संस्था की वेबसाइट/डायरेक्टरी से पुष्टि करें।'],
    [/^Long account history \((\d+) years\)\.$/, 'पुराना अकाउंट ($1 साल)।'],
    [/^Organic-looking audience on an established account\.$/, 'पुराने अकाउंट पर स्वाभाविक फ़ॉलोअर्स।'],
    [/^Platform verification reported by user.*$/, 'उपयोगकर्ता के अनुसार प्लेटफ़ॉर्म वेरिफ़ाइड है (पक्का करें कि बैज असली है)।'],
    [/^C2PA Content Credentials.*$/, 'C2PA का संभावित संकेत मिला। हस्ताक्षर नहीं जाँचे गए।'],
    [/^Camera: (.+)$/, 'कैमरा: $1'], [/^Captured: (.+)$/, 'फ़ोटो लेने का समय: $1'],
    [/^Contains GPS location.*$/, 'फ़ोटो में GPS लोकेशन है (शेयर करने से पहले हटा दें)।'],
    [/^Estimated JPEG quality: (\d+)$/, 'अनुमानित JPEG गुणवत्ता: $1'],
    [/^PNG screenshot.*$/, 'PNG स्क्रीनशॉट — स्क्रीनशॉट में नकली चैट/पोस्ट हो सकती है; असली स्रोत जाँचें।'],
  ];

  // ---------- Scam types for "similar scams happening in India" ----------
  const SCAMS = {
    'digital-arrest': {
      en: ['"Digital arrest" scam', 'Callers pose as police, CBI, customs or narcotics officers on a video call, claim your Aadhaar or a parcel is linked to a crime, and keep you "under arrest" on camera until you transfer money.', 'Uniforms and fake ID cards on video, "stay on the call", demands for a "security deposit". There is no such thing as a digital arrest in Indian law.'],
      hi: ['"डिजिटल अरेस्ट" घोटाला', 'ठग वीडियो कॉल पर पुलिस, CBI, कस्टम या नारकोटिक्स अफ़सर बनकर कहते हैं कि आपका आधार या कोई पार्सल अपराध से जुड़ा है, और पैसे भेजने तक आपको कैमरे पर "गिरफ़्तार" रखते हैं।', 'वीडियो पर वर्दी और नकली ID कार्ड, "कॉल पर बने रहो", "जमानत राशि" की माँग। भारतीय कानून में "डिजिटल अरेस्ट" जैसा कुछ नहीं होता।'],
    },
    'kyc-bank': {
      en: ['Fake KYC / bank account block', 'An SMS or call says your bank account, YONO, PAN or KYC will be blocked today, with a link to "update" that steals your login and OTP.', 'Links not on your bank\'s official domain, requests for OTP/PIN, deadlines like "today".'],
      hi: ['नकली KYC / खाता बंद होने का संदेश', 'SMS या कॉल में कहा जाता है कि आपका बैंक खाता, YONO, PAN या KYC आज बंद हो जाएगा, और "अपडेट" के लिए दिया गया लिंक आपका लॉगिन और OTP चुरा लेता है।', 'बैंक के आधिकारिक डोमेन से अलग लिंक, OTP/PIN की माँग, "आज ही" जैसी समय-सीमा।'],
    },
    'parcel': {
      en: ['Courier / parcel scam', 'A message about a failed delivery or a "parcel with illegal items" asks for a small redelivery fee or your details — often the first step of a digital-arrest scam.', 'Short links, tiny fees (₹5–₹50), courier names spelled oddly.'],
      hi: ['कूरियर / पार्सल घोटाला', 'डिलीवरी न होने या "पार्सल में ग़ैरकानूनी सामान" वाले संदेश में छोटी फीस या आपकी जानकारी माँगी जाती है — अक्सर यह डिजिटल-अरेस्ट घोटाले का पहला कदम होता है।', 'छोटे लिंक, बहुत छोटी फीस (₹5–₹50), कूरियर कंपनी के नाम में गड़बड़ी।'],
    },
    'job-task': {
      en: ['Fake job / task scam', 'Offers of part-time work — liking videos, rating hotels, "internships" at big companies — that pay a little at first, then ask for a "registration fee" or "investment" to unlock earnings.', 'Paying to get a job, recruiters on Gmail/WhatsApp only, Telegram task groups.'],
      hi: ['नकली नौकरी / टास्क घोटाला', 'पार्ट-टाइम काम के ऑफ़र — वीडियो लाइक करना, होटल रेटिंग, बड़ी कंपनी में "इंटर्नशिप" — शुरू में थोड़े पैसे देकर बाद में "रजिस्ट्रेशन फीस" या "निवेश" माँगा जाता है।', 'नौकरी के लिए पैसे देना, सिर्फ़ Gmail/WhatsApp वाले रिक्रूटर, टेलीग्राम टास्क ग्रुप।'],
    },
    'investment': {
      en: ['Stock / crypto investment scam', 'WhatsApp or Telegram "trading groups" share fake profits and push you to a fake app where your balance grows on screen but can never be withdrawn.', 'Guaranteed or double returns, "VIP" groups, withdrawal blocked until you pay "tax".'],
      hi: ['शेयर / क्रिप्टो निवेश घोटाला', 'WhatsApp या टेलीग्राम के "ट्रेडिंग ग्रुप" नकली मुनाफ़ा दिखाकर नकली ऐप पर पैसे लगवाते हैं — स्क्रीन पर रकम बढ़ती है, पर कभी निकाली नहीं जा सकती।', 'पक्का या दोगुना मुनाफ़ा, "VIP" ग्रुप, पैसे निकालने के लिए "टैक्स" भरने की माँग।'],
    },
    'lottery': {
      en: ['Lottery / prize scam', 'You "won" a lucky draw, KBC prize or gift and must pay a processing fee or tax to claim it.', 'You never entered, prize requires payment first.'],
      hi: ['लॉटरी / इनाम घोटाला', 'आपने लकी ड्रा, KBC इनाम या गिफ़्ट "जीता" है और उसे पाने के लिए पहले प्रोसेसिंग फीस या टैक्स भरना है।', 'आपने कभी भाग ही नहीं लिया, इनाम से पहले पैसे की माँग।'],
    },
    'electricity': {
      en: ['Electricity bill scam', 'An SMS warns that your power will be cut tonight because of an unpaid bill and gives a personal number to call.', 'Personal mobile numbers instead of the official helpline, same-night deadlines.'],
      hi: ['बिजली बिल घोटाला', 'SMS में कहा जाता है कि बिल बकाया होने से आज रात बिजली कट जाएगी, और कॉल करने के लिए किसी का निजी नंबर दिया जाता है।', 'आधिकारिक हेल्पलाइन की जगह निजी मोबाइल नंबर, "आज रात" की समय-सीमा।'],
    },
    'relief': {
      en: ['Fake disaster relief / donation', 'During floods and disasters, fake "relief funds" and government aid schemes ask victims for fees or ask the public for donations through personal UPI IDs.', 'Relief that needs a fee, donations to personal UPI IDs, websites not on .gov.in.'],
      hi: ['नकली आपदा राहत / दान', 'बाढ़ और आपदा के समय नकली "राहत कोष" और सरकारी सहायता योजनाएँ पीड़ितों से फीस माँगती हैं या लोगों से निजी UPI ID पर दान माँगती हैं।', 'राहत के लिए फीस, निजी UPI ID पर दान, .gov.in से अलग वेबसाइट।'],
    },
    'otp-sim': {
      en: ['OTP / SIM swap scam', 'Someone posing as a bank, telecom company or delivery agent asks you to read out an OTP, or to "upgrade" your SIM / eSIM, which hands them control of your number and bank OTPs.', 'Any request to share an OTP, sudden loss of mobile network.'],
      hi: ['OTP / सिम स्वैप घोटाला', 'बैंक, टेलीकॉम कंपनी या डिलीवरी एजेंट बनकर OTP बताने या सिम / eSIM "अपग्रेड" करने को कहा जाता है, जिससे आपके नंबर और बैंक OTP पर उनका क़ब्ज़ा हो जाता है।', 'OTP बताने की कोई भी माँग, अचानक मोबाइल नेटवर्क चला जाना।'],
    },
    'remote-access': {
      en: ['Remote access / fake app scam', 'You are asked to install AnyDesk, TeamViewer or an .apk "support app", which lets the fraudster see your screen, read OTPs and empty your account.', 'Screen-sharing requests, apps sent as files instead of from the Play Store.'],
      hi: ['रिमोट एक्सेस / नकली ऐप घोटाला', 'आपसे AnyDesk, TeamViewer या .apk "सपोर्ट ऐप" इंस्टॉल करवाया जाता है, जिससे ठग आपकी स्क्रीन देखकर OTP पढ़ लेता है और खाता ख़ाली कर देता है।', 'स्क्रीन शेयर करने की माँग, Play Store की जगह फ़ाइल के रूप में भेजे गए ऐप।'],
    },
    'misinfo': {
      en: ['Crisis rumours & fake news', 'During disasters, false forwards about dam bursts, poisoned water or hidden death tolls cause panic, and are sometimes used to push fake relief links.', '"Forwarded as received", "government is hiding it", no official source. Check PIB Fact Check, NDMA or your state disaster authority.'],
      hi: ['आपदा की अफ़वाहें और झूठी ख़बरें', 'आपदा के समय बांध टूटने, ज़हरीले पानी या छुपाई गई मौतों जैसी झूठी ख़बरें घबराहट फैलाती हैं, और कभी-कभी नकली राहत लिंक फैलाने में इस्तेमाल होती हैं।', '"जैसा मिला वैसा", "सरकार छुपा रही है", कोई आधिकारिक स्रोत नहीं। PIB फ़ैक्ट चेक, NDMA या राज्य आपदा प्राधिकरण से जाँचें।'],
    },
  };

  // ---------- Information sections ----------
  const SECTIONS = {
  "en": {
    "about": "<h2>How Unmask works</h2><div class=\"cards two\"><section class=\"card\"><h3>1 · Messages</h3><p>Rules look for risky requests, pressure, hidden characters and suspicious links. No message is sent to an AI service.</p></section><section class=\"card\"><h3>2 · Sender profiles</h3><p>The checker compares the supplied name, email domain, role and activity. It has no access to account records.</p></section><section class=\"card\"><h3>3 · Images</h3><p>We compress a copy as JPEG and compare its pixels to the original. Bright areas may reflect fine texture, editing or recompression. Metadata can be removed or changed.</p></section><section class=\"card\"><h3>4 · Audio and video</h3><p>The player reads duration, format, dimensions and a few possible file markers. A transcript is needed for the word check. Only the examples have prefilled text.</p></section><section class=\"card\"><h3>5 · Scoring</h3><p>Each rule has a weight. Combine two weights of 0.75 and 0.25 using 100 × (1 − (1 − 0.75) × (1 − 0.25)). Rounded, that gives 81 points. The score is a heuristic, not a probability.</p></section><section class=\"card\"><h3>6 · Test the idea</h3><p>Run both sets in Test the rules. Look at a missed scam and a false alarm. Discuss which extra information would help a person decide.</p></section></div>"
  },
  "hi": {
    "about": "<h2>Unmask कैसे काम करता है</h2><div class=\"cards two\"><section class=\"card\"><h3>1 · संदेश</h3><p>नियम पैसों और कोड की माँग, दबाव, छिपे अक्षर और संदिग्ध लिंक ढूँढते हैं। संदेश AI सेवा को नहीं भेजे जाते।</p></section><section class=\"card\"><h3>2 · प्रोफ़ाइल</h3><p>दिए गए नाम, ईमेल, पद और गतिविधि में विसंगति ढूँढते हैं। अकाउंट के रिकॉर्ड नहीं देख सकते।</p></section><section class=\"card\"><h3>3 · फ़ोटो</h3><p>JPEG कॉपी और असली फ़ाइल के पिक्सेल की तुलना होती है। बनावट या दोबारा कंप्रेशन से भी अंतर आता है। मेटाडेटा बदला जा सकता है।</p></section><section class=\"card\"><h3>4 · रिकॉर्डिंग</h3><p>फ़ाइल की अवधि, प्रकार, आकार और कुछ संकेत पढ़े जाते हैं। शब्द जाँचने के लिए टेक्स्ट दें। केवल उदाहरणों में टेक्स्ट पहले से भरा है।</p></section><section class=\"card\"><h3>5 · स्कोर</h3><p>दो संकेतों का वज़न 0.75 और 0.25 हो तो स्कोर 100 × (1 − (1 − 0.75) × (1 − 0.25)) यानी लगभग 81 है। यह संभावना नहीं है।</p></section><section class=\"card\"><h3>6 · अभ्यास</h3><p>दोनों परीक्षण चलाएँ। छूटे घोटालों और गलत चेतावनियों पर चर्चा करें।</p></section></div>"
  }
};
  let lang = 'en';
  try { lang = new URLSearchParams(location.search).get('lang') === 'hi' ? 'hi' : 'en'; } catch (e) { /* ignore */ }

  function fill(str, vars) { return String(str).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m)); }
  function builderVars() {
    const h = lang === 'hi';
    return { name: h ? BUILDER.name_hi : BUILDER.name, event: h ? BUILDER.event_hi : BUILDER.event };
  }

  const I18N = {
    BUILDER, SCAMS,
    get lang() { return lang; },
    setLang(l) { lang = l === 'hi' ? 'hi' : 'en'; },
    t(key, vars) { return fill((UI[lang] && UI[lang][key]) ?? UI.en[key] ?? key, vars); },
    section(name) { return fill(SECTIONS[lang][name], builderVars()); },
    builderVars,
    category(c) { return lang === 'hi' ? (CATEGORY_HI[c] || c) : c; },
    signal(s) {
      if (lang !== 'hi') return s;
      let tr = SIG_HI[s.id];
      if (!tr) for (const [p, v] of Object.entries(SIG_HI_PREFIX)) if (s.id.startsWith(p)) tr = v;
      return tr ? { ...s, label: tr[0], explanation: tr[1] } : s;
    },
    line(text) {
      if (lang !== 'hi') return text;
      for (const [re, rep] of LINE_HI) if (re.test(text)) return text.replace(re, rep);
      return text;
    },
    scam(id) { const s = SCAMS[id]; return s ? s[lang] : null; },
  };

  root.UnmaskI18N = I18N;
})(typeof window !== 'undefined' ? window : globalThis);
