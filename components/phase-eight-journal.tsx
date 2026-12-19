'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Download, Flame, Heart, LockKeyhole, Save } from 'lucide-react';
import { BHAKTI_JOURNAL_STORAGE_KEY, getJournalStats, makeJournalEntry, sanitizeJournal } from '@/lib/bhakti-journal.js';

type Language = 'en' | 'hi' | 'gu';
type Journal = Record<string, { completed: boolean; reflection: string; updatedAt: string | null }>; 

const copy = {
  en: { kicker: 'A GENTLE DAILY PRACTICE', title: 'Daily Bhakti Calendar', intro: 'Mark a day when you spend a moment in naam smaran, prayer or seva. Small steps, offered with love.', done: 'I completed today’s remembrance', undo: 'Undo today’s completion', reflection: 'A private note for today (optional)', placeholder: 'What would you like to remember from today?', save: 'Save reflection', days: 'Days completed', streak: 'Current streak', last: 'Your recent days', complete: 'Completed', missed: 'Not marked', privacy: 'Your journal stays on this device. It is not uploaded or shared.', export: 'Export my journal', saved: 'Saved on this device.', today: 'Today', empty: 'No reflection yet.' },
  hi: { kicker: 'एक सरल दैनिक अभ्यास', title: 'दैनिक भक्ति कैलेंडर', intro: 'जिस दिन आप नाम-स्मरण, प्रार्थना या सेवा के लिए थोड़ा समय निकालें, उसे चिह्नित करें। प्रेम से उठाया गया छोटा कदम भी सुंदर है।', done: 'आज का स्मरण पूरा किया', undo: 'आज की पूर्णता हटाएँ', reflection: 'आज की निजी टिप्पणी (वैकल्पिक)', placeholder: 'आज की कौन-सी बात याद रखना चाहेंगे?', save: 'टिप्पणी सुरक्षित करें', days: 'पूरे किए दिन', streak: 'वर्तमान क्रम', last: 'हाल के दिन', complete: 'पूरा', missed: 'चिह्नित नहीं', privacy: 'आपकी डायरी इसी डिवाइस पर रहती है। इसे अपलोड या साझा नहीं किया जाता।', export: 'मेरी डायरी निर्यात करें', saved: 'इस डिवाइस पर सुरक्षित।', today: 'आज', empty: 'अभी कोई टिप्पणी नहीं।' },
  gu: { kicker: 'એક સરળ દૈનિક અભ્યાસ', title: 'દૈનિક ભક્તિ કેલેન્ડર', intro: 'જે દિવસે તમે નામસ્મરણ, પ્રાર્થના અથવા સેવા માટે થોડો સમય કાઢો તે દિવસ નોંધો. પ્રેમથી ભરેલું નાનું પગલું પણ સુંદર છે.', done: 'આજનું સ્મરણ પૂર્ણ કર્યું', undo: 'આજની પૂર્ણતાની નોંધ દૂર કરો', reflection: 'આજની અંગત નોંધ (વૈકલ્પિક)', placeholder: 'આજની કઈ વાત યાદ રાખવા માંગો છો?', save: 'નોંધ સેવ કરો', days: 'પૂર્ણ કરેલા દિવસો', streak: 'હાલની સતત શ્રેણી', last: 'છેલ્લા દિવસો', complete: 'પૂર્ણ', missed: 'નોંધ્યું નથી', privacy: 'તમારી ડાયરી આ જ ડિવાઇસમાં રહે છે. તે અપલોડ કે શેર થતી નથી.', export: 'મારી ડાયરી એક્સપોર્ટ કરો', saved: 'આ ડિવાઇસમાં સેવ થયું.', today: 'આજે', empty: 'હજુ કોઈ નોંધ નથી.' },
};

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function PhaseEightJournal({ language }: { language: Language }) {
  const t = copy[language];
  const [journal, setJournal] = useState<Journal>({});
  const [ready, setReady] = useState(false);
  const [reflection, setReflection] = useState('');
  const [notice, setNotice] = useState('');
  const [today, setToday] = useState('');

  useEffect(() => {
    const resolvedToday = localDateKey(new Date());
    setToday(resolvedToday);
    try {
      const parsed = JSON.parse(localStorage.getItem(BHAKTI_JOURNAL_STORAGE_KEY) || '{}');
      const clean = sanitizeJournal(parsed);
      setJournal(clean);
      setReflection(clean[resolvedToday]?.reflection || '');
    } catch { setJournal({}); }
    finally { setReady(true); }
  }, []);

  useEffect(() => {
    if (ready) { try { localStorage.setItem(BHAKTI_JOURNAL_STORAGE_KEY, JSON.stringify(journal)); } catch { /* Ignore quota errors. */ } }
  }, [journal, ready]);

  const stats = useMemo(() => (today ? getJournalStats(journal, today) : { completedDays: 0, currentStreak: 0 }), [journal, today]);
  const recent = useMemo(() => {
    if (!today) {
      return Array.from({ length: 14 }, (_, index) => ({ key: `slot-${index}`, day: '—', date: 0, completed: false }));
    }
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (13 - index));
      const key = localDateKey(date);
      return { key, day: new Intl.DateTimeFormat(language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short' }).format(date), date: date.getDate(), completed: journal[key]?.completed === true };
    });
  }, [journal, language, today]);

  function toggleToday() {
    if (!today) return;
    setJournal((current) => ({ ...current, [today]: makeJournalEntry(!current[today]?.completed, reflection) }));
  }
  function saveReflection() {
    if (!today) return;
    setJournal((current) => ({ ...current, [today]: makeJournalEntry(current[today]?.completed === true, reflection) }));
    setNotice(t.saved);
  }
  function exportJournal() {
    const activeDay = today || localDateKey(new Date());
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), entries: journal }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `maharaj-ji-bhakti-journal-${activeDay}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return <section className="section phase-eight-journal" id="daily-bhakti-calendar">
    <div className="section-heading section-heading-with-art">
      <div className="heading-art-badge">
        <Image src="/images/vrindavan-samadhi-mandir.webp" alt={language === 'gu' ? 'શ્રી નીમ કરોલી બાબા સમાધિ મંદિર, વૃંદાવન' : language === 'hi' ? 'श्री नीम करोली बाबा समाधि मंदिर, वृंदावन' : 'Neem Karoli Baba Samadhi Mandir, Vrindavan'} width={720} height={1087} sizes="72px" className="heading-art-img" />
      </div>
      <span className="section-kicker">{t.kicker}</span><h2>{t.title}</h2><p>{t.intro}</p>
    </div>
    <div className="phase-eight-panel">
      <div className="phase-eight-stats">
        <div><CalendarCheck size={19}/><strong>{stats.completedDays}</strong><span>{t.days}</span></div>
        <div><Flame size={19}/><strong>{stats.currentStreak}</strong><span>{t.streak}</span></div>
      </div>
      <div className="phase-eight-calendar-head"><strong>{t.last}</strong><span>{t.today}: {today || '—'}</span></div>
      <div className="phase-eight-days" aria-label={t.last}>
        {recent.map((day) => <div className={`phase-eight-day ${day.completed ? 'is-complete' : ''}`} key={day.key} title={today ? `${day.key}: ${day.completed ? t.complete : t.missed}` : t.last}><span>{day.day}</span><strong>{day.date || '·'}</strong><i aria-hidden="true">{day.completed ? '✓' : '·'}</i></div>)}
      </div>
      <button className={`button ${journal[today]?.completed ? 'button-secondary' : 'button-primary'} phase-eight-complete`} onClick={toggleToday} disabled={!ready}><Heart size={16}/>{journal[today]?.completed ? t.undo : t.done}</button>
      <label className="phase-eight-reflection" htmlFor="bhakti-journal-reflection"><span>{t.reflection}</span><textarea id="bhakti-journal-reflection" name="bhaktiReflection" maxLength={500} rows={3} value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder={t.placeholder}/></label>
      <div className="phase-eight-actions"><button className="button button-secondary" onClick={saveReflection} disabled={!ready}><Save size={15}/>{t.save}</button><button className="button button-secondary" onClick={exportJournal} disabled={!ready}><Download size={15}/>{t.export}</button></div>
      {notice && <p className="phase-eight-notice" role="status">{notice}</p>}
      <p className="phase-eight-privacy"><LockKeyhole size={14}/>{t.privacy}</p>
    </div>
  </section>;
}
