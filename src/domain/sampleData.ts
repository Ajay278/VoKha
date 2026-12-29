import type { LanguageCode, LedgerEntry, Party } from './ledger';

export function buildSampleShopData(language: LanguageCode): {
  parties: Party[];
  entries: LedgerEntry[];
} {
  const hi = language === 'hi-IN';
  const now = new Date();
  const hoursAgo = (hours: number) =>
    new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();
  const daysAgo = (days: number, hour = 11) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };

  const parties: Party[] = [
    {
      id: 'demo-cust-ramesh',
      name: hi ? 'रमेश' : 'రమేష్',
      altName: hi ? 'Ramesh / రమేష్' : 'Ramesh / रमेश',
      type: 'customer',
      phone: '9848011223',
      preferredLanguage: hi ? 'hi-IN' : 'te-IN',
      createdAt: daysAgo(12),
    },
    {
      id: 'demo-cust-suresh',
      name: hi ? 'सुरेश शर्मा' : 'సురేష్',
      altName: hi ? 'Suresh / సురేష్' : 'Suresh / सुरेश',
      type: 'customer',
      phone: '9848022334',
      preferredLanguage: 'te-IN',
      createdAt: daysAgo(10),
    },
    {
      id: 'demo-cust-lakshmi',
      name: hi ? 'लक्ष्मी देवी' : 'లక్ష్మి దేవి',
      altName: hi ? 'Lakshmi / లక్ష్మి' : 'Lakshmi / लक्ष्मी',
      type: 'customer',
      phone: '9848033445',
      preferredLanguage: 'hi-IN',
      createdAt: daysAgo(8),
    },
    {
      id: 'demo-sup-balaji',
      name: hi ? 'बालाजी ट्रेडर्स' : 'బాలాజీ ట్రేడర్స్',
      altName: 'Balaji Traders',
      type: 'supplier',
      phone: '9000012345',
      preferredLanguage: language,
      createdAt: daysAgo(20),
    },
    {
      id: 'demo-sup-kaveri',
      name: hi ? 'कावेरी होलसेल' : 'కావేరి హోల్‌సేల్',
      altName: 'Kaveri Wholesale',
      type: 'supplier',
      phone: '9000054321',
      preferredLanguage: language,
      createdAt: daysAgo(15),
    },
  ];

  const entries: LedgerEntry[] = [
    // Ramesh: owes ₹1,450 total
    {
      id: 'demo-e-1',
      partyId: 'demo-cust-ramesh',
      kind: 'sale',
      amountPaise: 120000,
      paymentMethod: 'credit',
      occurredAt: daysAgo(5, 10),
      note: hi ? 'चावल 10 किलो, तेल, दाल' : 'బియ్యం 10 కిలోలు, నూనె, పప్పు',
    },
    {
      id: 'demo-e-2',
      partyId: 'demo-cust-ramesh',
      kind: 'receipt',
      amountPaise: 40000,
      paymentMethod: 'upi',
      occurredAt: daysAgo(3, 18),
      note: hi ? 'UPI भुगतान' : 'UPI చెల్లింపు',
    },
    {
      id: 'demo-e-3',
      partyId: 'demo-cust-ramesh',
      kind: 'sale',
      amountPaise: 65000,
      paymentMethod: 'credit',
      occurredAt: hoursAgo(2),
      note: hi ? 'चीनी, चाय पत्ती, आटा' : 'చక్కెర, టీపొడి, గోధుమ పిండి',
    },
    // Suresh: owes ₹500
    {
      id: 'demo-e-4',
      partyId: 'demo-cust-suresh',
      kind: 'sale',
      amountPaise: 90000,
      paymentMethod: 'credit',
      occurredAt: daysAgo(4, 16),
      note: hi ? 'मासिक किराना' : 'నెలవారీ సరుకులు',
    },
    {
      id: 'demo-e-5',
      partyId: 'demo-cust-suresh',
      kind: 'receipt',
      amountPaise: 40000,
      paymentMethod: 'cash',
      occurredAt: hoursAgo(1),
      note: hi ? 'नकद वसूली' : 'నగదు వసూలు',
    },
    // Lakshmi Devi: owes ₹820
    {
      id: 'demo-e-6',
      partyId: 'demo-cust-lakshmi',
      kind: 'sale',
      amountPaise: 82000,
      paymentMethod: 'credit',
      occurredAt: daysAgo(2, 13),
      note: hi ? 'दूध, बिस्कुट, मसाले' : 'పాలు, బిస్కెట్లు, మసాలాలు',
    },
    // Today cash & UPI sales
    {
      id: 'demo-e-7',
      kind: 'cashSale',
      amountPaise: 145000,
      paymentMethod: 'cash',
      occurredAt: hoursAgo(3),
      note: hi ? 'सुबह की नकद बिक्री' : 'ఉదయం నగదు అమ్మకాలు',
    },
    {
      id: 'demo-e-8',
      kind: 'cashSale',
      amountPaise: 98000,
      paymentMethod: 'upi',
      occurredAt: hoursAgo(1.5),
      note: hi ? 'UPI काउंटर बिक्री' : 'UPI కౌంటర్ అమ్మకాలు',
    },
    // Today shop expense
    {
      id: 'demo-e-9',
      kind: 'expense',
      amountPaise: 24000,
      paymentMethod: 'cash',
      occurredAt: hoursAgo(0.8),
      note: hi ? 'चाय और ऑटो भाड़ा' : 'టీ మరియు ఆటో ఖర్చు',
    },
    // Earlier this month expense
    {
      id: 'demo-e-10',
      kind: 'expense',
      amountPaise: 85000,
      paymentMethod: 'upi',
      occurredAt: daysAgo(6, 12),
      note: hi ? 'बिजली बिल' : 'కరెంట్ బిల్లు',
    },
    // Suppliers: owe Balaji ₹3,200, Kaveri ₹1,800
    {
      id: 'demo-e-11',
      partyId: 'demo-sup-balaji',
      kind: 'purchase',
      amountPaise: 520000,
      paymentMethod: 'credit',
      occurredAt: daysAgo(7, 9),
      note: hi ? 'तेल और चावल बोरी' : 'నూనె మరియు బియ్యం బస్తాలు',
    },
    {
      id: 'demo-e-12',
      partyId: 'demo-sup-balaji',
      kind: 'payment',
      amountPaise: 200000,
      paymentMethod: 'bank',
      occurredAt: daysAgo(2, 15),
      note: hi ? 'बैंक ट्रांसफर' : 'బ్యాంక్ ట్రాన్స్‌ఫర్',
    },
    {
      id: 'demo-e-13',
      partyId: 'demo-sup-kaveri',
      kind: 'purchase',
      amountPaise: 180000,
      paymentMethod: 'credit',
      occurredAt: daysAgo(3, 10),
      note: hi ? 'साबुन और पैकेट स्टॉक' : 'సబ్బులు మరియు ప్యాకెట్ స్టాక్',
    },
  ];

  return { parties, entries };
}
