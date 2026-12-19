'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookHeart, CalendarCheck, Copy, Flame, HandHeart, Heart, LockKeyhole, ScrollText, Share2, Sparkles, Sun, Trash2, ShieldCheck } from 'lucide-react';
import { calculateSankalpProgress, getDailySevaIndex, sanitizeWallEntry, SANKALP_DAYS, SANKALP_STORAGE_KEY, WALL_STORAGE_KEY } from '@/lib/phase-four';
import { localDateKey } from '@/lib/jaap';
import type { JaapState } from '@/lib/types';

type Language = 'en' | 'hi' | 'gu';
type Props = { language: Language; jaapState: JaapState };
type SankalpPlan = { startDate: string; dailyTarget: number; createdAt: string; baselineDailyCount: number };
type WallEntry = { id: string; text: string; createdAt: string };

const text = {
  en: {
    sankalp: '40-Day Ram Naam Sankalp', sankalpIntro: 'A gentle personal commitment to make space for Shri Ram Naam every day. There is no penalty for a missed day.', target: 'Daily Jaap intention', start: 'Begin my 40-day Sankalp', restart: 'Start a new Sankalp', day: 'Day', of: 'of', completed: 'days completed', today: "Today's Jaap", targetMet: 'Today’s intention is complete', targetPending: 'Keep your own pace; every sincere remembrance matters.', wall: 'My Ram Naam Wall', wallIntro: 'Write Shri Ram Naam and create a quiet personal wall on this device.', placeholder: 'Write श्री राम…', add: 'Add to my wall', private: 'Private on this device · Not published publicly', emptyWall: 'Your first Ram Naam entry can begin here.', remove: 'Remove entry', library: 'Bhakti Library', libraryIntro: 'A small collection for remembrance and prayer.', copy: 'Copy mantra', copied: 'Copied', maharaj: 'Remembering Maharaj Ji', maharajIntro: 'Neem Karoli Baba, also lovingly remembered by devotees as Maharaj-ji, is associated with teachings and examples of love, service and remembrance of God.', themes: 'Themes for reflection', love: 'Love and kindness', loveText: 'Let remembrance soften the way we speak and treat others.', seva: 'Seva and compassion', sevaText: 'Offer help without expecting recognition or reward.', smaran: 'Remember God', smaranText: 'Make a little quiet space for naam smaran in daily life.', sourceNote: 'Editorial care: historical details and attributed quotations should be published only with reliable sources. Devotees’ personal experiences must be clearly identified as personal accounts. This independent project is not an official ashram or trust website.', daily: 'Today’s Seva Inspiration', dailyIntro: 'One small act of kindness for today.', dashboard: 'My Bhakti Snapshot', total: 'Lifetime Jaap', mala: 'Mala completed', jyoti: 'Jyoti illuminated', todayCount: 'Jaap today', share: 'Share', savedLocally: 'Saved on this device', chooseTarget: 'Choose a gentle daily target', noPlan: 'Your 40-day journey has not started yet.', cancel: 'Cancel plan', cancelConfirm: 'Remove your current local Sankalp plan? Your Jaap history will remain unchanged.', completedPlan: 'Your 40-day calendar has reached its final day. Your practice remains yours to continue.', noAudio: 'Read slowly and chant at your own pace.', wallLimit: 'Please enter Shri Ram Naam (up to 80 characters).', serviceIdeas: ['Offer water or food to someone who needs it.', 'Call a family member or friend and listen with care.', 'Feed birds or provide clean water for animals.', 'Help someone with a task without expecting anything back.', 'Speak gently, especially when a conversation feels difficult.', 'Keep a shared place clean for everyone.', 'Remember someone who is alone and offer your time.'], mantra1: 'श्री राम जय राम जय जय राम', mantra2: 'ॐ श्री हनुमते नमः', mantra3: 'श्री रामचन्द्राय नमः', reading: 'A moment of remembrance', readingText: 'Sit comfortably, take a few calm breaths, and repeat the name with attention. There is no required speed or score.'
  },
  hi: {
    sankalp: '40 दिनों का राम नाम संकल्प', sankalpIntro: 'हर दिन श्री राम नाम के लिए थोड़ा समय निकालने का व्यक्तिगत संकल्प। किसी दिन छूट जाने पर कोई दंड नहीं है।', target: 'दैनिक जाप का लक्ष्य', start: '40 दिन का संकल्प शुरू करें', restart: 'नया संकल्प शुरू करें', day: 'दिन', of: 'में से', completed: 'दिन पूरे', today: 'आज का जाप', targetMet: 'आज का संकल्प पूरा हुआ', targetPending: 'अपनी गति से आगे बढ़ें; सच्चा स्मरण ही महत्वपूर्ण है।', wall: 'मेरी राम नाम दीवार', wallIntro: 'श्री राम नाम लिखें और इस डिवाइस पर अपनी निजी भक्ति दीवार बनाएँ।', placeholder: 'श्री राम लिखें…', add: 'दीवार पर जोड़ें', private: 'इस डिवाइस पर निजी · सार्वजनिक रूप से प्रकाशित नहीं', emptyWall: 'आपकी पहली राम नाम प्रविष्टि यहाँ से शुरू हो सकती है।', remove: 'हटाएँ', library: 'भक्ति पुस्तकालय', libraryIntro: 'स्मरण और प्रार्थना के लिए एक छोटा संग्रह।', copy: 'मंत्र कॉपी करें', copied: 'कॉपी हो गया', maharaj: 'महाराज जी का स्मरण', maharajIntro: 'नीम करोली बाबा, जिन्हें भक्त प्रेम से महाराज जी कहते हैं, प्रेम, सेवा और ईश्वर-स्मरण की प्रेरणा के रूप में याद किए जाते हैं।', themes: 'मनन के विषय', love: 'प्रेम और दयालुता', loveText: 'स्मरण हमारे बोलने और दूसरों से व्यवहार करने के तरीके को कोमल बनाए।', seva: 'सेवा और करुणा', sevaText: 'पहचान या प्रतिफल की अपेक्षा किए बिना सहायता करें।', smaran: 'ईश्वर का स्मरण', smaranText: 'दैनिक जीवन में नाम-स्मरण के लिए थोड़ा शांत समय निकालें।', sourceNote: 'संपादकीय सावधानी: ऐतिहासिक विवरण और महाराज जी से जोड़े गए कथन विश्वसनीय स्रोतों के साथ ही प्रकाशित किए जाएँ। भक्तों के निजी अनुभवों को व्यक्तिगत अनुभव के रूप में स्पष्ट पहचानें। यह स्वतंत्र परियोजना किसी आश्रम या ट्रस्ट की आधिकारिक वेबसाइट नहीं है।', daily: 'आज की सेवा प्रेरणा', dailyIntro: 'आज के लिए एक छोटा सा नेक काम।', dashboard: 'मेरी भक्ति झलक', total: 'कुल जाप', mala: 'पूर्ण माला', jyoti: 'प्रज्वलित ज्योति', todayCount: 'आज का जाप', share: 'साझा करें', savedLocally: 'इस डिवाइस पर सुरक्षित', chooseTarget: 'दैनिक लक्ष्य चुनें', noPlan: 'आपकी 40 दिनों की यात्रा अभी शुरू नहीं हुई है।', cancel: 'संकल्प हटाएँ', cancelConfirm: 'क्या वर्तमान संकल्प हटाना है? आपका जाप इतिहास सुरक्षित रहेगा।', completedPlan: 'आपके 40-दिन के कैलेंडर का अंतिम दिन आ गया है। आपकी साधना जारी रह सकती है।', noAudio: 'धीरे पढ़ें और अपनी गति से जाप करें।', wallLimit: 'कृपया श्री राम नाम लिखें (अधिकतम 80 अक्षर)।', serviceIdeas: ['किसी जरूरतमंद को पानी या भोजन दें।', 'परिवार या मित्र को फोन करके ध्यान से उनकी बात सुनें।', 'पक्षियों को दाना या पशुओं को स्वच्छ पानी दें।', 'बिना किसी अपेक्षा के किसी के काम में सहायता करें।', 'विशेषकर कठिन बातचीत में मधुर वाणी रखें।', 'साझा स्थान को सबके लिए स्वच्छ रखें।', 'किसी अकेले व्यक्ति को समय दें।'], mantra1: 'श्री राम जय राम जय जय राम', mantra2: 'ॐ श्री हनुमते नमः', mantra3: 'श्री रामचन्द्राय नमः', reading: 'स्मरण का एक क्षण', readingText: 'आराम से बैठें, कुछ शांत साँसें लें और ध्यान से नाम दोहराएँ। कोई गति या अंक आवश्यक नहीं है।'
  },
  gu: {
    sankalp: '40 દિવસનો રામ નામ સંકલ્પ', sankalpIntro: 'દરરોજ શ્રી રામ નામ માટે થોડો સમય કાઢવાનો વ્યક્તિગત સંકલ્પ. કોઈ દિવસ રહી જાય તો કોઈ દંડ નથી.', target: 'દૈનિક જાપનો સંકલ્પ', start: 'મારો 40 દિવસનો સંકલ્પ શરૂ કરો', restart: 'નવો સંકલ્પ શરૂ કરો', day: 'દિવસ', of: 'માંથી', completed: 'દિવસ પૂર્ણ', today: 'આજના જાપ', targetMet: 'આજનો સંકલ્પ પૂર્ણ થયો', targetPending: 'તમારી પોતાની ગતિએ આગળ વધો; સાચું સ્મરણ જ મહત્વનું છે.', wall: 'મારી રામ નામ દિવાલ', wallIntro: 'શ્રી રામ નામ લખો અને આ ડિવાઇસમાં તમારી વ્યક્તિગત ભક્તિ દિવાલ બનાવો.', placeholder: 'શ્રી રામ લખો…', add: 'દિવાલ પર ઉમેરો', private: 'આ ડિવાઇસમાં ખાનગી · જાહેરમાં પ્રકાશિત થતું નથી', emptyWall: 'તમારી પ્રથમ રામ નામ નોંધ અહીંથી શરૂ થઈ શકે છે.', remove: 'દૂર કરો', library: 'ભક્તિ ગ્રંથાલય', libraryIntro: 'સ્મરણ અને પ્રાર્થના માટે નાનો સંગ્રહ.', copy: 'મંત્ર કોપી કરો', copied: 'કોપી થઈ ગયું', maharaj: 'મહારાજજીનું સ્મરણ', maharajIntro: 'નીમ કરોલી બાબા, જેમને ભક્તો પ્રેમથી મહારાજજી કહે છે, તેમને પ્રેમ, સેવા અને ઈશ્વર સ્મરણની પ્રેરણા તરીકે યાદ કરવામાં આવે છે.', themes: 'મનનના વિષયો', love: 'પ્રેમ અને દયાળુતા', loveText: 'સ્મરણથી આપણી વાણી અને બીજાઓ સાથેનો વ્યવહાર વધુ કોમળ બને.', seva: 'સેવા અને કરુણા', sevaText: 'ઓળખ કે બદલાની અપેક્ષા રાખ્યા વગર મદદ કરો.', smaran: 'ઈશ્વરનું સ્મરણ', smaranText: 'દૈનિક જીવનમાં નામસ્મરણ માટે થોડો શાંત સમય કાઢો.', sourceNote: 'સંપાદકીય કાળજી: ઐતિહાસિક વિગતો અને મહારાજજીને આભારી કહેવતો વિશ્વસનીય સ્રોત સાથે જ પ્રકાશિત કરવી. ભક્તોના વ્યક્તિગત અનુભવોને સ્પષ્ટ રીતે વ્યક્તિગત અનુભવ તરીકે ઓળખાવવા. આ સ્વતંત્ર પ્રોજેક્ટ કોઈ આશ્રમ કે ટ્રસ્ટની સત્તાવાર વેબસાઇટ નથી.', daily: 'આજની સેવા પ્રેરણા', dailyIntro: 'આજ માટે એક નાનું સારું કાર્ય.', dashboard: 'મારી ભક્તિની ઝલક', total: 'કુલ જાપ', mala: 'પૂર્ણ માળા', jyoti: 'પ્રગટાવેલી જ્યોતિ', todayCount: 'આજના જાપ', share: 'શેર કરો', savedLocally: 'આ ડિવાઇસમાં સેવ', chooseTarget: 'દૈનિક લક્ષ્ય પસંદ કરો', noPlan: 'તમારી 40 દિવસની યાત્રા હજી શરૂ થઈ નથી.', cancel: 'સંકલ્પ દૂર કરો', cancelConfirm: 'શું હાલનો સંકલ્પ દૂર કરવો છે? તમારો જાપ ઇતિહાસ યથાવત રહેશે.', completedPlan: 'તમારા 40 દિવસના કેલેન્ડરનો છેલ્લો દિવસ આવી ગયો છે. તમારી સાધના ચાલુ રહી શકે છે.', noAudio: 'ધીમે વાંચો અને તમારી પોતાની ગતિએ જાપ કરો.', wallLimit: 'કૃપા કરીને શ્રી રામ નામ લખો (વધુમાં વધુ 80 અક્ષર).', serviceIdeas: ['જરૂરિયાતમંદ વ્યક્તિને પાણી કે ભોજન આપો.', 'પરિવારના સભ્ય કે મિત્રને ફોન કરીને ધ્યાનથી તેમની વાત સાંભળો.', 'પક્ષીઓને દાણા કે પ્રાણીઓને સ્વચ્છ પાણી આપો.', 'કોઈ અપેક્ષા વગર કોઈના કામમાં મદદ કરો.', 'ખાસ કરીને મુશ્કેલ વાતચીતમાં પ્રેમથી બોલો.', 'સૌના ઉપયોગની જગ્યા સ્વચ્છ રાખો.', 'એકલા અનુભવતા વ્યક્તિને તમારો સમય આપો.'], mantra1: 'શ્રી રામ જય રામ જય જય રામ', mantra2: 'ૐ શ્રી હનુમતે નમઃ', mantra3: 'શ્રી રામચન્દ્રાય નમઃ', reading: 'સ્મરણની એક ક્ષણ', readingText: 'આરામથી બેસો, થોડા શાંત શ્વાસ લો અને ધ્યાનથી નામનું સ્મરણ કરો. કોઈ ઝડપ કે આંકડાની જરૂર નથી.'
  },
} as const;

