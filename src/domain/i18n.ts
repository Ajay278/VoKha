import type { EntryKind, LanguageCode, PaymentMethod } from './ledger';

export type CopyDeck = {
  brand: string;
  tagline: string;
  nav: {
    home: string;
    parties: string;
    voice: string;
    scan: string;
    queries: string;
  };
  actions: {
    recordVoice: string;
    addParty: string;
    addEntry: string;
    loadSample: string;
    clearDemo: string;
    clearConfirm: string;
    cancel: string;
    save: string;
    confirmSave: string;
    close: string;
    dayClose: string;
    playBriefing: string;
    stopAudio: string;
    replay: string;
    sendReminder: string;
    openWhatsApp: string;
    copyText: string;
    copied: string;
    generateVoiceNote: string;
    downloadVoiceNote: string;
    reverseEntry: string;
    reversedLabel: string;
    mute: string;
    unmute: string;
    installApp: string;
    installIosTitle: string;
    installIosBody: string;
    askQuestion: string;
    extractProposal: string;
    startRecording: string;
    stopRecording: string;
    tryAgain: string;
  };
  home: {
    emptyTitle: string;
    emptySubtitle: string;
    todaySales: string;
    receivable: string;
    payable: string;
    todayExpenses: string;
    cashSplit: string;
    upiSplit: string;
    creditSplit: string;
    receiptsToday: string;
    topDebtor: string;
    noPendingDue: string;
    recentEntries: string;
    noEntriesToday: string;
    dayCloseTitle: string;
    dayCloseHint: string;
    sampleLoaded: string;
    sampleCleared: string;
    voiceReadyNote: string;
    voiceSetupNote: string;
    offlineNotice: string;
    privacyNote: string;
  };
  parties: {
    title: string;
    searchPlaceholder: string;
    filterAll: string;
    filterCustomers: string;
    filterSuppliers: string;
    filterDues: string;
    customer: string;
    supplier: string;
    nameLabel: string;
    altNameLabel: string;
    altNameHint: string;
    phoneLabel: string;
    typeLabel: string;
    preferredLangLabel: string;
    owedByCustomer: string;
    advanceCustomer: string;
    owedToSupplier: string;
    advanceSupplier: string;
    settled: string;
    noParties: string;
    noMatches: string;
    ledgerHistory: string;
    noHistory: string;
    deleteBlockedHint: string;
    amountLabel: string;
    kindLabel: string;
    methodLabel: string;
    noteLabel: string;
    newEntryTitle: string;
    addPartyTitle: string;
    selectPartyPrompt: string;
    entrySaved: string;
    entryReversed: string;
    partyAdded: string;
  };
  voice: {
    title: string;
    subtitle: string;
    tapToSpeak: string;
    recording: string;
    transcribing: string;
    extracting: string;
    readyToReview: string;
    maxDurationNote: string;
    transcriptLabel: string;
    transcriptPlaceholder: string;
    reviewTitle: string;
    reviewSubtitle: string;
    matchFound: string;
    createNewPartyOption: string;
    newPartyNameHint: string;
    needsClarification: string;
    confirmedSpoken: (kindLabel: string, amount: string, party?: string) => string;
    micDenied: string;
    micUnsupported: string;
    recordingTooShort: string;
    savedToast: string;
    examplesTitle: string;
    examples: string[];
    boostNamesLabel: string;
    boostNamesHint: (count: number) => string;
  };
  queries: {
    title: string;
    subtitle: string;
    placeholder: string;
    quickTitle: string;
    quickPrompts: string[];
    readAloud: string;
    thinking: string;
    noMutationNote: string;
  };
  reminder: {
    title: string;
    languageLabel: string;
    shopNameLabel: string;
    shopNamePlaceholder: string;
    phoneLabel: string;
    messagePreview: string;
    voiceNoteTitle: string;
    voiceNoteHint: string;
    dueLabel: string;
    toneLabel: string;
    tonePolite: string;
    toneFriendly: string;
    toneCodeMixed: string;
    refineWithMayura: string;
    refining: string;
    resetTemplate: string;
    mayuraApplied: string;
  };
  scan: {
    title: string;
    subtitle: string;
    takePhoto: string;
    uploadFile: string;
    dropHint: string;
    scanAction: string;
    scanning: string;
    scanningHint: string;
    reviewTitle: string;
    reviewSubtitle: string;
    emptyReview: string;
    noRowsFound: string;
    saveRow: string;
    rowSaved: string;
    fileTooLarge: string;
    scanFailed: string;
    privacyNote: string;
    sampleBillsTitle: string;
    sampleTelugu: string;
    sampleHindi: string;
    sampleLoadFailed: string;
    cameraTitle: string;
    capturePhoto: string;
    switchCamera: string;
    startingCamera: string;
    cameraDenied: string;
    cameraUnavailable: string;
    useFileInstead: string;
  };
  kinds: Record<EntryKind, string>;
  methods: Record<PaymentMethod, string>;
  langLabels: Record<LanguageCode, string>;
};

