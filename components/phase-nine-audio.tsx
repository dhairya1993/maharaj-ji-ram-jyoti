'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AudioLines, CircleStop, Headphones, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { getRepeatProgress, PHASE_NINE_REPEAT_OPTIONS, sanitizeRepeatTarget } from '@/lib/phase-nine.js';

type Language = 'en' | 'hi' | 'gu';
type Prayer = { id: string; title: string; text: string; note: string; speechLang: string };

const prayers: Record<Language, Prayer[]> = {
  en: [
    { id: 'ram', title: 'Shri Ram Naam', text: 'Shri Ram Jai Ram Jai Jai Ram', note: 'A traditional Ram Naam remembrance.', speechLang: 'hi-IN' },
    { id: 'hanuman', title: 'Hanuman Namah', text: 'Om Shri Hanumate Namah', note: 'A short devotional invocation to Hanuman.', speechLang: 'hi-IN' },
    { id: 'sita-ram', title: 'Sita Ram', text: 'Sita Ram, Sita Ram', note: 'A gentle name-remembrance for quiet contemplation.', speechLang: 'hi-IN' },
    { id: 'shanti', title: 'Shanti Mantra', text: 'Om Shanti Shanti Shanti', note: 'A short invocation of peace.', speechLang: 'hi-IN' },
  ],
  hi: [
    { id: 'ram', title: 'श्री राम नाम', text: 'श्री राम जय राम जय जय राम', note: 'श्री राम का पारंपरिक नाम-स्मरण।', speechLang: 'hi-IN' },
    { id: 'hanuman', title: 'हनुमान नमः', text: 'ॐ श्री हनुमते नमः', note: 'हनुमान जी का संक्षिप्त भक्तिपूर्ण आवाहन।', speechLang: 'hi-IN' },
    { id: 'sita-ram', title: 'सीता राम', text: 'सीता राम, सीता राम', note: 'शांत मन से नाम-स्मरण।', speechLang: 'hi-IN' },
    { id: 'shanti', title: 'शांति मंत्र', text: 'ॐ शान्तिः शान्तिः शान्तिः', note: 'शांति की संक्षिप्त प्रार्थना।', speechLang: 'hi-IN' },
  ],
  gu: [
    { id: 'ram', title: 'શ્રી રામ નામ', text: 'શ્રી રામ જય રામ જય જય રામ', note: 'શ્રી રામનું પ્રચલિત નામસ્મરણ.', speechLang: 'gu-IN' },
    { id: 'hanuman', title: 'હનુમાન નમઃ', text: 'ૐ શ્રી હનુમતે નમઃ', note: 'હનુમાનજીનું ટૂંકું ભક્તિપૂર્ણ આવાહન.', speechLang: 'gu-IN' },
    { id: 'sita-ram', title: 'સીતા રામ', text: 'સીતા રામ, સીતા રામ', note: 'શાંત ચિત્તે નામસ્મરણ.', speechLang: 'gu-IN' },
    { id: 'shanti', title: 'શાંતિ મંત્ર', text: 'ૐ શાન્તિઃ શાન્તિઃ શાન્તિઃ', note: 'શાંતિ માટેની ટૂંકી પ્રાર્થના.', speechLang: 'gu-IN' },
  ],
};

