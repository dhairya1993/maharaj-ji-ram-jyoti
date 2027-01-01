'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { BookHeart, Bookmark, BookmarkCheck, Copy, Search, Sparkles } from 'lucide-react';
import { BHAKTI_LIBRARY_STORAGE_KEY, filterBhaktiEntries, sanitizeBookmarks } from '@/lib/bhakti-library.js';

type Language = 'en' | 'hi' | 'gu';
type Entry = { id: string; category: 'ram' | 'hanuman' | 'peace'; title: string; text: string; meaning: string; note: string; keywords: string[] };

const entries: Record<Language, Entry[]> = {
  en: [
    { id: 'ram-naam', category: 'ram', title: 'Shri Ram Naam', text: 'श्री राम जय राम जय जय राम', meaning: 'A traditional remembrance of Shri Ram, repeated with attention and devotion.', note: 'A widely used Ram Naam mantra; spelling and recitation traditions may vary.', keywords: ['ram', 'naam', 'smaran', 'mantra'] },
    { id: 'ramaya-namah', category: 'ram', title: 'Shri Ramaya Namah', text: 'ॐ श्री रामाय नमः', meaning: 'Salutations to Shri Ram.', note: 'A short devotional namah mantra. Recite gently at your own pace.', keywords: ['ram', 'prayer', 'namah'] },
    { id: 'sita-ram', category: 'ram', title: 'Sita Ram Smaran', text: 'सीता राम', meaning: 'Remember Sita and Ram together; a simple name-pair for quiet contemplation.', note: 'A devotional name remembrance, not presented as a verbatim scripture quotation.', keywords: ['sita', 'ram', 'couple', 'naam'] },
    { id: 'hanumate-namah', category: 'hanuman', title: 'Hanuman Mantra', text: 'ॐ श्री हनुमते नमः', meaning: 'Salutations to Shri Hanuman.', note: 'A commonly recited Hanuman namah mantra; regional recitation forms vary.', keywords: ['hanuman', 'bajrangbali', 'mantra'] },
    { id: 'anjaneya', category: 'hanuman', title: 'Anjaneya Smaran', text: 'जय हनुमान', meaning: 'A simple expression of praise and remembrance of Hanuman.', note: 'A short devotional invocation.', keywords: ['hanuman', 'jai', 'smaran'] },
    { id: 'ramdoot', category: 'hanuman', title: 'Ramdoot Hanuman', text: 'श्री रामदूताय नमः', meaning: 'Salutations to the divine messenger of Shri Ram.', note: 'A traditional devotional form of address to Hanuman.', keywords: ['ramdoot', 'hanuman', 'ram'] },
    { id: 'shanti', category: 'peace', title: 'Shanti Mantra', text: 'ॐ शान्तिः शान्तिः शान्तिः', meaning: 'A prayerful invocation of peace in body, mind and surroundings.', note: 'The peace invocation appears in several Hindu prayer traditions.', keywords: ['peace', 'shanti', 'calm'] },
    { id: 'sarve-bhavantu', category: 'peace', title: 'Prayer for Well-being', text: 'सर्वे भवन्तु सुखिनः', meaning: 'May all be happy.', note: 'Opening words of a well-known Sanskrit benediction; this card shows only the short opening phrase.', keywords: ['wellbeing', 'compassion', 'sanskrit'] },
    { id: 'lokah', category: 'peace', title: 'Prayer for All Beings', text: 'लोकाः समस्ताः सुखिनो भवन्तु', meaning: 'May all beings everywhere be happy and free.', note: 'A widely used Sanskrit benediction in contemporary Hindu prayer settings.', keywords: ['all beings', 'peace', 'compassion'] },
  ],
  hi: [
    { id: 'ram-naam', category: 'ram', title: 'श्री राम नाम', text: 'श्री राम जय राम जय जय राम', meaning: 'ध्यान और श्रद्धा के साथ श्री राम का स्मरण।', note: 'प्रचलित राम नाम मंत्र; उच्चारण और लेखन की परंपराओं में भिन्नता हो सकती है।', keywords: ['राम', 'नाम', 'स्मरण', 'मंत्र'] },
    { id: 'ramaya-namah', category: 'ram', title: 'श्री रामाय नमः', text: 'ॐ श्री रामाय नमः', meaning: 'श्री राम को नमस्कार।', note: 'संक्षिप्त नमः मंत्र; अपनी सहज गति से जपें।', keywords: ['राम', 'प्रार्थना', 'नमः'] },
    { id: 'sita-ram', category: 'ram', title: 'सीता राम स्मरण', text: 'सीता राम', meaning: 'सीता और राम का एक साथ सरल स्मरण।', note: 'यह भक्ति-स्मरण है, किसी ग्रंथ का शब्दशः उद्धरण नहीं।', keywords: ['सीता', 'राम', 'नाम'] },
    { id: 'hanumate-namah', category: 'hanuman', title: 'हनुमान मंत्र', text: 'ॐ श्री हनुमते नमः', meaning: 'श्री हनुमान को नमस्कार।', note: 'प्रचलित हनुमान नमः मंत्र; क्षेत्रीय पाठ में भिन्नता हो सकती है।', keywords: ['हनुमान', 'बजरंगबली', 'मंत्र'] },
    { id: 'anjaneya', category: 'hanuman', title: 'आंजनेय स्मरण', text: 'जय हनुमान', meaning: 'हनुमान जी का सरल जयघोष और स्मरण।', note: 'एक संक्षिप्त भक्तिपूर्ण आवाहन।', keywords: ['हनुमान', 'जय', 'स्मरण'] },
    { id: 'ramdoot', category: 'hanuman', title: 'रामदूत हनुमान', text: 'श्री रामदूताय नमः', meaning: 'श्री राम के दिव्य दूत को नमस्कार।', note: 'हनुमान जी के लिए पारंपरिक भक्तिपूर्ण संबोधन।', keywords: ['रामदूत', 'हनुमान', 'राम'] },
    { id: 'shanti', category: 'peace', title: 'शांति मंत्र', text: 'ॐ शान्तिः शान्तिः शान्तिः', meaning: 'मन, शरीर और आसपास शांति की प्रार्थना।', note: 'यह शांति-पाठ अनेक हिन्दू प्रार्थना परंपराओं में मिलता है।', keywords: ['शांति', 'मन', 'सुकून'] },
    { id: 'sarve-bhavantu', category: 'peace', title: 'सर्वे भवन्तु सुखिनः', text: 'सर्वे भवन्तु सुखिनः', meaning: 'सभी सुखी हों।', note: 'प्रसिद्ध संस्कृत मंगलकामना का प्रारंभिक अंश।', keywords: ['कल्याण', 'करुणा', 'संस्कृत'] },
    { id: 'lokah', category: 'peace', title: 'सभी के कल्याण की प्रार्थना', text: 'लोकाः समस्ताः सुखिनो भवन्तु', meaning: 'सभी लोकों के सभी प्राणी सुखी हों।', note: 'आज की हिन्दू प्रार्थना परंपराओं में प्रचलित संस्कृत मंगलकामना।', keywords: ['सभी प्राणी', 'शांति', 'करुणा'] },
  ],
  gu: [
    { id: 'ram-naam', category: 'ram', title: 'શ્રી રામ નામ', text: 'શ્રી રામ જય રામ જય જય રામ', meaning: 'ધ્યાન અને શ્રદ્ધા સાથે શ્રી રામનું સ્મરણ.', note: 'પ્રચલિત રામ નામ મંત્ર; ઉચ્ચાર અને લખાણની પરંપરામાં ફેરફાર હોઈ શકે છે.', keywords: ['રામ', 'નામ', 'સ્મરણ', 'મંત્ર'] },
    { id: 'ramaya-namah', category: 'ram', title: 'શ્રી રામાય નમઃ', text: 'ૐ શ્રી રામાય નમઃ', meaning: 'શ્રી રામને નમસ્કાર.', note: 'ટૂંકો નમઃ મંત્ર; તમારી સહજ ગતિએ જાપ કરો.', keywords: ['રામ', 'પ્રાર્થના', 'નમઃ'] },
    { id: 'sita-ram', category: 'ram', title: 'સીતા રામ સ્મરણ', text: 'સીતા રામ', meaning: 'સીતા અને રામનું એકસાથે સરળ સ્મરણ.', note: 'આ ભક્તિ સ્મરણ છે, કોઈ ગ્રંથમાંથી શબ્દશઃ અવતરણ નથી.', keywords: ['સીતા', 'રામ', 'નામ'] },
    { id: 'hanumate-namah', category: 'hanuman', title: 'હનુમાન મંત્ર', text: 'ૐ શ્રી હનુમતે નમઃ', meaning: 'શ્રી હનુમાનને નમસ્કાર.', note: 'પ્રચલિત હનુમાન નમઃ મંત્ર; પ્રાદેશિક પાઠમાં ફેરફાર હોઈ શકે છે.', keywords: ['હનુમાન', 'બજરંગબલી', 'મંત્ર'] },
    { id: 'anjaneya', category: 'hanuman', title: 'આંજનેય સ્મરણ', text: 'જય હનુમાન', meaning: 'હનુમાનજીનું સરળ સ્મરણ અને જયઘોષ.', note: 'ટૂંકું ભક્તિપૂર્ણ આવાહન.', keywords: ['હનુમાન', 'જય', 'સ્મરણ'] },
    { id: 'ramdoot', category: 'hanuman', title: 'રામદૂત હનુમાન', text: 'શ્રી રામદૂતાય નમઃ', meaning: 'શ્રી રામના દિવ્ય દૂતને નમસ્કાર.', note: 'હનુમાનજી માટેનું પરંપરાગત ભક્તિપૂર્ણ સંબોધન.', keywords: ['રામદૂત', 'હનુમાન', 'રામ'] },
    { id: 'shanti', category: 'peace', title: 'શાંતિ મંત્ર', text: 'ૐ શાન્તિઃ શાન્તિઃ શાન્તિઃ', meaning: 'મન, શરીર અને આસપાસ શાંતિ માટેની પ્રાર્થના.', note: 'આ શાંતિ પાઠ અનેક હિન્દુ પ્રાર્થના પરંપરાઓમાં જોવા મળે છે.', keywords: ['શાંતિ', 'મન', 'શાંતિ'] },
    { id: 'sarve-bhavantu', category: 'peace', title: 'સર્વે ભવન્તુ સુખિનઃ', text: 'સર્વે ભવન્તુ સુખિનઃ', meaning: 'સૌ સુખી થાય.', note: 'પ્રસિદ્ધ સંસ્કૃત મંગલકામનાનો પ્રારંભિક ભાગ.', keywords: ['કલ્યાણ', 'કરુણા', 'સંસ્કૃત'] },
    { id: 'lokah', category: 'peace', title: 'સર્વના કલ્યાણની પ્રાર્થના', text: 'લોકાઃ સમસ્તાઃ સુખિનો ભવન્તુ', meaning: 'સર્વ લોકના તમામ જીવો સુખી થાય.', note: 'આજની હિન્દુ પ્રાર્થના પરંપરાઓમાં પ્રચલિત સંસ્કૃત મંગલકામના.', keywords: ['સર્વ જીવો', 'શાંતિ', 'કરુણા'] },
  ],
};

