'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { BookOpen, Globe2, Moon, Sparkles, X } from 'lucide-react';

type Language = 'en' | 'hi' | 'gu';

type DarshanItem = {
  id: string;
  src: string;
  width: number;
  height: number;
  caption: Record<Language, string>;
  alt: Record<Language, string>;
  credit: string;
};

const darshanItems: DarshanItem[] = [
  {
    id: 'kainchi-portrait',
    src: '/images/maharaj-ji.webp',
    width: 453,
    height: 640,
    caption: {
      hi: 'श्री नीम करोली बाबा महाराज जी — कैंची धाम',
      en: 'Shri Neem Karoli Baba Maharaj Ji — Kainchi Dham',
      gu: 'શ્રી નીમ કરોલી બાબા મહારાજજી — કૈંચી ધામ',
    },
    alt: {
      hi: 'श्री नीम करोली बाबा महाराज जी की ऐतिहासिक तस्वीर, कैंची धाम',
      en: 'Authentic historical photograph of Neem Karoli Baba Maharaj Ji at Kainchi Dham',
      gu: 'શ્રી નીમ કરોલી બાબા મહારાજજીનો ઐતિહાસિક ફોટો, કૈંચી ધામ',
    },
    credit: 'Wikimedia Commons · Public Domain (PD-self)',
  },
  {
    id: 'blessing-portrait',
    src: '/images/maharaj-ji-blessing.webp',
    width: 450,
    height: 700,
    caption: {
      hi: 'आशीर्वाद मुद्रा में महाराज जी',
      en: 'Maharaj Ji in blessing mudra',
      gu: 'આશીર્વાદ મુદ્રામાં મહારાજજી',
    },
    alt: {
      hi: 'आशीर्वाद मुद्रा में श्री नीम करोली बाबा महाराज जी की ऐतिहासिक तस्वीर',
      en: 'Historical black-and-white photograph of Neem Karoli Baba Maharaj Ji raising a hand in blessing',
      gu: 'આશીર્વાદ મુદ્રામાં શ્રી નીમ કરોલી બાબા મહારાજજીનો ઐતિહાસિક ફોટો',
    },
    credit: 'Wikimedia Commons · CC0',
  },
  {
    id: 'kainchi-murti',
    src: '/images/maharaj-ji-murti-kainchi.webp',
    width: 720,
    height: 715,
    caption: {
      hi: 'महाराज जी की पावन मूर्ति एवं समाधि मंदिर, कैंची धाम',
      en: 'Marble Murti and Samadhi shrine at Kainchi Dham',
      gu: 'મહારાજજીની પાવન મૂર્તિ અને સમાધિ મંદિર, કૈંચી ધામ',
    },
    alt: {
      hi: 'कैंची धाम मंदिर परिसर में स्थित महाराज जी की संगमरमर मूर्ति और समाधि स्थल',
      en: 'Marble murti and Samadhi shrine of Neem Karoli Baba at Kainchi Dham temple complex',
      gu: 'કૈંચી ધામ મંદિર પરિસરમાં મહારાજજીની મૂર્તિ અને સમાધિ સ્થળ',
    },
    credit: 'Kartik Paliwal · CC BY-SA 4.0',
  },
  {
    id: 'ram-dass-sculpture',
    src: '/images/maharaj-ji-ramdass-library.webp',
    width: 800,
    height: 600,
    caption: {
      hi: 'राम दास लाइब्रेरी में महाराज जी की प्रतिमा',
      en: 'Sculpture of Maharaj Ji in the Ram Dass Library',
      gu: 'રામ દાસ લાઇબ્રેરીમાં મહારાજજીની પ્રતિમા',
    },
    alt: {
      hi: 'राम दास लाइब्रेरी में रखी श्री नीम करोली बाबा की प्रतिमा',
      en: 'Sculpture of Neem Karoli Baba in the Ram Dass Library',
      gu: 'રામ દાસ લાઇબ્રેરીમાં શ્રી નીમ કરોલી બાબાની પ્રતિમા',
    },
    credit: 'Ken Wieland · CC BY-SA 2.0',
  },
  {
    id: 'kainchi-morning',
    src: '/images/kainchi-dham-morning.webp',
    width: 960,
    height: 720,
    caption: {
      hi: 'कैंची धाम आश्रम एवं हनुमान मंदिर — प्रातःकालीन दर्शन',
      en: 'Kainchi Dham Ashram & Hanuman Temple — Morning Darshan',
      gu: 'કૈંચી ધામ આશ્રમ અને હનુમાન મંદિર — પ્રાતઃકાળના દર્શન',
    },
    alt: {
      hi: 'पहाड़ियों के बीच स्थित कैंची धाम आश्रम और हनुमान मंदिर का प्रातःकालीन दृश्य',
      en: 'Early morning view of Kainchi Dham Ashram and Hanuman temple in the hills of Nainital',
      gu: 'પર્વતો વચ્ચે આવેલા કૈંચી ધામ આશ્રમ અને હનુમાન મંદિરનું પ્રાતઃકાળનું દૃશ્ય',
    },
    credit: '25 Cents FC · CC BY-SA 3.0',
  },
  {
    id: 'vrindavan-samadhi',
    src: '/images/vrindavan-samadhi-mandir.webp',
    width: 720,
    height: 1087,
    caption: {
      hi: 'श्री नीम करोली बाबा समाधि मंदिर, वृंदावन आश्रम',
      en: 'Neem Karoli Baba Samadhi Mandir, Vrindavan Ashram',
      gu: 'શ્રી નીમ કરોલી બાબા સમાધિ મંદિર, વૃંદાવન આશ્રમ',
    },
    alt: {
      hi: 'वृंदावन आश्रम में स्थित श्री नीम करोली बाबा का श्वेत संगमरमर समाधि मंदिर',
      en: 'White marble Samadhi Mandir of Neem Karoli Baba at Vrindavan Ashram',
      gu: 'વૃંદાવન આશ્રમમાં આવેલું શ્રી નીમ કરોલી બાબાનું સમાધિ મંદિર',
    },
    credit: 'Ekabhishek · CC BY-SA 4.0',
  },
];