export const COPY: Record<LanguageCode, CopyDeck> = {
  'te-IN': {
    brand: 'వాయిస్ ఖాతా',
    tagline: 'మీ కిరాణా దుకాణం కోసం తెలుగు & హిందీ వాయిస్ లెడ్జర్',
    nav: {
      home: 'హోమ్',
      parties: 'ఖాతాలు',
      voice: 'వాయిస్',
      scan: 'స్కాన్',
      queries: 'ప్రశ్నలు',
    },
    actions: {
      recordVoice: 'వాయిస్‌తో నమోదు',
      addParty: 'కొత్త ఖాతా',
      addEntry: 'నమోదు చేయండి',
      loadSample: 'నమూనా దుకాణం డేటా',
      clearDemo: 'డేటా క్లియర్',
      clearConfirm: 'నిజంగా మొత్తం లోకల్ డేటా తొలగించాలా?',
      cancel: 'రద్దు',
      save: 'సేవ్',
      confirmSave: 'నిర్ధారించి నమోదు చేయండి',
      close: 'మూసివేయి',
      dayClose: 'రోజువారీ సారాంశం',
      playBriefing: 'సారాంశం వినండి',
      stopAudio: 'ఆపండి',
      replay: 'మళ్ళీ వినండి',
      sendReminder: 'రిమైండర్ పంపండి',
      openWhatsApp: 'WhatsApp లో పంపండి',
      copyText: 'కాపీ చేయండి',
      copied: 'కాపీ అయింది',
      generateVoiceNote: 'వాయిస్ నోట్ తయారు చేయండి',
      downloadVoiceNote: 'ఆడియో డౌన్‌లోడ్',
      reverseEntry: 'రివర్స్',
      reversedLabel: 'రివర్స్ అయింది',
      mute: 'మ్యూట్',
      unmute: 'సౌండ్ ఆన్',
      installApp: 'యాప్ ఇన్‌స్టాల్',
      installIosTitle: 'iPhone / iPad లో ఇన్‌స్టాల్',
      installIosBody: 'Safari లో Share బటన్ నొక్కి, ఆపై "Add to Home Screen" ఎంచుకోండి.',
      askQuestion: 'ప్రశ్న అడగండి',
      extractProposal: 'వివరాలు గుర్తించండి',
      startRecording: 'మాట్లాడండి',
      stopRecording: 'రికార్డింగ్ ఆపండి',
      tryAgain: 'మళ్ళీ ప్రయత్నించండి',
    },
    home: {
      emptyTitle: 'మీ దుకాణం ఖాతాను ఇక్కడ ప్రారంభించండి',
      emptySubtitle: 'కస్టమర్ పేరు చేర్చి మాన్యువల్‌గా నమోదు చేయండి లేదా తక్షణ డెమో కోసం నమూనా కిరాణా డేటా లోడ్ చేయండి.',
      todaySales: 'ఈరోజు అమ్మకాలు',
      receivable: 'రావాల్సిన బకాయిలు',
      payable: 'చెల్లించాల్సినవి',
      todayExpenses: 'ఈరోజు ఖర్చులు',
      cashSplit: 'నగదు',
      upiSplit: 'UPI',
      creditSplit: 'అప్పు',
      receiptsToday: 'ఈరోజు వసూళ్లు',
      topDebtor: 'అత్యధిక బకాయి',
      noPendingDue: 'బకాయిలు లేవు',
      recentEntries: 'తాజా నమోదులు',
      noEntriesToday: 'ఈరోజు ఇంకా నమోదులు లేవు.',
      dayCloseTitle: 'డే-క్లోజ్ వాయిస్ బ్రీఫింగ్',
      dayCloseHint: 'ఈరోజు అమ్మకాలు, నగదు/UPI/అప్పు విభజన, ఖర్చులు మరియు పెద్ద బకాయిని తెలుగులో వినండి.',
      sampleLoaded: 'నమూనా కిరాణా డేటా లోడ్ అయింది.',
      sampleCleared: 'డేటా క్లియర్ అయింది.',
      voiceReadyNote: 'Sarvam వాయిస్ సేవ సిద్ధంగా ఉంది',
      voiceSetupNote: 'వాయిస్ కోసం సర్వర్‌లో SARVAM_API_KEY జోడించండి — మాన్యువల్ ఖాతా ఎప్పుడూ పని చేస్తుంది.',
      offlineNotice: 'ఆఫ్‌లైన్ మోడ్ — మాన్యువల్ ఖాతా నమోదులు సురక్షితంగా ఈ ఫోన్‌లోనే సేవ్ అవుతాయి.',
      privacyNote: 'మీ ఖాతా లెక్కలు ఈ బ్రౌజర్‌లోనే సురక్షితంగా ఉంటాయి; Sarvam కు కేవలం మీరు మాట్లాడిన ఆడియో మాత్రమే వెళ్తుంది.',
    },
    parties: {
      title: 'కస్టమర్లు & సప్లయర్లు',
      searchPlaceholder: 'పేరు లేదా ఫోన్ వెతకండి...',
      filterAll: 'అన్నీ',
      filterCustomers: 'కస్టమర్లు',
      filterSuppliers: 'సప్లయర్లు',
      filterDues: 'బకాయిలు ఉన్నవారు',
      customer: 'కస్టమర్',
      supplier: 'సప్లయర్',
      nameLabel: 'పేరు',
      altNameLabel: 'ఇతర భాష/ఇంగ్లీష్ పేరు (ఐచ్ఛికం)',
      altNameHint: 'హిందీ/ఇంగ్లీష్‌లో మాట్లాడినా గుర్తించేందుకు సహాయపడుతుంది',
      phoneLabel: 'WhatsApp నంబర్ (ఐచ్ఛికం)',
      typeLabel: 'రకం',
      preferredLangLabel: 'రిమైండర్ భాష',
      owedByCustomer: 'రావాల్సి ఉంది',
      advanceCustomer: 'అడ్వాన్స్',
      owedToSupplier: 'చెల్లించాలి',
      advanceSupplier: 'అడ్వాన్స్',
      settled: 'క్లియర్',
      noParties: 'ఇంకా ఖాతాలు లేవు. కొత్త కస్టమర్ లేదా సప్లయర్‌ను జోడించండి.',
      noMatches: 'వెతికిన పేరుకు సరిపోలే ఖాతాలు లేవు.',
      ledgerHistory: 'ఖాతా చరిత్ర',
      noHistory: 'ఈ ఖాతాలో ఇంకా నమోదులు లేవు.',
      deleteBlockedHint: 'తప్పు నమోదును సరిదిద్దడానికి రివర్స్ బటన్ వాడండి — పాత చరిత్ర సురక్షితంగా ఉంటుంది.',
      amountLabel: 'మొత్తం (₹)',
      kindLabel: 'లావాదేవీ రకం',
      methodLabel: 'చెల్లింపు పద్ధతి',
      noteLabel: 'వివరణ / వస్తువు (ఐచ్ఛికం)',
      newEntryTitle: 'కొత్త నమోదు',
      addPartyTitle: 'కొత్త ఖాతా జోడించండి',
      selectPartyPrompt: 'ఖాతా వివరాల కోసం ఎడమవైపు ఒక పేరు ఎంచుకోండి.',
      entrySaved: 'నమోదు సేవ్ అయింది.',
      entryReversed: 'వ్యతిరేక నమోదు జోడించబడింది.',
      partyAdded: 'కొత్త ఖాతా జోడించబడింది.',
    },
    voice: {
      title: 'వాయిస్ నమోదు',
      subtitle: 'తెలుగు లేదా Tenglish లో మాట్లాడండి. ప్రతి నమోదు సేవ్ అయ్యే ముందు మీరు సరిచూసుకోవచ్చు.',
      tapToSpeak: 'మాట్లాడటానికి నొక్కండి',
      recording: 'వింటున్నాను... పూర్తయ్యాక ఆపండి',
      transcribing: 'Saaras తో టెక్స్ట్‌గా మారుస్తున్నాము...',
      extracting: 'లావాదేవీ వివరాలు గుర్తిస్తున్నాము...',
      readyToReview: 'సరిచూసి నిర్ధారించండి',
      maxDurationNote: 'గరిష్టం 25 సెకన్లు · 4 MB లోపు ఆడియో',
      transcriptLabel: 'గుర్తించిన వాక్యం (సవరించవచ్చు)',
      transcriptPlaceholder: 'ఉదా: రమేష్‌కి 500 రూపాయలు అప్పు రాసుకో',
      reviewTitle: 'ప్రతిపాదనను సరిచూడండి',
      reviewSubtitle: 'నిర్ధారించే వరకు ఖాతాలో ఏ మార్పు జరగదు.',
      matchFound: 'ఖాతా గుర్తించబడింది',
      createNewPartyOption: 'కొత్త ఖాతాగా సృష్టించండి',
      newPartyNameHint: 'కొత్త పేరు ఖాతాల్లో చేర్చబడుతుంది',
      needsClarification: 'కొన్ని వివరాలు స్పష్టంగా లేవు — దయచేసి సరిచూడండి:',
      confirmedSpoken: (kindLabel, amount, party) =>
        party
          ? `${party} ఖాతాలో ${amount} ${kindLabel}గా నమోదు చేశాను.`
          : `${amount} ${kindLabel}గా నమోదు చేశాను.`,
      micDenied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా టైప్ చేయండి.',
      micUnsupported: 'ఈ బ్రౌజర్‌లో ఆడియో రికార్డింగ్ అందుబాటులో లేదు. మీరు కింద టైప్ చేసి కూడా వాడవచ్చు.',
      recordingTooShort: 'రికార్డింగ్ చాలా చిన్నగా ఉంది. మళ్ళీ ప్రయత్నించండి.',
      savedToast: 'వాయిస్ నమోదు సేవ్ అయింది!',
      examplesTitle: 'ఈ విధంగా మాట్లాడి చూడండి',
      examples: [
        'రమేష్‌కి 450 రూపాయలు అప్పు రాసుకో',
        'సురేష్ 600 రూపాయలు UPI ఇచ్చాడు',
        'ఈరోజు క్యాష్ సేల్ 1200 రూపాయలు',
        'టీ మరియు స్నాక్స్ ఖర్చు 120 రూపాయలు',
      ],
      boostNamesLabel: 'ఖాతా పేర్లను గుర్తింపులో సహాయపెట్టు (Saaras keyterms)',
      boostNamesHint: (count) =>
        count > 0
          ? `ఆన్ చేస్తే ${count} కస్టమర్/సప్లయర్ పేర్లు మాత్రమే ట్రాన్స్‌క్రిప్షన్ ఖచ్చితత్వం కోసం Saaras కు వెళతాయి (బకాయిలు వెళ్లవు).`
          : 'పేర్లను జోడించిన తర్వాత ఇవి ఆటోమేటిక్‌గా సహాయపడతాయి.',
    },
    queries: {
      title: 'మీ లెడ్జర్‌ను అడగండి',
      subtitle: 'ప్రశ్నలు ఎప్పుడూ ఖాతాను మార్చవు — ఖచ్చితమైన లెక్కలు ఈ ఫోన్ నుండే వస్తాయి.',
      placeholder: 'ఉదా: రమేష్ వద్ద ఎంత బకాయి ఉంది?',
      quickTitle: 'వెంటనే అడగండి',
      quickPrompts: [
        'ఈరోజు అమ్మకాలు ఎంత?',
        'ఎవరి వద్ద అత్యధిక బకాయి ఉంది?',
        'ఈరోజు ఖర్చులు ఎంత?',
        'రమేష్ బకాయి ఎంత?',
        'ఈ నెల అమ్మకాలు ఎంత?',
      ],
      readAloud: 'సమాధానం వినండి',
      thinking: 'లెక్కలు చూస్తున్నాము...',
      noMutationNote: 'సురక్షిత శోధన: AI కేవలం ప్రశ్నను అర్థం చేసుకుంటుంది, లెక్కలు లోకల్‌గానే జరుగుతాయి.',
    },
    reminder: {
      title: 'మర్యాదపూర్వక బకాయి రిమైండర్',
      languageLabel: 'సందేశ భాష',
      shopNameLabel: 'దుకాణం పేరు (ఐచ్ఛికం)',
      shopNamePlaceholder: 'ఉదా: శ్రీ లక్ష్మి కిరాణా',
      phoneLabel: 'కస్టమర్ WhatsApp నంబర్',
      messagePreview: 'సందేశం ప్రివ్యూ',
      voiceNoteTitle: 'Bulbul వాయిస్ నోట్',
      voiceNoteHint: 'చదవడం రాని కస్టమర్ల కోసం స్పష్టమైన ఆడియో సందేశం తయారు చేసి WhatsApp లో పంపండి.',
      dueLabel: 'బాకీ మొత్తం',
      toneLabel: 'శైలి',
      tonePolite: 'మర్యాదగా',
      toneFriendly: 'స్నేహపూర్వకంగా',
      toneCodeMixed: 'తెంగ్లీష్',
      refineWithMayura: 'Mayura తో సహజంగా మార్చు',
      refining: 'మారుస్తున్నాము...',
      resetTemplate: 'సాధారణ సందేశం',
      mayuraApplied: 'Mayura సందేశం సిద్ధం (మొత్తం సరిచూడబడింది)',
    },
    scan: {
      title: 'బిల్లు / ఖాతా స్కాన్',
      subtitle: 'చేతితో రాసిన ఖాతా పేజీ లేదా సప్లయర్ బిల్లు ఫోటో తీస్తే, Sarvam Vision వివరాలను చదివి రివ్యూ కోసం చూపుతుంది.',
      takePhoto: 'ఫోటో తీయండి',
      uploadFile: 'ఫైల్ ఎంచుకోండి',
      dropHint: 'JPG, PNG, WebP ఫోటో లేదా PDF బిల్లు (గరిష్టం 6 MB) ఎంచుకోండి.',
      scanAction: 'Sarvam Vision తో స్కాన్ చేయండి',
      scanning: 'బిల్లును చదువుతున్నాము...',
      scanningHint: 'సాధారణంగా 5–15 సెకన్లు పడుతుంది. దయచేసి వేచి ఉండండి.',
      reviewTitle: 'గుర్తించిన వివరాలను సరిచూడండి',
      reviewSubtitle: 'మీరు సేవ్ నొక్కే వరకు ఖాతాలో ఏ మార్పు జరగదు.',
      emptyReview: 'బిల్లు ఫోటోను అప్‌లోడ్ చేసి స్కాన్ నొక్కితే, గుర్తించిన వరుసలు ఇక్కడ కనిపిస్తాయి.',
      noRowsFound: 'స్పష్టమైన మొత్తాలు గుర్తించలేదు. మరింత వెలుతురులో ఫోటో తీసి మళ్ళీ ప్రయత్నించండి.',
      saveRow: 'ఈ నమోదు సేవ్ చేయండి',
      rowSaved: 'ఖాతాలో సేవ్ అయింది',
      fileTooLarge: 'ఫైల్ 6 MB లోపు ఉండాలి.',
      scanFailed: 'బిల్లు స్కాన్ విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      privacyNote: 'ఫోటోలు సర్వర్‌లో నిల్వ చేయబడవు; వివరాల గుర్తింపు కోసం మాత్రమే Sarvam Vision కు వెళతాయి.',
      sampleBillsTitle: 'నమూనా బిల్లులు (త్వరిత పరీక్ష)',
      sampleTelugu: 'తెలుగు బిల్లు (₹4,400)',
      sampleHindi: 'హిందీ బిల్లు (₹4,500)',
      sampleLoadFailed: 'నమూనా బిల్లును లోడ్ చేయలేకపోయాము.',
      cameraTitle: 'బిల్లు ఫోటో తీయండి',
      capturePhoto: 'ఫోటో క్లిక్ చేయండి',
      switchCamera: 'కెమెరా మార్చు',
      startingCamera: 'కెమెరా తెరుస్తున్నాము...',
      cameraDenied: 'కెమెరా అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో అనుమతి ఇవ్వండి లేదా ఫైల్ ఎంచుకోండి.',
      cameraUnavailable: 'ఈ పరికరం లేదా విండోలో లైవ్ కెమెరా అందుబాటులో లేదు. ఫైల్ ఎంచుకోండి లేదా నమూనా బిల్లు ప్రయత్నించండి.',
      useFileInstead: 'ఫైల్ ఎంచుకోండి',
    },
    kinds: {
      sale: 'అప్పు అమ్మకం',
      receipt: 'వసూలు',
      purchase: 'కొనుగోలు',
      payment: 'సప్లయర్ చెల్లింపు',
      cashSale: 'నగదు/UPI అమ్మకం',
      expense: 'దుకాణం ఖర్చు',
    },
    methods: {
      credit: 'అప్పు',
      cash: 'నగదు',
      upi: 'UPI',
      bank: 'బ్యాంక్',
      card: 'కార్డ్',
      other: 'ఇతర',
    },
    langLabels: {
      'te-IN': 'తెలుగు',
      'hi-IN': 'हिन्दी',
    },
  },
  'hi-IN': {
    brand: 'वॉइस खाता',
    tagline: 'आपकी किराना दुकान के लिए हिन्दी और तेलुगु वॉइस बही-खाता',
    nav: {
      home: 'होम',
      parties: 'खाते',
      voice: 'वॉइस',
      scan: 'स्कैन',
      queries: 'सवाल',
    },
    actions: {
      recordVoice: 'बोलकर लिखें',
      addParty: 'नया खाता',
      addEntry: 'दर्ज करें',
      loadSample: 'सैंपल दुकान डेटा',
      clearDemo: 'डेटा साफ करें',
      clearConfirm: 'क्या आप वाकई सारा लोकल डेटा हटाना चाहते हैं?',
      cancel: 'रद्द करें',
      save: 'सेव करें',
      confirmSave: 'पुष्टि करें और सेव करें',
      close: 'बंद करें',
      dayClose: 'दिन का हिसाब',
      playBriefing: 'हिसाब सुनें',
      stopAudio: 'रोकें',
      replay: 'फिर से सुनें',
      sendReminder: 'रिमाइंडर भेजें',
      openWhatsApp: 'WhatsApp पर भेजें',
      copyText: 'कॉपी करें',
      copied: 'कॉपी हो गया',
      generateVoiceNote: 'वॉइस नोट बनाएं',
      downloadVoiceNote: 'ऑडियो डाउनलोड',
      reverseEntry: 'उलटें',
      reversedLabel: 'उलट दी गई',
      mute: 'म्यूट',
      unmute: 'आवाज़ चालू',
      installApp: 'ऐप इंस्टॉल',
      installIosTitle: 'iPhone / iPad पर इंस्टॉल करें',
      installIosBody: 'Safari में Share बटन दबाएं, फिर "Add to Home Screen" चुनें।',
      askQuestion: 'सवाल पूछें',
      extractProposal: 'विवरण पहचानें',
      startRecording: 'बोलें',
      stopRecording: 'रिकॉर्डिंग रोकें',
      tryAgain: 'फिर कोशिश करें',
    },
    home: {
      emptyTitle: 'अपनी दुकान का डिजिटल खाता शुरू करें',
      emptySubtitle: 'ग्राहक जोड़कर खुद एंट्री करें, या तुरंत डेमो देखने के लिए सैंपल किराना डेटा लोड करें।',
      todaySales: 'आज की बिक्री',
      receivable: 'ग्राहकों पर बाकी',
      payable: 'सप्लायर को देना है',
      todayExpenses: 'आज का खर्च',
      cashSplit: 'नकद',
      upiSplit: 'UPI',
      creditSplit: 'उधार',
      receiptsToday: 'आज की वसूली',
      topDebtor: 'सबसे ज़्यादा बाकी',
      noPendingDue: 'कोई बाकी नहीं',
      recentEntries: 'हाल की प्रविष्टियाँ',
      noEntriesToday: 'आज अभी कोई एंट्री नहीं हुई है।',
      dayCloseTitle: 'डे-क्लोज़ वॉइस ब्रीफिंग',
      dayCloseHint: 'आज की बिक्री, नकद/UPI/उधार का बंटवारा, खर्च और सबसे ज़्यादा बाकी एक टैप में सुनें।',
      sampleLoaded: 'सैंपल किराना डेटा लोड हो गया।',
      sampleCleared: 'सारा डेटा साफ हो गया।',
      voiceReadyNote: 'Sarvam वॉइस सेवा तैयार है',
      voiceSetupNote: 'वॉइस के लिए सर्वर पर SARVAM_API_KEY जोड़ें — मैनुअल खाता हमेशा काम करता है।',
      offlineNotice: 'ऑफ़लाइन मोड — मैनुअल प्रविष्टियाँ सुरक्षित रूप से आपके फ़ोन में सेव होंगी।',
      privacyNote: 'आपका खाता डेटा सिर्फ़ इस ब्राउज़र में रहता है; Sarvam को केवल आपकी बोली गई रिकॉर्डिंग भेजी जाती है।',
    },
    parties: {
      title: 'ग्राहक और सप्लायर',
      searchPlaceholder: 'नाम या फ़ोन खोजें...',
      filterAll: 'सभी',
      filterCustomers: 'ग्राहक',
      filterSuppliers: 'सप्लायर',
      filterDues: 'बाकी वाले',
      customer: 'ग्राहक',
      supplier: 'सप्लायर',
      nameLabel: 'नाम',
      altNameLabel: 'दूसरी भाषा / अंग्रेज़ी नाम (वैकल्पिक)',
      altNameHint: 'तेलुगु या अंग्रेज़ी में बोलने पर भी सही पहचान होगी',
      phoneLabel: 'WhatsApp नंबर (वैकल्पिक)',
      typeLabel: 'प्रकार',
      preferredLangLabel: 'रिमाइंडर की भाषा',
      owedByCustomer: 'लेना बाकी है',
      advanceCustomer: 'एडवांस जमा',
      owedToSupplier: 'देना बाकी है',
      advanceSupplier: 'एडवांस',
      settled: 'बराबर',
      noParties: 'अभी कोई खाता नहीं है। नया ग्राहक या सप्लायर जोड़ें।',
      noMatches: 'इस नाम से कोई खाता नहीं मिला।',
      ledgerHistory: 'लेन-देन इतिहास',
      noHistory: 'इस खाते में अभी कोई एंट्री नहीं है।',
      deleteBlockedHint: 'गलती सुधारने के लिए "उलटें" बटन का उपयोग करें — पूरा इतिहास सुरक्षित रहता है।',
      amountLabel: 'रकम (₹)',
      kindLabel: 'लेन-देन प्रकार',
      methodLabel: 'भुगतान तरीका',
      noteLabel: 'विवरण / सामान (वैकल्पिक)',
      newEntryTitle: 'नई प्रविष्टि',
      addPartyTitle: 'नया खाता जोड़ें',
      selectPartyPrompt: 'इतिहास देखने के लिए बाईं तरफ़ से कोई नाम चुनें।',
      entrySaved: 'एंट्री सेव हो गई।',
      entryReversed: 'उलटी प्रविष्टि जोड़ दी गई।',
      partyAdded: 'नया खाता जुड़ गया।',
    },
    voice: {
      title: 'वॉइस से लिखें',
      subtitle: 'हिन्दी या Hinglish में बोलें। हर एंट्री सेव होने से पहले आप जाँचकर पुष्टि करेंगे।',
      tapToSpeak: 'बोलने के लिए टैप करें',
      recording: 'सुन रहा हूँ... पूरा होने पर रोकें',
      transcribing: 'Saaras से टेक्स्ट बन रहा है...',
      extracting: 'लेन-देन का विवरण निकाला जा रहा है...',
      readyToReview: 'जाँचकर पुष्टि करें',
      maxDurationNote: 'अधिकतम 25 सेकंड · 4 MB से कम ऑडियो',
      transcriptLabel: 'सुनी गई बात (संपादित करें)',
      transcriptPlaceholder: 'जैसे: रमेश के 500 रुपये उधार लिख दो',
      reviewTitle: 'प्रस्ताव की जाँच करें',
      reviewSubtitle: 'पुष्टि करने से पहले खाते में कोई बदलाव नहीं होगा।',
      matchFound: 'खाता मिल गया',
      createNewPartyOption: 'नया खाता बनाएं',
      newPartyNameHint: 'यह नया नाम खातों में जुड़ जाएगा',
      needsClarification: 'कुछ जानकारी स्पष्ट नहीं है — कृपया जाँच लें:',
      confirmedSpoken: (kindLabel, amount, party) =>
        party
          ? `${party} के खाते में ${amount} ${kindLabel} दर्ज हो गया।`
          : `${amount} ${kindLabel} दर्ज हो गया।`,
      micDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र सेटिंग में अनुमति दें या नीचे टाइप करें।',
      micUnsupported: 'यह ब्राउज़र ऑडियो रिकॉर्डिंग सपोर्ट नहीं करता। आप नीचे टाइप कर सकते हैं।',
      recordingTooShort: 'रिकॉर्डिंग बहुत छोटी थी। कृपया फिर से बोलें।',
      savedToast: 'वॉइस एंट्री सेव हो गई!',
      examplesTitle: 'ऐसे बोलकर देखें',
      examples: [
        'रमेश के 450 रुपये उधार लिख दो',
        'सुरेश ने 600 रुपये UPI दिए',
        'आज की नकद बिक्री 1200 रुपये',
        'चाय और नाश्ते का खर्च 120 रुपये',
      ],
      boostNamesLabel: 'खाता नामों से पहचान बेहतर करें (Saaras keyterms)',
      boostNamesHint: (count) =>
        count > 0
          ? `चालू करने पर केवल ${count} ग्राहक/सप्लायर के नाम सही सुनने के लिए Saaras को जाएंगे (रकम या बाकी कभी नहीं)।`
          : 'खाते जोड़ने के बाद उनके नाम यहाँ मदद करेंगे।',
    },
    queries: {
      title: 'अपने खाते से पूछें',
      subtitle: 'सवाल पूछने से खाता कभी नहीं बदलता — सारे जवाब सटीक लोकल हिसाब से बनते हैं।',
      placeholder: 'जैसे: रमेश का कितना बाकी है?',
      quickTitle: 'तुरंत पूछें',
      quickPrompts: [
        'आज की बिक्री कितनी है?',
        'सबसे ज़्यादा उधार किसका है?',
        'आज का खर्च कितना है?',
        'रमेश का कितना बाकी है?',
        'इस महीने की बिक्री कितनी है?',
      ],
      readAloud: 'जवाब सुनें',
      thinking: 'हिसाब देखा जा रहा है...',
      noMutationNote: 'सुरक्षित खोज: AI केवल सवाल समझता है, असली गणना इसी फ़ोन पर होती है।',
    },
    reminder: {
      title: 'विनम्र उधार रिमाइंडर',
      languageLabel: 'संदेश की भाषा',
      shopNameLabel: 'दुकान का नाम (वैकल्पिक)',
      shopNamePlaceholder: 'जैसे: श्री लक्ष्मी किराना',
      phoneLabel: 'ग्राहक का WhatsApp नंबर',
      messagePreview: 'संदेश प्रीव्यू',
      voiceNoteTitle: 'Bulbul वॉइस नोट',
      voiceNoteHint: 'जो ग्राहक पढ़ना कम पसंद करते हैं, उनके लिए साफ़ आवाज़ में ऑडियो बनाकर WhatsApp पर भेजें।',
      dueLabel: 'बाकी रकम',
      toneLabel: 'अंदाज़',
      tonePolite: 'विनम्र',
      toneFriendly: 'मिलनसार',
      toneCodeMixed: 'Hinglish',
      refineWithMayura: 'Mayura से और सहज बनाएं',
      refining: 'बनाया जा रहा है...',
      resetTemplate: 'सामान्य संदेश',
      mayuraApplied: 'Mayura संदेश तैयार (रकम सत्यापित है)',
    },
    scan: {
      title: 'बिल / बही-खाता स्कैन',
      subtitle: 'हाथ से लिखे खाता पेज या सप्लायर बिल की फ़ोटो लें — Sarvam Vision उसे पढ़कर जाँचने के लिए तैयार करेगा।',
      takePhoto: 'फ़ोटो खींचें',
      uploadFile: 'फ़ाइल चुनें',
      dropHint: 'JPG, PNG, WebP फ़ोटो या PDF बिल (अधिकतम 6 MB) चुनें।',
      scanAction: 'Sarvam Vision से स्कैन करें',
      scanning: 'बिल पढ़ा जा रहा है...',
      scanningHint: 'इसमें आमतौर पर 5–15 सेकंड लगते हैं। कृपया प्रतीक्षा करें।',
      reviewTitle: 'पढ़ी गई प्रविष्टियाँ जाँचें',
      reviewSubtitle: 'जब तक आप सेव न करें, खाते में कोई बदलाव नहीं होगा।',
      emptyReview: 'बिल की फ़ोटो अपलोड करके स्कैन दबाएं — निकाली गई पंक्तियाँ यहाँ दिखेंगी।',
      noRowsFound: 'स्पष्ट रकम नहीं मिल पाई। बेहतर रोशनी में साफ़ फ़ोटो लेकर दोबारा कोशिश करें।',
      saveRow: 'यह प्रविष्टि सेव करें',
      rowSaved: 'खाते में सेव हो गई',
      fileTooLarge: 'फ़ाइल 6 MB से छोटी होनी चाहिए।',
      scanFailed: 'बिल स्कैन नहीं हो सका। कृपया दोबारा कोशिश करें।',
      privacyNote: 'फ़ोटो सर्वर पर सेव नहीं होती; केवल पाठ निकालने के लिए Sarvam Vision को भेजी जाती है।',
      sampleBillsTitle: 'सैंपल बिल (तुरंत जाँचें)',
      sampleTelugu: 'तेलुगु बिल (₹4,400)',
      sampleHindi: 'हिन्दी बिल (₹4,500)',
      sampleLoadFailed: 'सैंपल बिल लोड नहीं हो सका।',
      cameraTitle: 'बिल की फ़ोटो खींचें',
      capturePhoto: 'फ़ोटो क्लिक करें',
      switchCamera: 'कैमरा बदलें',
      startingCamera: 'कैमरा खुल रहा है...',
      cameraDenied: 'कैमरे की अनुमति नहीं मिली। ब्राउज़र सेटिंग में अनुमति दें या फ़ाइल चुनें।',
      cameraUnavailable: 'इस डिवाइस या विंडो में लाइव कैमरा उपलब्ध नहीं है। फ़ाइल चुनें या सैंपल बिल आज़माएँ।',
      useFileInstead: 'फ़ाइल चुनें',
    },
    kinds: {
      sale: 'उधार बिक्री',
      receipt: 'वसूली',
      purchase: 'खरीदारी',
      payment: 'सप्लायर भुगतान',
      cashSale: 'नकद/UPI बिक्री',
      expense: 'दुकान खर्च',
    },
    methods: {
      credit: 'उधार',
      cash: 'नकद',
      upi: 'UPI',
      bank: 'बैंक',
      card: 'कार्ड',
      other: 'अन्य',
    },
    langLabels: {
      'te-IN': 'తెలుగు',
      'hi-IN': 'हिन्दी',
    },
  },
};
