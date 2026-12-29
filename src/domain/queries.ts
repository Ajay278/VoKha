import {
  balancePaise,
  formatRupees,
  formatRupeesSpoken,
  matchParties,
  type BusinessQueryIntent,
  type LanguageCode,
  type LedgerEntry,
  type Party,
} from './ledger';

export type BusinessQueryAnswer = {
  status: 'answered' | 'clarification' | 'not_found' | 'choose_party' | 'unknown';
  text: string;
  spokenText: string;
  highlightValue?: string;
  candidates?: Party[];
};

export type DayCloseSummary = {
  dateLabel: string;
  totalSalesPaise: number;
  creditSalesPaise: number;
  cashSalesPaise: number;
  upiSalesPaise: number;
  receiptsPaise: number;
  expensesPaise: number;
  supplierPaymentsPaise: number;
  totalReceivablePaise: number;
  totalPayablePaise: number;
  entryCount: number;
  topDebtor: { party: Party; balancePaise: number } | null;
  displaySummary: string;
  spokenSummary: string;
};

function localDayRange(date: Date): { start: Date; end: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return {
    start,
    end: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
  };
}

function monthRange(year: number, month: number): { start: Date; end: Date } {
  return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) };
}

function inRange(entry: LedgerEntry, range: { start: Date; end: Date }): boolean {
  const t = new Date(entry.occurredAt).getTime();
  return t >= range.start.getTime() && t < range.end.getTime();
}

function signedTotal(
  entries: readonly LedgerEntry[],
  kinds: readonly LedgerEntry['kind'][],
  range: { start: Date; end: Date },
): number {
  return entries.reduce((sum, entry) => {
    if (!kinds.includes(entry.kind) || !inRange(entry, range)) return sum;
    return sum + (entry.reversalOf ? -entry.amountPaise : entry.amountPaise);
  }, 0);
}

function resolveDateRange(
  intent: BusinessQueryIntent,
  now: Date,
  language: LanguageCode,
): { start: Date; end: Date; label: string } | null {
  const hi = language === 'hi-IN';
  const dateFmt = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'te-IN', {
    dateStyle: 'long',
  });
  if (intent.period === 'today') {
    return { ...localDayRange(now), label: hi ? 'आज' : 'ఈరోజు' };
  }
  if (intent.period === 'yesterday') {
    const yesterday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1,
    );
    return { ...localDayRange(yesterday), label: hi ? 'कल' : 'నిన్న' };
  }
  if (
    intent.period === 'current_month' ||
    intent.period === 'previous_month'
  ) {
    const offset = intent.period === 'previous_month' ? -1 : 0;
    return {
      ...monthRange(now.getFullYear(), now.getMonth() + offset),
      label: offset ? (hi ? 'पिछले महीने' : 'గత నెల') : hi ? 'इस महीने' : 'ఈ నెల',
    };
  }
  if (intent.period === 'explicit_date' && intent.date) {
    const [y, m, d] = intent.date.split('-').map(Number);
    if (!y || !m || !d) return null;
    const date = new Date(y, m - 1, d);
    if (
      date.getFullYear() !== y ||
      date.getMonth() !== m - 1 ||
      date.getDate() !== d
    ) {
      return null;
    }
    return { ...localDayRange(date), label: dateFmt.format(date) };
  }
  return null;
}