const copy = {
  hi: {
    introKicker: 'हमारे प्रेरणास्रोत · कैंची धाम एवं वृंदावन',
    introHeading: 'हमारे प्रेरणास्रोत – नीम करोली बाबा महाराज जी',
    introBody:
      'नीम करोली बाबा, जिन्हें भक्त प्रेम से महाराज जी कहते हैं, सादगी, करुणा, निःस्वार्थ सेवा और निरंतर ईश्वर-स्मरण के जीवंत प्रतीक के रूप में पूजे जाते हैं। यह मंच उन्हीं के प्रेम और राम नाम स्मरण के संदेश को समर्पित एक विनम्र डिजिटल सेवा है।',
    introNote: 'यह स्वतंत्र भक्ति पहल किसी आश्रम या ट्रस्ट की आधिकारिक वेबसाइट नहीं है।',
    explore: 'भक्ति शिक्षाएँ पढ़ें ↗',
    galleryKicker: 'पावन दर्शन संग्रह',
    galleryHeading: 'महाराज जी दर्शन गैलरी',
    galleryIntro:
      'महाराज जी की प्रमाणित ऐतिहासिक छवियाँ तथा कैंची धाम और वृंदावन समाधि मंदिर के शांत दर्शन। किसी भी छवि पर क्लिक कर बड़े रूप में दर्शन करें।',
    inspirationKicker: 'राम नाम स्मरण · वैश्विक डिजिटल सेवा',
    inspirationHeading: 'बाबाजी की प्रेरणा, श्री राम का नाम',
    inspirationBody:
      'इस वैश्विक राम नाम संकल्प अभियान का सरल उद्देश्य यह है कि भारत और विश्व के किसी भी कोने में बैठे भक्त बिना किसी बाधा, विज्ञापन या शुल्क के एक साथ जुड़कर श्री राम नाम का स्मरण कर सकें।',
    inspirationSub: 'प्रत्येक जाप एक सचेत प्रार्थना है — 108 जाप एक माला और एक डिजिटल ज्योति पूर्ण करते हैं।',
    startSankalp: 'संकल्प शुरू करें ↗',
    library: 'भक्ति पुस्तकालय',
    libraryText: 'मंत्र, अर्थ और आपके निजी बुकमार्क के साथ खोजने योग्य भक्ति संग्रह।',
    openLibrary: 'पुस्तकालय खोलें ↗',
    globalTitle: 'वैश्विक राम नाम संकल्प',
    globalCardText: 'संपूर्ण विश्व के साधकों द्वारा स्वेच्छा से दर्ज किए गए सामूहिक जाप आँकड़े देखें।',
    viewGlobal: 'सामूहिक संख्या देखें ↗',
    close: 'दर्शन बंद करें',
  },
  en: {
    introKicker: 'OUR INSPIRATION · KAINCHI DHAM & VRINDAVAN',
    introHeading: 'हमारे प्रेरणास्रोत – नीम करोली बाबा महाराज जी',
    introBody:
      'Neem Karoli Baba, lovingly remembered by devotees as Maharaj Ji, continues to inspire hearts across the world towards unconditional love, selfless seva, and constant remembrance of Shri Ram. This platform is an independent devotional offering dedicated to His message.',
    introNote: 'This independent devotional seva is not an official website of any ashram or trust.',
    explore: 'Explore reflections ↗',
    galleryKicker: 'SACRED DARSHAN GALLERY',
    galleryHeading: 'Maharaj Ji Darshan Gallery',
    galleryIntro:
      'Verified historical photographs of Maharaj Ji alongside serene views of Kainchi Dham and Vrindavan Samadhi Mandir. Select any frame for quiet darshan.',
    inspirationKicker: 'GLOBAL RAM NAAM SANKALP ABHIYAN',
    inspirationHeading: 'बाबाजी की प्रेरणा, श्री राम का नाम',
    inspirationBody:
      'The purpose of this global digital Sankalp is simple: to offer a peaceful, barrier-free sanctuary where devotees of Neem Karoli Baba in India and around the world can chant Shri Ram Naam together, free of advertisements or commercial distractions.',
    inspirationSub: 'Every intentional tap records one naam — 108 chants complete one Mala and illuminate one Digital Jyoti.',
    startSankalp: 'Begin 40-day Sankalp ↗',
    library: 'Bhakti library',
    libraryText: 'A searchable collection of devotional mantras, meanings and personal bookmarks.',
    openLibrary: 'Open library ↗',
    globalTitle: 'Global Ram Naam Sankalp',
    globalCardText: 'View the shared aggregate Jaap counter contributed voluntarily by signed-in devotees.',
    viewGlobal: 'View community total ↗',
    close: 'Close darshan',
  },
  gu: {
    introKicker: 'આપણા પ્રેરણાસ્રોત · કૈંચી ધામ અને વૃંદાવન',
    introHeading: 'हमारे प्रेरणास्रोत – नीम करोली बाबा महाराज जी',
    introBody:
      'નીમ કરોલી બાબા, જેમને ભક્તો પ્રેમથી મહારાજજી કહે છે, તેઓ પ્રેમ, નિઃસ્વાર્થ સેવા અને સતત ઈશ્વર સ્મરણની જીવંત પ્રેરણા છે. આ મંચ તેમના જ પ્રેમ અને રામ નામ સ્મરણના સંદેશને સમર્પિત એક વિનમ્ર ડિજિટલ સેવા છે.',
    introNote: 'આ સ્વતંત્ર ભક્તિ પહેલ કોઈ આશ્રમ કે ટ્રસ્ટની સત્તાવાર વેબસાઇટ નથી.',
    explore: 'ભક્તિ પ્રેરણા વાંચો ↗',
    galleryKicker: 'પાવન દર્શન સંગ્રહ',
    galleryHeading: 'મહારાજજી દર્શન ગેલેરી',
    galleryIntro:
      'મહારાજજીની પ્રમાણિત ઐતિહાસિક તસવીરો તથા કૈંચી ધામ અને વૃંદાવન સમાધિ મંદિરના શાંત દર્શન. મોટું દૃશ્ય જોવા કોઈપણ તસવીર પસંદ કરો.',
    inspirationKicker: 'રામ નામ સ્મરણ · વૈશ્વિક ડિજિટલ સેવા',
    inspirationHeading: 'बाबाजी की प्रेरणा, श्री राम का नाम',
    inspirationBody:
      'આ વૈશ્વિક રામ નામ સંકલ્પ અભિયાનનો સરળ હેતુ એ છે કે ભારત અને વિશ્વના કોઈપણ ખૂણે રહેલા ભક્તો કોઈપણ અવરોધ, જાહેરાત કે શુલ્ક વગર એકસાથે જોડાઈને શ્રી રામ નામનું સ્મરણ કરી શકે.',
    inspirationSub: 'દરેક જાપ એક સભાન પ્રાર્થના છે — 108 જાપ એક માળા અને એક ડિજિટલ જ્યોતિ પૂર્ણ કરે છે.',
    startSankalp: 'સંકલ્પ શરૂ કરો ↗',
    library: 'ભક્તિ ગ્રંથાલય',
    libraryText: 'મંત્ર, અર્થ અને તમારા વ્યક્તિગત બુકમાર્ક સાથે શોધી શકાય તેવું ભક્તિ ગ્રંથાલય.',
    openLibrary: 'ગ્રંથાલય ખોલો ↗',
    globalTitle: 'વૈશ્વિક રામ નામ સંકલ્પ',
    globalCardText: 'વિશ્વભરના ભક્તો દ્વારા સ્વેચ્છાએ નોંધાયેલ સામૂહિક જાપ આંકડા જુઓ.',
    viewGlobal: 'સામૂહિક સંખ્યા જુઓ ↗',
    close: 'દર્શન બંધ કરો',
  },
} as const;