const labels = {
  en: { kicker: 'LISTEN · REMEMBER · REPEAT', title: 'Mantra Listening & Jaap', intro: 'Listen to a mantra using your device’s built-in speech voice, then repeat it at your own pace.', select: 'Choose a mantra', play: 'Play', pause: 'Pause', stop: 'Stop', repeats: 'Repetitions', voice: 'Speech voice', unsupported: 'Speech playback is not supported by this browser. You can still read and chant the mantra.', note: 'This is browser-generated speech, not a recorded devotional singer or temple recording. Voice quality and Gujarati/Sanskrit pronunciation depend on the voices installed on your device.', count: 'Completed repetitions', ready: 'Ready to play', playing: 'Speaking mantra…', paused: 'Paused', stopped: 'Stopped', restart: 'Restart' },
  hi: { kicker: 'सुनें · स्मरण करें · दोहराएँ', title: 'मंत्र श्रवण और जाप', intro: 'अपने डिवाइस की अंतर्निर्मित वाणी से मंत्र सुनें और अपनी गति से दोहराएँ।', select: 'मंत्र चुनें', play: 'चलाएँ', pause: 'रोकें', stop: 'बंद करें', repeats: 'आवृत्तियाँ', voice: 'वाणी', unsupported: 'इस ब्राउज़र में वाणी-पाठ उपलब्ध नहीं है। आप मंत्र पढ़कर जाप कर सकते हैं।', note: 'यह ब्राउज़र द्वारा बनाई गई आवाज़ है, किसी गायक या मंदिर की रिकॉर्डिंग नहीं। आवाज़ और गुजराती/संस्कृत उच्चारण आपके डिवाइस में उपलब्ध वाणी पर निर्भर हैं।', count: 'पूरी हुई आवृत्तियाँ', ready: 'चलाने के लिए तैयार', playing: 'मंत्र बोला जा रहा है…', paused: 'रुका हुआ', stopped: 'बंद', restart: 'फिर शुरू करें' },
  gu: { kicker: 'સાંભળો · સ્મરણ કરો · પુનરાવર્તન', title: 'મંત્ર શ્રવણ અને જાપ', intro: 'તમારા ડિવાઇસના built-in speech voice દ્વારા મંત્ર સાંભળો અને તમારી ગતિએ જાપ કરો.', select: 'મંત્ર પસંદ કરો', play: 'ચાલુ કરો', pause: 'થોભો', stop: 'બંધ કરો', repeats: 'પુનરાવર્તન', voice: 'વાણી', unsupported: 'આ બ્રાઉઝરમાં speech playback ઉપલબ્ધ નથી. તમે મંત્ર વાંચીને જાપ કરી શકો છો.', note: 'આ બ્રાઉઝર દ્વારા બનાવેલો અવાજ છે, કોઈ ગાયક કે મંદિરની રેકોર્ડિંગ નથી. અવાજ અને ગુજરાતી/સંસ્કૃત ઉચ્ચાર તમારા ડિવાઇસમાં ઉપલબ્ધ voice પર આધારિત છે.', count: 'પૂર્ણ થયેલ પુનરાવર્તન', ready: 'ચાલુ કરવા તૈયાર', playing: 'મંત્ર બોલાઈ રહ્યો છે…', paused: 'થોભેલો', stopped: 'બંધ', restart: 'ફરી શરૂ કરો' },
};

