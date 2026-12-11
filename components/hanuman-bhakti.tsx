'use client';

import Image from 'next/image';

type Language = 'en' | 'hi' | 'gu';

const artworks = [
  {
    id: 'meditative',
    src: '/images/hanuman-ji.webp',
    title: {
      hi: 'ध्यानमग्न श्री हनुमान जी',
      en: 'Meditative Hanuman Ji',
      gu: 'ધ્યાનમગ્ન શ્રી હનુમાનજી',
    },
    desc: {
      hi: 'शांत ध्यान और श्री राम नाम स्मरण की पावन मुद्रा।',
      en: 'Seated in quiet meditation and deep Ram Naam remembrance.',
      gu: 'શાંત ધ્યાન અને શ્રી રામ નામ સ્મરણની પાવન મુદ્રા.',
    },
    alt: {
      hi: 'दीपक के समक्ष ध्यान और अंजलि मुद्रा में बैठे श्री हनुमान जी का भक्तिपूर्ण चित्र',
      en: 'Devotional watercolor illustration of Lord Hanuman Ji seated in meditation with folded hands and a glowing diya',
      gu: 'દીપક સમક્ષ ધ્યાન અને અંજલિ મુદ્રામાં બિરાજમાન શ્રી હનુમાનજીનું ભક્તિમય ચિત્ર',
    },
  },
  {
    id: 'pranam',
    src: '/images/hanuman-ji-pranam.webp',
    title: {
      hi: 'प्रणाम मुद्रा में श्री हनुमान जी',
      en: 'Hanuman Ji in Humble Pranam',
      gu: 'પ્રણામ મુદ્રામાં શ્રી હનુમાનજી',
    },
    desc: {
      hi: 'करबद्ध विनय और अटूट श्री राम भक्ति का प्रतीक।',
      en: 'Standing gracefully with folded hands in humble anjali mudra.',
      gu: 'બે હાથ જોડીને અતૂટ શ્રી રામ ભક્તિ અને વિનમ્રતાનું પ્રતીક.',
    },
    alt: {
      hi: 'हाथ जोड़े प्रणाम मुद्रा में खड़े श्री हनुमान जी का शांत भक्तिपूर्ण चित्र',
      en: 'Devotional illustration of Lord Hanuman Ji standing in humble anjali mudra with folded hands',
      gu: 'બે હાથ જોડીને પ્રણામ મુદ્રામાં ઉભેલા શ્રી હનુમાનજીનું શાંત ચિત્ર',
    },
  },
  {
    id: 'gada',
    src: '/images/hanuman-ji-gada.webp',
    title: {
      hi: 'गदाधारी श्री हनुमान जी',
      en: 'Hanuman Ji Holding the Gada',
      gu: 'ગદાધારી શ્રી હનુમાનજી',
    },
    desc: {
      hi: 'अभय, धैर्य, शक्ति और विनम्र सेवा का पावन स्वरूप।',
      en: 'Calm guardian presence holding the traditional brass gada in serene strength.',
      gu: 'અભય, ધૈર્ય, શક્તિ અને વિનમ્ર સેવાનું પાવન સ્વરૂપ.',
    },
    alt: {
      hi: 'गदा धारण किए शांत अभय मुद्रा में श्री हनुमान जी का पारंपरिक भक्तिपूर्ण चित्र',
      en: 'Classical watercolor illustration of Lord Hanuman Ji standing peacefully holding a traditional gada',
      gu: 'ગદા ધારણ કરીને શાંત અભય મુદ્રામાં બિરાજમાન શ્રી હનુમાનજીનું ચિત્ર',
    },
  },
  {
    id: 'bhakti',
    src: '/images/hanuman-ji-bhakti.webp',
    title: {
      hi: 'श्री राम नाम स्मरण एवं पावन पाठ',
      en: 'Hanuman Ji in Quiet Bhakti',
      gu: 'શ્રી રામ નામ સ્મરણ અને પાવન પાઠ',
    },
    desc: {
      hi: 'तुलसी और दीपक के सान्निध्य में श्री राम कथा और नाम-जप।',
      en: 'Peaceful devotional pose reading Shri Ram Naam beside a glowing diya and tulsi.',
      gu: 'તુલસી અને દીપકના સાન્નિધ્યમાં શ્રી રામ કથા અને નામજપ.',
    },
    alt: {
      hi: 'हाथों में पावन पोथी लिए श्री राम नाम पढ़ते हुए शांत श्री हनुमान जी का चित्र',
      en: 'Devotional watercolor illustration of Lord Hanuman Ji seated reading a traditional Ram Naam pothi beside a diya',
      gu: 'હાથમાં પાવન પોથી લઈને શ્રી રામ નામ વાંચતા શાંત શ્રી હનુમાનજીનું ચિત્ર',
    },
  },
];

const copy = {
  hi: {
    kicker: 'संकट मोचन · रामदूत · सेवा और भक्ति',
    heading: 'श्री हनुमते नमः',
    sub: 'श्री राम भक्त हनुमान जी की भक्ति और सेवा को नमन।',
    note: 'महाराज जी के जीवन में श्री हनुमान जी की उपासना और राम नाम स्मरण का विशेष स्थान रहा है। प्रत्येक चित्र शांति, विनम्रता और भक्ति का भाव जगाने के लिए रचा गया है।',
  },
  en: {
    kicker: 'DEVOTION · STRENGTH · SELFLESS SERVICE',
    heading: 'श्री हनुमते नमः',
    sub: 'श्री राम भक्त हनुमान जी की भक्ति और सेवा को नमन।',
    note: 'Bowing in gratitude to Lord Hanuman Ji — the eternal emblem of devotion to Shri Ram, humility, and selfless seva.',
  },
  gu: {
    kicker: 'સંકટ મોચન · રામદૂત · સેવા અને ભક્તિ',
    heading: 'श्री हनुमते नमः',
    sub: 'श्री राम भक्त हनुमान जी की भक्ति और सेवा को नमन।',
    note: 'મહારાજજીના જીવનમાં શ્રી હનુમાનજીની ઉપાસના અને રામ નામ સ્મરણનું અનન્ય સ્થાન રહ્યું છે. દરેક ચિત્ર શાંતિ, વિનમ્રતા અને ભક્તિની ભાવના જગાવે છે.',
  },
} as const;

export default function HanumanBhakti({ language }: { language: Language }) {
  const t = copy[language];

  return (
    <section className="section hanuman-bhakti-section" id="hanuman-bhakti">
      <div className="section-heading">
        <span className="section-kicker">{t.kicker}</span>
        <h2 lang="hi">{t.heading}</h2>
        <p className="hanuman-subline" lang="hi">{t.sub}</p>
        <p className="hanuman-note">{t.note}</p>
      </div>
      <div className="hanuman-gallery-grid">
        {artworks.map((art) => (
          <figure className="hanuman-gallery-card" key={art.id}>
            <div className="devotional-frame">
              <Image
                src={art.src}
                alt={art.alt[language]}
                width={720}
                height={960}
                sizes="(max-width: 560px) 88vw, (max-width: 900px) 44vw, 240px"
                className="devotional-image"
              />
            </div>
            <figcaption className="hanuman-gallery-caption">
              <strong>{art.title[language]}</strong>
              <span>{art.desc[language]}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