const ALL_ENTRY_IDS = entries.en.map((entry) => entry.id);

const labels = {
  en: { title: 'Expanded Bhakti Library', intro: 'A small, carefully worded collection for naam smaran and reflection.', search: 'Search mantras or meanings', all: 'All', ram: 'Shri Ram', hanuman: 'Hanuman', peace: 'Peace prayers', saved: 'Saved', save: 'Save', unsave: 'Remove bookmark', copy: 'Copy mantra', copied: 'Copied', meaning: 'Meaning', note: 'Tradition note', empty: 'No entries match this search.', editorial: 'Mantra wording and recitation traditions can vary. These short entries are devotional aids, not a substitute for a verified edition of a scripture.' },
  hi: { title: 'विस्तृत भक्ति पुस्तकालय', intro: 'नाम-स्मरण और मनन के लिए सावधानी से तैयार किया गया छोटा संग्रह।', search: 'मंत्र या अर्थ खोजें', all: 'सभी', ram: 'श्री राम', hanuman: 'हनुमान', peace: 'शांति प्रार्थना', saved: 'सहेजे गए', save: 'सहेजें', unsave: 'बुकमार्क हटाएँ', copy: 'मंत्र कॉपी करें', copied: 'कॉपी हो गया', meaning: 'अर्थ', note: 'परंपरा संबंधी टिप्पणी', empty: 'इस खोज से कोई प्रविष्टि नहीं मिली।', editorial: 'मंत्रों के शब्द और जप परंपराएँ अलग-अलग हो सकती हैं। ये छोटे पाठ भक्ति-सहायक हैं, किसी प्रमाणित धर्मग्रंथ संस्करण का विकल्प नहीं।' },
  gu: { title: 'વિસ્તૃત ભક્તિ ગ્રંથાલય', intro: 'નામસ્મરણ અને મનન માટે કાળજીપૂર્વક તૈયાર કરેલો નાનો સંગ્રહ.', search: 'મંત્ર અથવા અર્થ શોધો', all: 'બધા', ram: 'શ્રી રામ', hanuman: 'હનુમાન', peace: 'શાંતિ પ્રાર્થના', saved: 'સેવ કરેલા', save: 'સેવ કરો', unsave: 'બુકમાર્ક દૂર કરો', copy: 'મંત્ર કોપી કરો', copied: 'કોપી થઈ ગયું', meaning: 'અર્થ', note: 'પરંપરા અંગે નોંધ', empty: 'આ શોધ સાથે કોઈ નોંધ મળી નથી.', editorial: 'મંત્રના શબ્દો અને જાપની પરંપરાઓ અલગ હોઈ શકે છે. આ ટૂંકા પાઠ ભક્તિ માટે સહાયક છે, પ્રમાણિત ધર્મગ્રંથની આવૃત્તિનો વિકલ્પ નથી.' },
};