export function computeDayCloseSummary(
  parties: readonly Party[],
  entries: readonly LedgerEntry[],
  language: LanguageCode,
  now = new Date(),
): DayCloseSummary {
  const hi = language === 'hi-IN';
  const today = localDayRange(now);
  const dateLabel = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'te-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(now);

  const todayEntries = entries.filter((entry) => inRange(entry, today));

  let creditSalesPaise = 0;
  let cashSalesPaise = 0;
  let upiSalesPaise = 0;
  let receiptsPaise = 0;
  let expensesPaise = 0;
  let supplierPaymentsPaise = 0;

  for (const entry of todayEntries) {
    const delta = entry.reversalOf ? -entry.amountPaise : entry.amountPaise;
    if (entry.kind === 'sale') {
      creditSalesPaise += delta;
    } else if (entry.kind === 'cashSale') {
      if (entry.paymentMethod === 'upi') {
        upiSalesPaise += delta;
      } else {
        cashSalesPaise += delta;
      }
    } else if (entry.kind === 'receipt') {
      receiptsPaise += delta;
    } else if (entry.kind === 'expense') {
      expensesPaise += delta;
    } else if (entry.kind === 'payment') {
      supplierPaymentsPaise += delta;
    }
  }

  const totalSalesPaise = creditSalesPaise + cashSalesPaise + upiSalesPaise;

  const customerBalances = parties
    .filter((party) => party.type === 'customer')
    .map((party) => ({ party, balancePaise: balancePaise(entries, party.id) }));

  const supplierBalances = parties
    .filter((party) => party.type === 'supplier')
    .map((party) => ({ party, balancePaise: balancePaise(entries, party.id) }));

  const totalReceivablePaise = customerBalances.reduce(
    (sum, row) => sum + Math.max(0, row.balancePaise),
    0,
  );
  const totalPayablePaise = supplierBalances.reduce(
    (sum, row) => sum + Math.max(0, row.balancePaise),
    0,
  );

  const sortedDebtors = customerBalances
    .filter((row) => row.balancePaise > 0)
    .sort((a, b) => b.balancePaise - a.balancePaise);

  const topDebtor = sortedDebtors[0] ?? null;

  const topDebtorDisplay = topDebtor
    ? `${topDebtor.party.name} (${formatRupees(topDebtor.balancePaise, language)})`
    : hi
      ? 'कोई बाकी नहीं'
      : 'బకాయిలు లేవు';

  const displaySummary = hi
    ? `आज की कुल बिक्री ${formatRupees(totalSalesPaise, language)}। नकद ${formatRupees(cashSalesPaise, language)}, UPI ${formatRupees(upiSalesPaise, language)}, उधार ${formatRupees(creditSalesPaise, language)}। वसूली ${formatRupees(receiptsPaise, language)}, खर्च ${formatRupees(expensesPaise, language)}। सबसे ज़्यादा बाकी: ${topDebtorDisplay}।`
    : `ఈరోజు మొత్తం అమ్మకాలు ${formatRupees(totalSalesPaise, language)}. నగదు ${formatRupees(cashSalesPaise, language)}, UPI ${formatRupees(upiSalesPaise, language)}, అప్పు ${formatRupees(creditSalesPaise, language)}. వసూళ్లు ${formatRupees(receiptsPaise, language)}, ఖర్చులు ${formatRupees(expensesPaise, language)}. అత్యధిక బకాయి: ${topDebtorDisplay}.`;

  const topDebtorSpoken = topDebtor
    ? hi
      ? `सबसे ज़्यादा बाकी ${topDebtor.party.name} का ${formatRupeesSpoken(topDebtor.balancePaise, language)} है।`
      : `అత్యధిక బకాయి ${topDebtor.party.name} గారి వద్ద ${formatRupeesSpoken(topDebtor.balancePaise, language)} ఉంది.`
    : hi
      ? 'अभी किसी ग्राहक पर उधार बाकी नहीं है।'
      : 'ప్రస్తుతం ఏ కస్టమర్‌పైనా బకాయి లేదు.';

  const spokenSummary = hi
    ? `नमस्ते! आज के हिसाब का सार सुनिए। कुल बिक्री ${formatRupeesSpoken(totalSalesPaise, language)} हुई। इसमें नकद ${formatRupeesSpoken(cashSalesPaise, language)}, यूपीआई ${formatRupeesSpoken(upiSalesPaise, language)}, और उधार ${formatRupeesSpoken(creditSalesPaise, language)} है। ग्राहकों से ${formatRupeesSpoken(receiptsPaise, language)} मिले और दुकान का खर्च ${formatRupeesSpoken(expensesPaise, language)} रहा। ${topDebtorSpoken}`
    : `నమస్కారం! ఈరోజు లెక్క సారాంశం వినండి. మొత్తం అమ్మకాలు ${formatRupeesSpoken(totalSalesPaise, language)}. ఇందులో నగదు ${formatRupeesSpoken(cashSalesPaise, language)}, యూపీఐ ${formatRupeesSpoken(upiSalesPaise, language)}, అప్పు ${formatRupeesSpoken(creditSalesPaise, language)}. వసూళ్లు ${formatRupeesSpoken(receiptsPaise, language)}, ఖర్చులు ${formatRupeesSpoken(expensesPaise, language)}. ${topDebtorSpoken}`;

  return {
    dateLabel,
    totalSalesPaise,
    creditSalesPaise,
    cashSalesPaise,
    upiSalesPaise,
    receiptsPaise,
    expensesPaise,
    supplierPaymentsPaise,
    totalReceivablePaise,
    totalPayablePaise,
    entryCount: todayEntries.length,
    topDebtor,
    displaySummary,
    spokenSummary,
  };
}