export default function MaharajDarshan({ language }: { language: Language }) {
  const t = copy[language];
  const [activeItem, setActiveItem] = useState<DarshanItem | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!activeItem) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = requestAnimationFrame(() => lightboxCloseRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setActiveItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      requestAnimationFrame(() => previousFocus?.focus());
    };
  }, [activeItem]);

  return (
    <>
      {/* A. Maharaj Ji Introduction Section */}
      <section className="section maharaj-intro-section" id="maharaj">
        <div className="section-heading">
          <span className="section-kicker">{t.introKicker}</span>
          <h2 lang="hi">{t.introHeading}</h2>
        </div>
        <div className="maharaj-tribute">
          <figure className="maharaj-portrait-card">
            <div className="maharaj-portrait-frame">
              <Image
                src="/images/maharaj-ji-blessing.webp"
                alt={darshanItems[1].alt[language]}
                width={450}
                height={700}
                sizes="(max-width: 560px) 240px, 290px"
                className="maharaj-portrait-image"
              />
            </div>
            <figcaption className="devotional-caption">
              <strong>श्री नीम करोली बाबा महाराज जी</strong>
              <span>{darshanItems[1].caption[language]}</span>
            </figcaption>
          </figure>
          <div className="maharaj-tribute-copy">
            <span className="section-kicker">LOVE · SERVE · REMEMBER GOD</span>
            <h3>श्री नीम करोली बाबा महाराज जी</h3>
            <p>{t.introBody}</p>
            <p className="maharaj-motto">सबको प्यार करो · सबकी सेवा करो · राम नाम लो</p>
            <p className="maharaj-disclaimer">{t.introNote}</p>
            <a className="text-action" href="#maharaj-ji-library">{t.explore}</a>
          </div>
        </div>
      </section>

      {/* B. Maharaj Ji Darshan Gallery */}
      <section className="section phase-tint darshan-gallery-section" id="darshan-gallery">
        <div className="darshan-gallery-inner">
          <div className="section-heading">
            <span className="section-kicker">{t.galleryKicker}</span>
            <h2>{t.galleryHeading}</h2>
            <p>{t.galleryIntro}</p>
          </div>
          <div className="darshan-grid">
            {darshanItems.map((item) => (
              <figure className="darshan-card" key={item.id}>
                <button
                  type="button"
                  className="darshan-image-button"
                  onClick={() => setActiveItem(item)}
                  aria-label={item.caption[language]}
                >
                  <Image
                    src={item.src}
                    alt={item.alt[language]}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 560px) 92vw, (max-width: 900px) 45vw, 310px"
                    className="darshan-image"
                  />
                </button>
                <figcaption className="darshan-caption">
                  <strong>{item.caption[language]}</strong>
                  <small>{item.credit}</small>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* C. Maharaj Ji Inspiration Section */}
      <section className="section future-section" id="maharaj-inspiration">
        <div className="inspiration-feature">
          <div className="inspiration-copy">
            <span className="section-kicker">{t.inspirationKicker}</span>
            <h2 lang="hi">{t.inspirationHeading}</h2>
            <p>{t.inspirationBody}</p>
            <p className="inspiration-sub">{t.inspirationSub}</p>
            <a className="text-action" href="#sankalp">{t.startSankalp}</a>
          </div>
          <figure className="inspiration-frame-card">
            <div className="devotional-frame">
              <Image
                src="/images/maharaj-ji-murti-kainchi.webp"
                alt={darshanItems[2].alt[language]}
                width={720}
                height={715}
                sizes="(max-width: 560px) 90vw, 360px"
                className="devotional-image"
              />
            </div>
            <figcaption className="devotional-caption">
              <strong>{darshanItems[2].caption[language]}</strong>
              <span>{darshanItems[2].credit}</span>
            </figcaption>
          </figure>
        </div>

        <div className="future-grid">
          <article className="future-card">
            <div className="future-icon"><BookOpen /></div>
            <div>
              <span className="section-kicker">MAHARAJ JI</span>
              <h3>श्री नीम करोली बाबा</h3>
              <p>{t.introNote}</p>
              <a className="text-action" href="#maharaj-ji-library">{t.explore}</a>
            </div>
          </article>
          <article className="future-card">
            <div className="future-icon"><Moon /></div>
            <div>
              <span className="section-kicker">DEVOTIONAL READING</span>
              <h3>{t.library}</h3>
              <p>{t.libraryText}</p>
              <a className="text-action" href="#bhakti-library-expanded">{t.openLibrary}</a>
            </div>
          </article>
          <article className="future-card">
            <div className="future-icon"><Globe2 /></div>
            <div>
              <span className="section-kicker">TOGETHER IN REMEMBRANCE</span>
              <h3>{t.globalTitle}</h3>
              <p>{t.globalCardText}</p>
              <a className="text-action" href="#global-ram-naam">{t.viewGlobal}</a>
            </div>
          </article>
        </div>
      </section>

      {activeItem && (
        <div
          className="modal-backdrop darshan-lightbox-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActiveItem(null);
          }}
        >
          <div className="darshan-lightbox" role="dialog" aria-modal="true" aria-label={activeItem.caption[language]}>
            <button ref={lightboxCloseRef} type="button" className="modal-close" onClick={() => setActiveItem(null)} aria-label={t.close}>
              <X size={18} />
            </button>
            <div className="darshan-lightbox-img-wrap">
              <Image
                src={activeItem.src}
                alt={activeItem.alt[language]}
                width={activeItem.width}
                height={activeItem.height}
                sizes="90vw"
                className="darshan-lightbox-img"
              />
            </div>
            <p className="darshan-lightbox-caption">
              <Sparkles size={14} aria-hidden="true" />
              <span>{activeItem.caption[language]}</span>
            </p>
            <small className="darshan-lightbox-credit">{activeItem.credit}</small>
          </div>
        </div>
      )}
    </>
  );
}