export default function PhaseFourSeva({ language, jaapState }: Props) {
  const t = text[language];
  const [todayKey, setTodayKey] = useState('');
  const [plan, setPlan] = useState<SankalpPlan | null>(null);
  const [target, setTarget] = useState(108);
  const [wallEntries, setWallEntries] = useState<WallEntry[]>([]);
  const [wallDraft, setWallDraft] = useState('श्री राम');
  const [notice, setNotice] = useState('');
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    setTodayKey(localDateKey());
    try {
      const savedPlan = localStorage.getItem(SANKALP_STORAGE_KEY);
      if (savedPlan) {
        const parsed = JSON.parse(savedPlan) as SankalpPlan;
        if (parsed && /^\d{4}-\d{2}-\d{2}$/.test(parsed.startDate) && [27, 54, 108, 216].includes(parsed.dailyTarget)) setPlan({ ...parsed, baselineDailyCount: Number.isSafeInteger(parsed.baselineDailyCount) && parsed.baselineDailyCount >= 0 ? parsed.baselineDailyCount : 0 });
      }
      const savedWall = localStorage.getItem(WALL_STORAGE_KEY);
      if (savedWall) {
        const parsed = JSON.parse(savedWall);
        if (Array.isArray(parsed)) setWallEntries(parsed.filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string').slice(0, 100));
      }
    } catch { /* Ignore malformed local devotional data safely. */ }
    setReady(true);
    const onRestored = (event: Event) => {
      const custom = event as CustomEvent<{ localSankalp?: SankalpPlan | null; localWall?: WallEntry[] }>;
      if (custom.detail) {
        setPlan(custom.detail.localSankalp ?? null);
        setWallEntries(Array.isArray(custom.detail.localWall) ? custom.detail.localWall : []);
      }
    };
    window.addEventListener('mrj-personal-data-restored', onRestored);
    return () => window.removeEventListener('mrj-personal-data-restored', onRestored);
  }, []);

  useEffect(() => {
    if (ready) { try { localStorage.setItem(SANKALP_STORAGE_KEY, JSON.stringify(plan)); } catch { /* Ignore quota errors. */ } }
  }, [plan, ready]);
  useEffect(() => {
    if (ready) { try { localStorage.setItem(WALL_STORAGE_KEY, JSON.stringify(wallEntries)); } catch { /* Ignore quota errors. */ } }
  }, [wallEntries, ready]);

  const progress = useMemo(() => (todayKey ? calculateSankalpProgress(plan, jaapState.dailyCounts, todayKey) : null), [plan, jaapState.dailyCounts, todayKey]);
  const sevaIndex = todayKey ? getDailySevaIndex(todayKey, t.serviceIdeas.length) : 0;
  const todaySeva = t.serviceIdeas[sevaIndex];

  function beginSankalp() {
    const activeDay = todayKey || localDateKey();
    setPlan({ startDate: activeDay, dailyTarget: target, createdAt: new Date().toISOString(), baselineDailyCount: jaapState.dailyCounts[activeDay] || 0 });
    setNotice('');
  }

  function addWallEntry() {
    const clean = sanitizeWallEntry(wallDraft);
    if (!clean || wallEntries.length >= 100) { setNotice(t.wallLimit); return; }
    setWallEntries((current) => [{ id: crypto.randomUUID(), text: clean, createdAt: new Date().toISOString() }, ...current].slice(0, 100));
    setWallDraft('श्री राम');
    setNotice('');
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(''), 1800);
    } catch { setNotice(language === 'gu' ? 'કોપી સુવિધા ઉપલબ્ધ નથી.' : language === 'hi' ? 'कॉपी सुविधा उपलब्ध नहीं है।' : 'Copy is unavailable in this browser.'); }
  }

  async function shareSeva() {
    const shareText = `${todaySeva}\n\n${t.daily} · Maharaj Ji Ram Jyoti`;
    try {
      if (navigator.share) await navigator.share({ title: 'Maharaj Ji Ram Jyoti', text: shareText });
      else await copyText(shareText);
    } catch { /* Share sheet dismissed by the visitor. */ }
  }

  return (
    <>
      <section className="section phase-four-section" id="sankalp">
        <div className="section-heading"><span className="section-kicker">A PERSONAL 40-DAY JOURNEY</span><h2>{t.sankalp}</h2><p>{t.sankalpIntro}</p></div>
        <div className="phase-four-card sankalp-card">
          {plan && progress ? <>
            <div className="phase-card-top"><div className="phase-icon"><CalendarCheck /></div><span className="local-chip"><LockKeyhole size={12}/>{t.savedLocally}</span></div>
            <div className="sankalp-progress-head"><strong>{t.day} {Math.max(1, progress.elapsedDays)} {t.of} {SANKALP_DAYS}</strong><span>{progress.completedDays} / {SANKALP_DAYS} {t.completed}</span></div>
            <div className="phase-progress"><span style={{ width: `${progress.percent}%` }}/></div>
            <div className="sankalp-stats"><div><strong>{progress.todayCount}</strong><small>{t.today}</small></div><div><strong>{plan.dailyTarget}</strong><small>{t.target}</small></div><div><strong>{progress.percent}%</strong><small>{t.completed}</small></div></div>
            <p className={progress.todayComplete ? 'success-note' : 'gentle-note'}>{progress.todayComplete ? t.targetMet : t.targetPending}</p>
            {progress.finished && <p className="gentle-note">{t.completedPlan}</p>}
            <button className="text-action" onClick={() => { if (window.confirm(t.cancelConfirm)) setPlan(null); }}><Trash2 size={14}/>{t.cancel}</button>
          </> : <>
            <div className="phase-card-top"><div className="phase-icon"><CalendarCheck /></div><span className="local-chip"><LockKeyhole size={12}/>{t.savedLocally}</span></div>
            <p className="gentle-note">{t.noPlan}</p>
            <label className="target-label" htmlFor="local-sankalp-target">{t.chooseTarget}
              <select id="local-sankalp-target" name="localSankalpTarget" value={target} onChange={(event) => setTarget(Number(event.target.value))}><option value={27}>27</option><option value={54}>54</option><option value={108}>108</option><option value={216}>216</option></select>
            </label>
            <button className="button button-primary phase-action" onClick={beginSankalp}>{t.start}</button>
          </>}
        </div>
      </section>

      <section className="section phase-four-section phase-tint" id="ram-naam-wall">
        <div className="section-heading"><span className="section-kicker">A QUIET PLACE FOR NAAM</span><h2>{t.wall}</h2><p>{t.wallIntro}</p></div>
        <div className="wall-card">
          <form className="wall-form" onSubmit={(event) => { event.preventDefault(); addWallEntry(); }}>
            <input id="local-wall-entry" name="localWallEntry" value={wallDraft} onChange={(event) => setWallDraft(event.target.value)} maxLength={80} aria-label={t.wall} placeholder={t.placeholder}/>
            <button className="button button-primary" type="submit"><Sparkles size={15}/>{t.add}</button>
          </form>
          <p className="privacy-note"><LockKeyhole size={14}/>{t.private}</p>
          {notice && <p className="wall-notice" role="status">{notice}</p>}
          <div className="wall-grid">
            {wallEntries.length ? wallEntries.map((entry) => <article className="wall-tile" key={entry.id}><span>ॐ</span><strong>{entry.text}</strong><button aria-label={t.remove} onClick={() => setWallEntries((items) => items.filter((item) => item.id !== entry.id))}><Trash2 size={13}/></button></article>) : <div className="wall-empty"><Flame size={25}/><p>{t.emptyWall}</p></div>}
          </div>
        </div>
      </section>

      <section className="section phase-four-section" id="bhakti-library-basic">
        <div className="section-heading"><span className="section-kicker">READ · REMEMBER · CHANT</span><h2>{t.library}</h2><p>{t.libraryIntro}</p></div>
        <div className="mantra-grid">
          {[t.mantra1, t.mantra2, t.mantra3].map((mantra, index) => <article className="mantra-card" key={mantra}><div className="phase-icon"><BookHeart /></div><span className="section-kicker">{index === 0 ? 'SHRI RAM NAAM' : index === 1 ? 'HANUMAN SMARAN' : 'SHRI RAM PRAYER'}</span><h3>{mantra}</h3><button className="text-action" onClick={() => void copyText(mantra)}><Copy size={14}/>{copied === mantra ? t.copied : t.copy}</button></article>)}
        </div>
        <div className="reading-card"><ScrollText size={23}/><div><h3>{t.reading}</h3><p>{t.readingText}</p><small>{t.noAudio}</small><p className="library-editorial-note">{language === 'gu' ? 'હનુમાન ચાલીસાનો સંપૂર્ણ પાઠ ઉમેરતાં પહેલાં મૂળ પાઠની ચોકસાઈ અને ભાષાની ચકાસણી કરવામાં આવશે.' : language === 'hi' ? 'हनुमान चालीसा का पूरा पाठ जोड़ने से पहले मूल पाठ और भाषा की शुद्धता की जाँच की जाएगी।' : 'The complete Hanuman Chalisa text will be added after careful verification of the original wording.'}</p></div></div>
      </section>

      <section className="section phase-four-section phase-tint" id="maharaj-ji-library">
        <div className="section-heading"><span className="section-kicker">REMEMBER · LEARN · LIVE</span><h2>{t.maharaj}</h2><p>{t.maharajIntro}</p></div>
        <div className="maharaj-themes">
          <article><Heart/><h3>{t.love}</h3><p>{t.loveText}</p></article>
          <article><HandHeart/><h3>{t.seva}</h3><p>{t.sevaText}</p></article>
          <article><Sun/><h3>{t.smaran}</h3><p>{t.smaranText}</p></article>
        </div>
        <div className="source-care"><ShieldCheckIcon/><p>{t.sourceNote}</p></div>
      </section>

      <section className="section phase-four-section" id="daily-seva">
        <div className="section-heading"><span className="section-kicker">LOVE IN ACTION</span><h2>{t.daily}</h2><p>{t.dailyIntro}</p></div>
        <article className="daily-seva-card"><div className="phase-icon"><HandHeart/></div><p>{todaySeva}</p><button className="text-action" onClick={() => void shareSeva()}><Share2 size={14}/>{t.share}</button></article>
      </section>

      <section className="section phase-four-section phase-tint" id="my-bhakti">
        <div className="section-heading"><span className="section-kicker">YOUR PERSONAL PRACTICE</span><h2>{t.dashboard}</h2><p>{t.readingText}</p></div>
        <div className="bhakti-snapshot">
          <div><Heart/><strong>{jaapState.totalJaap.toLocaleString(language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN')}</strong><small>{t.total}</small></div>
          <div><BookHeart/><strong>{jaapState.totalMala.toLocaleString(language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN')}</strong><small>{t.mala}</small></div>
          <div><Flame/><strong>{jaapState.totalJyoti.toLocaleString(language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN')}</strong><small>{t.jyoti}</small></div>
          <div><Sun/><strong>{(jaapState.dailyCounts[todayKey] || 0).toLocaleString(language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN')}</strong><small>{t.todayCount}</small></div>
        </div>
      </section>
    </>
  );
}

function ShieldCheckIcon() {
  return <ShieldCheck aria-hidden="true" />;
}