export function buildPaymentReminderMessage(
  party: Party,
  duePaise: number,
  language: LanguageCode,
  shopName?: string,
): { display: string; spoken: string } {
  const safeDue = Math.max(0, duePaise);
  const amt = formatRupees(safeDue, language);
  const spokenAmt = formatRupeesSpoken(safeDue, language);
  const shop = shopName?.trim();

  if (language === 'hi-IN') {
    const fromClause = shop ? `${shop} की तरफ से ` : '';
    const display = `नमस्ते ${party.name} जी 🙏\n${fromClause}विनम्र निवेदन है कि आपका ${amt} का हिसाब बाकी है। सुविधा के अनुसार नकद या UPI से भुगतान कर दीजिएगा। धन्यवाद!`;
    const spoken = `नमस्ते ${party.name} जी। ${fromClause}एक छोटा सा विनम्र संदेश है। आपका ${spokenAmt} का हिसाब बाकी है। जब भी सुविधा हो, नकद या यूपीआई से भेज दीजिएगा। बहुत धन्यवाद!`;
    return { display, spoken };
  }

  const fromClause = shop ? `${shop} నుండి ` : '';
  const display = `నమస్కారం ${party.name} గారు 🙏\n${fromClause}చిన్న మనవి — మీ ఖాతాలో ${amt} బకాయి ఉంది. మీకు వీలైనప్పుడు నగదు లేదా UPI ద్వారా చెల్లించగలరు. ధన్యవాదాలు!`;
  const spoken = `నమస్కారం ${party.name} గారు. ${fromClause}చిన్న మనవి. మీ ఖాతాలో ${spokenAmt} బకాయి ఉంది. మీకు వీలైనప్పుడు నగదు లేదా యూపీఐ ద్వారా పంపగలరు. ధన్యవాదాలు!`;
  return { display, spoken };
}