export default function PhaseNineAudio({ language }: { language: Language }) {
  const t = labels[language];
  const list = prayers[language];
  const [selectedId, setSelectedId] = useState('ram');
  const [repeatTarget, setRepeatTarget] = useState(3);
  const [completed, setCompleted] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'paused' | 'stopped'>('ready');
  const supported = useSyncExternalStore(
    () => () => undefined,
    () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
    () => false,
  );
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const runIdRef = useRef(0);
  const [playbackError, setPlaybackError] = useState(false);
  const selected = useMemo(() => list.find((item) => item.id === selectedId) ?? list[0], [list, selectedId]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    runIdRef.current += 1;
    setCompleted(0);
    setPlaybackError(false);
    setStatus('ready');
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }, [selectedId, language]);

  function speakNext(index: number, runId: number) {
    if (runId !== runIdRef.current) return;
    if (index >= repeatTarget) {
      setStatus('stopped');
      return;
    }
    try {
      const startedAt = Date.now();
      const utterance = new SpeechSynthesisUtterance(selected.text);
      utterance.lang = selected.speechLang;
      utterance.rate = 0.78;
      utterance.pitch = 1;
      utterance.onend = () => {
        if (runId !== runIdRef.current) return;
        const elapsed = Date.now() - startedAt;
        if (elapsed < 40) {
          setPlaybackError(true);
          setStatus('stopped');
          return;
        }
        setCompleted(index + 1);
        if (index + 1 < repeatTarget) speakNext(index + 1, runId);
        else setStatus('stopped');
      };
      utterance.onerror = () => {
        if (runId !== runIdRef.current) return;
        setPlaybackError(true);
        setStatus('stopped');
      };
      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {
      if (runId !== runIdRef.current) return;
      setPlaybackError(true);
      setStatus('stopped');
    }
  }

  function restart() {
    if (!supported) return;
    try {
      runIdRef.current += 1;
      const activeRunId = runIdRef.current;
      window.speechSynthesis.cancel();
      setPlaybackError(false);
      setCompleted(0);
      setStatus('playing');
      speakNext(0, activeRunId);
    } catch {
      setPlaybackError(true);
      setStatus('stopped');
    }
  }
  function play() {
    if (!supported) return;
    if (status === 'paused') {
      try {
        window.speechSynthesis.resume();
        setStatus('playing');
      } catch {
        setStatus('stopped');
      }
      return;
    }
    restart();
  }
  function pause() {
    if (!supported) return;
    try { window.speechSynthesis.pause(); setStatus('paused'); }
    catch { setStatus('stopped'); }
  }
  function stop() {
    runIdRef.current += 1;
    try { if (supported) window.speechSynthesis.cancel(); } catch { /* Ignore audio cleanup errors. */ }
    setStatus('stopped');
  }

  return <section className="section phase-nine-audio" id="mantra-audio">
    <div className="section-heading"><span className="section-kicker">{t.kicker}</span><h2>{t.title}</h2><p>{t.intro}</p></div>
    <div className="phase-nine-panel">
      <div className="phase-nine-topline"><span><Headphones size={17}/>{t.voice}</span><span className={`phase-nine-status is-${status}`} aria-live="polite">{status === 'playing' ? t.playing : status === 'paused' ? t.paused : status === 'stopped' ? t.stopped : t.ready}</span></div>
      <label className="phase-nine-field" htmlFor="audio-mantra-select"><span>{t.select}</span><select id="audio-mantra-select" name="audioMantra" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{list.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <div className="phase-nine-mantra"><AudioLines size={22}/><h3>{selected.title}</h3><p lang={language}>{selected.text}</p><small>{selected.note}</small></div>
      <div className="phase-nine-controls">
        <label className="phase-nine-field phase-nine-repeat" htmlFor="audio-repeat-target"><span>{t.repeats}</span><select id="audio-repeat-target" name="audioRepeatTarget" value={repeatTarget} onChange={(event) => { runIdRef.current += 1; setRepeatTarget(sanitizeRepeatTarget(event.target.value)); setCompleted(0); setPlaybackError(false); if (supported) window.speechSynthesis.cancel(); setStatus('ready'); }}>{PHASE_NINE_REPEAT_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
        <div className="phase-nine-buttons">
          {status === 'playing' ? <button className="button button-primary" onClick={pause}><Pause size={16}/>{t.pause}</button> : <button className="button button-primary" onClick={play} disabled={!supported}><Play size={16}/>{t.play}</button>}
          <button className="button button-secondary" onClick={stop}><CircleStop size={16}/>{t.stop}</button>
          <button className="button button-secondary" onClick={restart} disabled={!supported}><RotateCcw size={16}/>{t.restart}</button>
        </div>
      </div>
      <div className="phase-nine-progress"><div><span>{t.count}</span><strong>{completed} / {repeatTarget}</strong></div><div className="phase-nine-track"><span style={{ width: `${getRepeatProgress(completed, repeatTarget)}%` }}/></div></div>
      {(!supported || playbackError) && <p className="phase-nine-note" role="status">{t.unsupported}</p>}
      <p className="phase-nine-note"><Volume2 size={15}/>{t.note}</p>
    </div>
  </section>;
}
