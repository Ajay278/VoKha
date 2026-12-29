import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  Database,
  HelpCircle,
  Home,
  Menu,
  MessageCircle,
  Mic,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DayCloseCard } from './components/DayCloseCard';
import { PartiesPanel } from './components/PartiesPanel';
import { OfflineBanner, PWAInstallButton } from './components/PWAControls';
import { QueriesPanel } from './components/QueriesPanel';
import { ReminderSheet } from './components/ReminderSheet';
import { ScanBillPanel } from './components/ScanBillPanel';
import { ShopShutterSplash } from './components/ShopShutterSplash';
import { VoicePanel } from './components/VoicePanel';
import { COPY } from './domain/i18n';
import {
  balancePaise,
  formatRupees,
  type EntryKind,
  type LanguageCode,
  type LedgerEntry,
  type Party,
  type PartyType,
  type PaymentMethod,
} from './domain/ledger';
import { computeDayCloseSummary } from './domain/queries';
import { useSpeechPlayer } from './hooks/useSpeechPlayer';
import {
  clearAllLedgerData,
  loadSnapshot,
  reverseLedgerEntry,
  saveLedgerEntry,
  saveParty,
  seedSampleShop,
} from './services/database';
import { fetchVoiceHealth } from './services/voiceClient';

type ViewTab = 'home' | 'parties' | 'voice' | 'scan' | 'queries';

const LANG_STORAGE_KEY = 'voice_khata_lang';
const MUTE_STORAGE_KEY = 'voice_khata_muted';
const SEEDED_STORAGE_KEY = 'voice_khata_seeded';
const BOOST_NAMES_STORAGE_KEY = 'voice_khata_boost_names';

let shutterPlayedThisLaunch = false;