export function resolveBusinessQuery(
  intent: BusinessQueryIntent,
  parties: readonly Party[],
  entries: readonly LedgerEntry[],
  language: LanguageCode,
  now = new Date(),
): BusinessQueryAnswer {
  const hi = language === 'hi-IN';

  if (intent.requiresClarification || intent.type === 'unknown') {
    const fallback = hi
      ? 'कृपया सवाल थोड़ा साफ पूछें — जैसे "आज की बिक्री कितनी है?" या "रमेश का कितना बाकी है?"'
      : 'దయచేసి ప్రశ్న స్పష్టంగా అడగండి — ఉదాహరణకు "ఈరోజు అమ్మకాలు ఎంత?" లేదా "రమేష్ బకాయి ఎంత?"';
    const text = intent.clarificationQuestion || fallback;
    return {
      status: intent.type === 'unknown' ? 'unknown' : 'clarification',
      text,
      spokenText: text,
    };
  }

  if (
    intent.type === 'customer_balance' ||
    intent.type === 'supplier_balance' ||
    intent.type === 'customer_last_payment'
  ) {
    const expectedType =
      intent.type === 'supplier_balance' ? 'supplier' : 'customer';
    if (!intent.partyName) {
      const text =
        expectedType === 'supplier'
          ? hi
            ? 'किस सप्लायर का बाकी जानना चाहते हैं?'
            : 'ఏ సప్లయర్ బకాయి తెలుసుకోవాలి?'
          : hi
            ? 'किस ग्राहक का हिसाब जानना चाहते हैं?'
            : 'ఏ కస్టమర్ బకాయి తెలుసుకోవాలి?';
      return { status: 'clarification', text, spokenText: text };
    }
    const matches = matchParties(intent.partyName, parties, expectedType);
    if (!matches.length) {
      const text = hi
        ? `"${intent.partyName}" नाम से कोई ${expectedType === 'supplier' ? 'सप्लायर' : 'ग्राहक'} नहीं मिला।`
        : `"${intent.partyName}" పేరుతో ఏ ${expectedType === 'supplier' ? 'సప్లయర్' : 'కస్టమర్'} కనిపించలేదు.`;
      return { status: 'not_found', text, spokenText: text };
    }
    if (matches.length > 1) {
      const names = matches.slice(0, 3).map((m) => m.name).join(', ');
      const text = hi
        ? `कई नाम मिले: ${names}। कृपया एक चुनें।`
        : `ఒకటికంటే ఎక్కువ పేర్లు కనిపించాయి: ${names}. దయచేసి ఒకరిని ఎంచుకోండి.`;
      return {
        status: 'choose_party',
        text,
        spokenText: text,
        candidates: matches,
      };
    }

    const party = matches[0];
    if (intent.type === 'customer_last_payment') {
      const last = entries
        .filter(
          (entry) =>
            entry.partyId === party.id &&
            entry.kind === 'receipt' &&
            !entry.reversalOf,
        )
        .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))[0];
      if (!last) {
        const text = hi
          ? `${party.name} से अभी तक कोई भुगतान दर्ज नहीं है।`
          : `${party.name} గారి నుండి ఇప్పటివరకు ఎలాంటి చెల్లింపు నమోదు కాలేదు.`;
        return { status: 'answered', text, spokenText: text };
      }
      const dateStr = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'te-IN', {
        dateStyle: 'medium',
      }).format(new Date(last.occurredAt));
      const amt = formatRupees(last.amountPaise, language);
      const spokenAmt = formatRupeesSpoken(last.amountPaise, language);
      return {
        status: 'answered',
        highlightValue: amt,
        text: hi
          ? `${party.name} का आखिरी भुगतान ${dateStr} को ${amt} का था।`
          : `${party.name} గారి చివరి చెల్లింపు ${dateStr}న ${amt}.`,
        spokenText: hi
          ? `${party.name} जी का आखिरी भुगतान ${dateStr} को ${spokenAmt} का था।`
          : `${party.name} గారి చివరి చెల్లింపు ${dateStr}న ${spokenAmt}.`,
      };
    }

    const bal = balancePaise(entries, party.id);
    const amt = formatRupees(Math.abs(bal), language);
    const spokenAmt = formatRupeesSpoken(Math.abs(bal), language);

    if (bal === 0) {
      const text = hi
        ? `${party.name} का हिसाब बराबर है (₹0 बाकी)।`
        : `${party.name} గారి ఖాతా క్లియర్‌గా ఉంది (₹0 బకాయి).`;
      return { status: 'answered', highlightValue: '₹0', text, spokenText: text };
    }

    if (expectedType === 'customer') {
      return {
        status: 'answered',
        highlightValue: formatRupees(bal, language),
        text:
          bal > 0
            ? hi
              ? `${party.name} पर ${amt} उधार बाकी है।`
              : `${party.name} గారి వద్ద ${amt} బకాయి రావాలి.`
            : hi
              ? `${party.name} का ${amt} एडवांस जमा है।`
              : `${party.name} గారి అడ్వాన్స్ ${amt} ఉంది.`,
        spokenText:
          bal > 0
            ? hi
              ? `${party.name} जी पर ${spokenAmt} बाकी है।`
              : `${party.name} గారి వద్ద ${spokenAmt} బకాయి రావాలి.`
            : hi
              ? `${party.name} जी का ${spokenAmt} एडवांस जमा है।`
              : `${party.name} గారి వద్ద ${spokenAmt} అడ్వాన్స్ ఉంది.`,
      };
    }

    return {
      status: 'answered',
      highlightValue: formatRupees(bal, language),
      text:
        bal > 0
          ? hi
            ? `${party.name} को ${amt} देना बाकी है।`
            : `${party.name} గారికి ${amt} చెల్లించాలి.`
          : hi
            ? `${party.name} से ${amt} एडवांस मिलना है।`
            : `${party.name} గారి వద్ద ${amt} అడ్వాన్స్ ఉంది.`,
      spokenText:
        bal > 0
          ? hi
            ? `${party.name} को ${spokenAmt} देना बाकी है।`
            : `${party.name} గారికి ${spokenAmt} చెల్లించాలి.`
          : hi
            ? `${party.name} के पास ${spokenAmt} एडवांस है।`
            : `${party.name} వద్ద ${spokenAmt} అడ్వాన్స్ ఉంది.`,
    };
  }

  if (intent.type === 'top_debtors') {
    const debtors = parties
      .filter((p) => p.type === 'customer')
      .map((party) => ({ party, bal: balancePaise(entries, party.id) }))
      .filter((row) => row.bal > 0)
      .sort((a, b) => b.bal - a.bal)
      .slice(0, 5);
    if (!debtors.length) {
      const text = hi
        ? 'अभी किसी ग्राहक पर उधार बाकी नहीं है।'
        : 'ప్రస్తుతం ఏ కస్టమర్‌పైనా బకాయి లేదు.';
      return { status: 'answered', highlightValue: '₹0', text, spokenText: text };
    }
    const listText = debtors
      .map((row) => `${row.party.name}: ${formatRupees(row.bal, language)}`)
      .join(' · ');
    const spokenList = debtors
      .slice(0, 3)
      .map((row) => `${row.party.name} ${formatRupeesSpoken(row.bal, language)}`)
      .join(', ');
    return {
      status: 'answered',
      highlightValue: formatRupees(debtors[0].bal, language),
      text: hi ? `सबसे ज़्यादा बाकी वाले ग्राहक — ${listText}` : `అత్యధిక బకాయిలు ఉన్నవారు — ${listText}`,
      spokenText: hi
        ? `सबसे ज़्यादा बाकी वाले ग्राहक हैं: ${spokenList}।`
        : `అత్యధిక బకాయిలు ఉన్నవారు: ${spokenList}.`,
    };
  }

  if (
    intent.type === 'daily_sales' ||
    intent.type === 'date_sales' ||
    intent.type === 'monthly_sales'
  ) {
    const effectiveIntent: BusinessQueryIntent =
      intent.period === 'unspecified'
        ? {
            ...intent,
            period: intent.type === 'monthly_sales' ? 'current_month' : 'today',
          }
        : intent;
    const range = resolveDateRange(effectiveIntent, now, language);
    if (!range) {
      const text = hi
        ? 'कृपया सही तारीख बताएं।'
        : 'దయచేసి సరైన తేదీ చెప్పండి.';
      return { status: 'clarification', text, spokenText: text };
    }
    const total = signedTotal(entries, ['sale', 'cashSale'], range);
    const amt = formatRupees(Math.max(0, total), language);
    const spokenAmt = formatRupeesSpoken(Math.max(0, total), language);
    return {
      status: 'answered',
      highlightValue: amt,
      text: hi
        ? `${range.label} की कुल बिक्री ${amt} है।`
        : `${range.label} మొత్తం అమ్మకాలు ${amt}.`,
      spokenText: hi
        ? `${range.label} की कुल बिक्री ${spokenAmt} है।`
        : `${range.label} మొత్తం అమ్మకాలు ${spokenAmt}.`,
    };
  }

  if (intent.type === 'daily_cash_sales') {
    const effectiveIntent: BusinessQueryIntent =
      intent.period === 'unspecified' ? { ...intent, period: 'today' } : intent;
    const range = resolveDateRange(effectiveIntent, now, language);
    if (!range) {
      const text = hi
        ? 'कृपया तारीख बताएं।'
        : 'దయచేసి తేదీ చెప్పండి.';
      return { status: 'clarification', text, spokenText: text };
    }
    const total = entries.reduce((sum, entry) => {
      if (
        entry.kind !== 'cashSale' ||
        entry.paymentMethod === 'upi' ||
        !inRange(entry, range)
      ) {
        return sum;
      }
      return sum + (entry.reversalOf ? -entry.amountPaise : entry.amountPaise);
    }, 0);
    const amt = formatRupees(Math.max(0, total), language);
    const spokenAmt = formatRupeesSpoken(Math.max(0, total), language);
    return {
      status: 'answered',
      highlightValue: amt,
      text: hi
        ? `${range.label} की नकद बिक्री ${amt} है।`
        : `${range.label} నగదు అమ్మకాలు ${amt}.`,
      spokenText: hi
        ? `${range.label} की नकद बिक्री ${spokenAmt} है।`
        : `${range.label} నగదు అమ్మకాలు ${spokenAmt}.`,
    };
  }

  if (intent.type === 'daily_expenses' || intent.type === 'monthly_expenses') {
    const effectiveIntent: BusinessQueryIntent =
      intent.period === 'unspecified'
        ? {
            ...intent,
            period:
              intent.type === 'monthly_expenses' ? 'current_month' : 'today',
          }
        : intent;
    const range = resolveDateRange(effectiveIntent, now, language);
    if (!range) {
      const text = hi
        ? 'कृपया तारीख बताएं।'
        : 'దయచేసి తేదీ చెప్పండి.';
      return { status: 'clarification', text, spokenText: text };
    }
    const total = signedTotal(entries, ['expense'], range);
    const amt = formatRupees(Math.max(0, total), language);
    const spokenAmt = formatRupeesSpoken(Math.max(0, total), language);
    return {
      status: 'answered',
      highlightValue: amt,
      text: hi
        ? `${range.label} का कुल खर्च ${amt} है।`
        : `${range.label} మొత్తం ఖర్చులు ${amt}.`,
      spokenText: hi
        ? `${range.label} का कुल खर्च ${spokenAmt} है।`
        : `${range.label} మొత్తం ఖర్చులు ${spokenAmt}.`,
    };
  }

  const fallback = hi
    ? 'यह सवाल अभी समर्थित नहीं है।'
    : 'ఈ ప్రశ్నకు ప్రస్తుతం సమాధానం అందుబాటులో లేదు.';
  return { status: 'unknown', text: fallback, spokenText: fallback };
}