export default function PhaseSevenLibrary({ language }: { language: Language }) {
  const t = labels[language];
  const currentEntries = entries[language];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Entry['category']>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [bookmarksReady, setBookmarksReady] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    try { setBookmarks(sanitizeBookmarks(JSON.parse(localStorage.getItem(BHAKTI_LIBRARY_STORAGE_KEY) || '[]'), ALL_ENTRY_IDS)); }
    catch { setBookmarks([]); }
    finally { setBookmarksReady(true); }
  }, []);
  useEffect(() => { if (bookmarksReady) { try { localStorage.setItem(BHAKTI_LIBRARY_STORAGE_KEY, JSON.stringify(bookmarks)); } catch { /* Ignore quota errors. */ } } }, [bookmarks, bookmarksReady]);

  const visibleEntries = useMemo(() => filterBhaktiEntries(currentEntries, query, category, favoritesOnly, bookmarks), [currentEntries, query, category, favoritesOnly, bookmarks]);
  function toggleBookmark(id: string) { setBookmarks((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]); }
  async function copyMantra(entry: Entry) {
    try { await navigator.clipboard.writeText(entry.text); setCopied(entry.id); window.setTimeout(() => setCopied(''), 1600); }
    catch { setCopied(''); }
  }

  return <section className="section phase-seven-library" id="bhakti-library-expanded">
    <div className="section-heading section-heading-with-art">
      <div className="heading-art-badge">
        <Image src="/images/hanuman-ji-bhakti.webp" alt={language === 'gu' ? 'શ્રી હનુમાનજી — ભક્તિ પાઠ' : language === 'hi' ? 'श्री हनुमान जी — राम नाम पावन पाठ' : 'Lord Hanuman Ji reading Ram Naam pothi'} width={720} height={960} sizes="72px" className="heading-art-img" />
      </div>
      <span className="section-kicker">READ · REMEMBER · CHANT</span><h2>{t.title}</h2><p>{t.intro}</p>
    </div>
    <div className="phase-seven-toolbar">
      <label className="phase-seven-search" htmlFor="bhakti-library-search"><Search size={17}/><input id="bhakti-library-search" name="bhaktiSearch" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} aria-label={t.search}/></label>
      <div className="phase-seven-filters" role="group" aria-label="Bhakti library filters">
        {(['all', 'ram', 'hanuman', 'peace'] as const).map((value) => <button key={value} className={category === value ? 'active' : ''} onClick={() => setCategory(value)}>{t[value]}</button>)}
        <button className={favoritesOnly ? 'active' : ''} onClick={() => setFavoritesOnly((value) => !value)}><Bookmark size={13}/>{t.saved}</button>
      </div>
    </div>
    <div className="phase-seven-grid" aria-live="polite">
      {visibleEntries.length ? visibleEntries.map((entry) => <article className="phase-seven-card" key={entry.id}>
        <div className="phase-seven-card-top"><span><BookHeart size={17}/>{t[entry.category]}</span><button className="phase-seven-bookmark" onClick={() => toggleBookmark(entry.id)} aria-label={bookmarks.includes(entry.id) ? t.unsave : t.save}>{bookmarks.includes(entry.id) ? <BookmarkCheck size={18}/> : <Bookmark size={18}/>}</button></div>
        <h3>{entry.title}</h3><p className="phase-seven-mantra">{entry.text}</p><div className="phase-seven-meaning"><strong>{t.meaning}</strong><p>{entry.meaning}</p></div>
        <div className="phase-seven-note"><Sparkles size={14}/><p><strong>{t.note}:</strong> {entry.note}</p></div>
        <button className="text-action" onClick={() => void copyMantra(entry)}><Copy size={14}/>{copied === entry.id ? t.copied : t.copy}</button>
      </article>) : <p className="phase-seven-empty">{t.empty}</p>}
    </div>
    <p className="phase-seven-editorial-note"><ShieldCheckIcon />{t.editorial}</p>
  </section>;
}

function ShieldCheckIcon() { return <Sparkles size={15} aria-hidden="true"/>; }