function readInitialBoostNames(): boolean {
  try {
    return window.localStorage.getItem(BOOST_NAMES_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function readInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'hi-IN' ? 'hi-IN' : 'te-IN';
  } catch {
    return 'te-IN';
  }
}

function readInitialMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>(readInitialLanguage);
  const [muted, setMuted] = useState<boolean>(readInitialMuted);
  const [boostNames, setBoostNames] = useState<boolean>(readInitialBoostNames);
  const [tab, setTab] = useState<ViewTab>('home');
  const [parties, setParties] = useState<Party[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [voiceConfigured, setVoiceConfigured] = useState<boolean | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [reminderTarget, setReminderTarget] = useState<{
    party: Party;
    duePaise: number;
  } | null>(null);
  const [showShutterSplash, setShowShutterSplash] = useState<boolean>(
    () => !shutterPlayedThisLaunch,
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleShutterComplete = useCallback(() => {
    shutterPlayedThisLaunch = true;
    setShowShutterSplash(false);
  }, []);

  const copy = COPY[language];
  const speech = useSpeechPlayer(muted);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const refreshLedger = useCallback(async () => {
    const snap = await loadSnapshot();
    setParties(snap.parties);
    setEntries(snap.entries);
    return snap;
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'hi-IN' ? 'hi' : 'te';
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage quota errors
    }
  }, [language]);

  useEffect(() => {
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
    } catch {
      // Ignore storage quota errors
    }
    if (muted) speech.stop();
  }, [muted]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOOST_NAMES_STORAGE_KEY, String(boostNames));
    } catch {
      // Ignore storage quota errors
    }
  }, [boostNames]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const snap = await refreshLedger();
      let alreadySeeded = false;
      try {
        alreadySeeded = window.localStorage.getItem(SEEDED_STORAGE_KEY) === 'true';
      } catch {
        // Ignore storage errors
      }
      if (!alreadySeeded && snap.parties.length === 0 && snap.entries.length === 0) {
        await seedSampleShop(readInitialLanguage());
        try {
          window.localStorage.setItem(SEEDED_STORAGE_KEY, 'true');
        } catch {
          // Ignore storage errors
        }
        await refreshLedger();
      }
      const health = await fetchVoiceHealth();
      if (!active) return;
      setVoiceConfigured(health?.voiceConfigured ?? false);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshLedger]);

  const summary = useMemo(
    () => computeDayCloseSummary(parties, entries, language),
    [parties, entries, language],
  );

  const partyById = useMemo(
    () => new Map(parties.map((p) => [p.id, p])),
    [parties],
  );

  const recentEntries = useMemo(
    () => entries.slice(0, 8),
    [entries],
  );

  const topDebtors = useMemo(
    () =>
      parties
        .filter((p) => p.type === 'customer')
        .map((party) => ({ party, due: balancePaise(entries, party.id) }))
        .filter((row) => row.due > 0)
        .sort((a, b) => b.due - a.due)
        .slice(0, 4),
    [parties, entries],
  );

  const handleLoadSample = async () => {
    await seedSampleShop(language);
    try {
      window.localStorage.setItem(SEEDED_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    await refreshLedger();
    showToast(copy.home.sampleLoaded);
  };

  const handleClearData = async () => {
    await clearAllLedgerData();
    try {
      window.localStorage.setItem(SEEDED_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    await refreshLedger();
    setConfirmClear(false);
    showToast(copy.home.sampleCleared);
  };

  const handleAddParty = async (input: {
    name: string;
    altName?: string;
    type: PartyType;
    phone?: string;
    preferredLanguage: LanguageCode;
  }) => {
    const created = await saveParty(input);
    await refreshLedger();
    showToast(copy.parties.partyAdded);
    return created;
  };

  const handleAddEntry = async (input: {
    partyId: string;
    kind: EntryKind;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => {
    await saveLedgerEntry(input);
    await refreshLedger();
    showToast(copy.parties.entrySaved);
  };

  const handleReverseEntry = async (entryId: string) => {
    await reverseLedgerEntry(entryId, language);
    await refreshLedger();
    showToast(copy.parties.entryReversed);
  };

  const handleVoiceConfirmSave = async (input: {
    kind: EntryKind;
    amountPaise: number;
    paymentMethod: PaymentMethod;
    note: string;
    partyId?: string;
    newPartyName?: string;
    occurredAt: string;
    idempotencyKey: string;
  }): Promise<Party | null> => {
    const needsParty =
      input.kind === 'sale' ||
      input.kind === 'receipt' ||
      input.kind === 'purchase' ||
      input.kind === 'payment';

    let targetParty: Party | null = null;
    if (needsParty) {
      if (input.partyId) {
        targetParty = partyById.get(input.partyId) ?? null;
      }
      if (!targetParty && input.newPartyName) {
        targetParty = await saveParty({
          name: input.newPartyName,
          type:
            input.kind === 'purchase' || input.kind === 'payment'
              ? 'supplier'
              : 'customer',
          preferredLanguage: language,
        });
      }
    }

    await saveLedgerEntry({
      id: input.idempotencyKey,
      partyId: targetParty?.id,
      kind: input.kind,
      amountPaise: input.amountPaise,
      paymentMethod: input.paymentMethod,
      note: input.note,
      occurredAt: input.occurredAt,
    });

    await refreshLedger();
    showToast(copy.voice.savedToast);
    return targetParty;
  };

  const handleSavePhone = async (partyId: string, phone: string) => {
    const existing = partyById.get(partyId);
    if (!existing) return;
    await saveParty({ ...existing, phone });
    await refreshLedger();
  };

  const handleSpeakWrapper = async (
    text: string,
    lang: LanguageCode,
    key: string,
  ) => {
    await speech.speak(text, lang, key);
  };

  const navItems: { id: ViewTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: copy.nav.home, icon: Home },
    { id: 'parties', label: copy.nav.parties, icon: Users },
    { id: 'voice', label: copy.nav.voice, icon: Mic },
    { id: 'scan', label: copy.nav.scan, icon: Camera },
    { id: 'queries', label: copy.nav.queries, icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Top Bar (strict 3-zone desktop contract; compact <= 56px mobile header with menu button) */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:h-16">
          {/* Zone 1: Menu toggle (mobile) + Single text wordmark */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? copy.actions.close : 'Menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink hover:bg-surface-subtle md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('home');
                setMobileMenuOpen(false);
              }}
              className="truncate text-base font-bold tracking-tight text-ledger sm:text-lg whitespace-nowrap"
            >
              {copy.brand}
            </button>
          </div>

          {/* Zone 2: Clean text nav links (desktop) */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`border-b-2 py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'border-ledger text-ledger'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTab('voice');
                setMobileMenuOpen(false);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-ledger px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-ledger-hover whitespace-nowrap shrink-0 sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <Mic className="h-4 w-4 shrink-0" />
              <span>{copy.actions.recordVoice}</span>
            </button>
          </div>
        </div>

        {/* Mobile Top Navigation Menu Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Top Menu"
            className="border-t border-hairline bg-surface px-3 py-2 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-ledger-soft text-ledger'
                        : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <OfflineBanner copy={copy} />

      {/* Workspace utility strip (language toggle, audio mute, install, sample controls) */}
      <div className="border-b border-hairline/70 bg-canvas">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex rounded-lg bg-surface-subtle p-1"
            >
              {(['te-IN', 'hi-IN'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    speech.stop();
                    setLanguage(lang);
                  }}
                  className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    language === lang
                      ? 'bg-surface text-ledger shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {copy.langLabels[lang]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink whitespace-nowrap"
              aria-label={muted ? copy.actions.unmute : copy.actions.mute}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-due" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-ledger" />
              )}
              <span className="hidden sm:inline">
                {muted ? copy.actions.unmute : copy.actions.mute}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton copy={copy} />
            {parties.length === 0 ? (
              <button
                type="button"
                onClick={() => void handleLoadSample()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-ledger/25 bg-ledger-soft px-3 text-xs font-semibold text-ledger hover:bg-ledger/15 whitespace-nowrap"
              >
                <Database className="h-3.5 w-3.5" />
                <span>{copy.actions.loadSample}</span>
              </button>
            ) : !confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-xs font-medium text-ink-muted hover:text-due whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{copy.actions.clearDemo}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleClearData()}
                  className="min-h-[36px] rounded-lg bg-due px-3 text-xs font-semibold text-white whitespace-nowrap"
                >
                  {copy.actions.clearDemo}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] rounded-lg border border-hairline bg-surface px-3 text-xs font-medium text-ink-muted whitespace-nowrap"
                >
                  {copy.actions.cancel}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-10">
        {loading ? (
          <div className="py-20 text-center text-sm text-ink-muted">...</div>
        ) : tab === 'home' ? (
          <div className="space-y-6">
            {/* Hero Summary Split / Empty Onboarding */}
            {parties.length === 0 && entries.length === 0 ? (
              <section className="rounded-2xl border border-hairline bg-surface p-6 sm:p-8">
                <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                  <div className="max-w-xl">
                    <p className="text-xs font-medium text-ink-muted">
                      {copy.tagline}
                    </p>
                    <h1
                      className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl"
                      style={{ textWrap: 'balance' }}
                    >
                      {copy.home.emptyTitle}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {copy.home.emptySubtitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleLoadSample()}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-ledger px-5 py-3 text-sm font-semibold text-white hover:bg-ledger-hover whitespace-nowrap"
                    >
                      <Database className="h-4 w-4" />
                      <span>{copy.actions.loadSample}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('parties')}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-hairline bg-canvas px-5 py-3 text-sm font-semibold text-ink hover:bg-surface-subtle whitespace-nowrap"
                    >
                      <BookOpen className="h-4 w-4 text-ledger" />
                      <span>{copy.actions.addParty}</span>
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                  <span className="text-xs font-medium text-ink-muted">
                    {copy.home.todaySales}
                  </span>
                  <p className="mt-2 font-mono text-2xl font-semibold text-ledger tabular-nums sm:text-3xl">
                    {formatRupees(summary.totalSalesPaise, language)}
                  </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                  <span className="text-xs font-medium text-ink-muted">
                    {copy.home.receivable}
                  </span>
                  <p className="mt-2 font-mono text-2xl font-semibold text-udhar tabular-nums sm:text-3xl">
                    {formatRupees(summary.totalReceivablePaise, language)}
                  </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                  <span className="text-xs font-medium text-ink-muted">
                    {copy.home.payable}
                  </span>
                  <p className="mt-2 font-mono text-2xl font-semibold text-due tabular-nums sm:text-3xl">
                    {formatRupees(summary.totalPayablePaise, language)}
                  </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                  <span className="text-xs font-medium text-ink-muted">
                    {copy.home.todayExpenses}
                  </span>
                  <p className="mt-2 font-mono text-2xl font-semibold text-ink tabular-nums sm:text-3xl">
                    {formatRupees(summary.expensesPaise, language)}
                  </p>
                </div>
              </section>
            )}

            {/* Day-Close Spoken Briefing */}
            <DayCloseCard
              summary={summary}
              language={language}
              copy={copy}
              speechState={speech.state}
              speechActiveKey={speech.activeKey}
              speechError={speech.error}
              onPlayBriefing={() =>
                void speech.speak(summary.spokenSummary, language, 'day-close', true)
              }
              onStopAudio={speech.stop}
              onOpenTopDebtorReminder={
                summary.topDebtor
                  ? () =>
                      setReminderTarget({
                        party: summary.topDebtor!.party,
                        duePaise: summary.topDebtor!.balancePaise,
                      })
                  : undefined
              }
            />

            {/* Lower Split: Pending Udhar Reminders + Recent Entries */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-5">
                <div className="flex items-baseline justify-between border-b border-hairline pb-3">
                  <h2 className="text-base font-semibold text-ink">
                    {copy.home.topDebtor}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('parties')}
                    className="text-xs font-semibold text-ledger hover:underline"
                  >
                    {copy.nav.parties}
                  </button>
                </div>

                {!topDebtors.length ? (
                  <p className="py-8 text-center text-sm text-ink-muted">
                    {copy.home.noPendingDue}
                  </p>
                ) : (
                  <div className="divide-y divide-hairline">
                    {topDebtors.map(({ party, due }) => (
                      <div
                        key={party.id}
                        className="flex items-center justify-between gap-3 py-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {party.name}
                          </p>
                          <p className="font-mono text-sm font-medium text-udhar tabular-nums">
                            {formatRupees(due, language)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReminderTarget({ party, duePaise: due })}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-udhar-soft px-3 py-2 text-xs font-semibold text-udhar hover:bg-udhar/15 whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>{copy.actions.sendReminder}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-7">
                <div className="flex items-baseline justify-between border-b border-hairline pb-3">
                  <h2 className="text-base font-semibold text-ink">
                    {copy.home.recentEntries}
                  </h2>
                  <span className="text-xs text-ink-muted">
                    {entries.length}
                  </span>
                </div>

                {!recentEntries.length ? (
                  <p className="py-8 text-center text-sm text-ink-muted">
                    {copy.home.noEntriesToday}
                  </p>
                ) : (
                  <div className="divide-y divide-hairline">
                    {recentEntries.map((entry) => {
                      const party = entry.partyId
                        ? partyById.get(entry.partyId)
                        : undefined;
                      const when = new Intl.DateTimeFormat(
                        language === 'hi-IN' ? 'hi-IN' : 'te-IN',
                        { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
                      ).format(new Date(entry.occurredAt));
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              {party ? party.name : copy.kinds[entry.kind]}
                              {party && (
                                <span className="ml-2 text-xs font-normal text-ink-muted">
                                  · {copy.kinds[entry.kind]}
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-ink-muted">
                              {when}
                              {entry.paymentMethod
                                ? ` · ${copy.methods[entry.paymentMethod]}`
                                : ''}
                              {entry.note ? ` · ${entry.note}` : ''}
                            </p>
                          </div>
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                              entry.kind === 'expense' || entry.kind === 'payment'
                                ? 'text-due'
                                : entry.kind === 'receipt' || entry.kind === 'cashSale'
                                  ? 'text-ledger'
                                  : 'text-ink'
                            }`}
                          >
                            {formatRupees(entry.amountPaise, language)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <p className="text-xs leading-relaxed text-ink-muted">
              {copy.home.privacyNote}
            </p>
          </div>
        ) : tab === 'parties' ? (
          <PartiesPanel
            language={language}
            copy={copy}
            parties={parties}
            entries={entries}
            onAddParty={handleAddParty}
            onAddEntry={handleAddEntry}
            onReverseEntry={handleReverseEntry}
            onOpenReminder={(party, duePaise) =>
              setReminderTarget({ party, duePaise })
            }
          />
        ) : tab === 'voice' ? (
          <VoicePanel
            language={language}
            copy={copy}
            parties={parties}
            voiceConfigured={voiceConfigured}
            boostNames={boostNames}
            onToggleBoostNames={setBoostNames}
            onConfirmSave={handleVoiceConfirmSave}
            onSpeakText={handleSpeakWrapper}
          />
        ) : tab === 'scan' ? (
          <ScanBillPanel
            language={language}
            copy={copy}
            parties={parties}
            voiceConfigured={voiceConfigured}
            onConfirmSave={handleVoiceConfirmSave}
          />
        ) : (
          <QueriesPanel
            language={language}
            copy={copy}
            parties={parties}
            entries={entries}
            voiceConfigured={voiceConfigured}
            boostNames={boostNames}
            onToggleBoostNames={setBoostNames}
            speechState={speech.state}
            speechActiveKey={speech.activeKey}
            onSpeakText={handleSpeakWrapper}
            onStopAudio={speech.stop}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-hairline bg-surface/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-ledger' : 'text-ink-muted'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Udhar Reminder Sheet */}
      {reminderTarget && (
        <ReminderSheet
          party={reminderTarget.party}
          duePaise={reminderTarget.duePaise}
          activeLanguage={language}
          copy={copy}
          speechState={speech.state}
          speechActiveKey={speech.activeKey}
          speechError={speech.error}
          onSynthesize={speech.synthesizeOnly}
          onPlayUrl={speech.playBlobUrl}
          onStopAudio={speech.stop}
          onSavePhone={handleSavePhone}
          onClose={() => setReminderTarget(null)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-ink px-4 py-2.5 text-center text-xs font-semibold leading-snug text-white shadow-lg md:bottom-6"
        >
          {toast}
        </div>
      )}

      {/* Animated Shop Shutter Opening Experience (fresh launch only) */}
      {showShutterSplash && (
        <ShopShutterSplash
          language={language}
          muted={muted}
          onToggleMute={() => setMuted((prev) => !prev)}
          onComplete={handleShutterComplete}
        />
      )}
    </div>
  );
}
