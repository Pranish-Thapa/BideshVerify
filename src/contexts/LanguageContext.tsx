import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

export type Language = 'en' | 'ne'

interface LanguageContextValue {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
}

const translations: Record<string, { en: string; ne: string }> = {
  // Navbar
  'nav.home': { en: 'Home', ne: 'गृहपृष्ठ' },
  'nav.check': { en: 'Check Offer', ne: 'प्रस्ताव जाँच्नुहोस्' },
  'nav.dashboard': { en: 'Dashboard', ne: 'ड्यासबोर्ड' },
  'nav.login': { en: 'Sign In', ne: 'लग इन' },
  'nav.signup': { en: 'Sign Up', ne: 'साइन अप' },
  'nav.logout': { en: 'Log Out', ne: 'लग आउट' },
  'nav.locker': { en: 'Evidence Locker', ne: 'प्रमाण भण्डार' },
  'nav.verify': { en: 'Verify Offer', ne: 'प्रस्ताव प्रमाणित गर्नुहोस्' },
  'nav.how': { en: 'How It Works', ne: 'यसले कसरी काम गर्छ' },
  'nav.evidence': { en: 'Evidence', ne: 'प्रमाण' },
  'nav.about': { en: 'About', ne: 'हाम्रोबारे' },
  'nav.vacancies': { en: 'Vacancy Search', ne: 'रिक्त पद खोज' },
  'nav.agencies': { en: 'Agencies', ne: 'एजेन्सीहरू' },
  'nav.riskGuide': { en: 'Risk Guide', ne: 'जोखिम मार्गदर्शन' },

  // Hero
  'hero.title': { en: 'Verify Before You Go.', ne: 'जानु अघि प्रमाणित गर्नुहोस्।' },
  'hero.subtitle': {
    en: 'Check foreign employment offers, recruitment agencies, salaries, and contract signals before you make a life-changing decision.',
    ne: 'जीवन बदल्ने निर्णय गर्नु अघि विदेशी रोजगार प्रस्ताव, भर्ती एजेन्सी, तलब र सम्झौताका संकेतहरू जाँच्नुहोस्।',
  },
  'hero.cta.primary': { en: 'Verify an Offer', ne: 'प्रस्ताव प्रमाणित गर्नुहोस्' },
  'hero.cta.secondary': { en: 'See How It Works', ne: 'कसरी काम गर्छ हेर्नुहोस्' },
  'hero.badge': {
    en: 'Independent verification for Nepali workers',
    ne: 'नेपाली कामदारहरूका लागि स्वतन्त्र प्रमाणीकरण',
  },

  // Common
  'common.back': { en: 'Back', ne: 'पछाडि' },
  'common.retry': { en: 'Try Again', ne: 'पुनः प्रयास गर्नुहोस्' },
  'common.loading': { en: 'Loading…', ne: 'लोड हुँदै…' },
  'common.source': { en: 'Source', ne: 'स्रोत' },
  'common.checked': { en: 'Checked', ne: 'जाँच गरिएको' },
  'common.status': { en: 'Status', ne: 'स्थिति' },

  // Home
  'home.hero.title': { en: 'Going abroad for work? Verify before you pay.', ne: 'विदेश काम गर्न जाँदै हुनुहुन्छ? भुक्तानी गर्नु अघि जाँच्नुहोस्।' },
  'home.hero.subtitle': { en: 'BideshVerify helps Nepali workers identify warning signals in a foreign-employment job offer before paying a manpower agency.', ne: 'बिदेशभेरिफाईले नेपाली कामदारहरूलाई म्यानपावर एजेन्सीलाई भुक्तानी गर्नु अघि विदेशी रोजगार प्रस्तावमा चेतावनी संकेतहरू पहिचान गर्न मद्दत गर्दछ।' },
  'home.cta': { en: 'Check My Job Offer', ne: 'मेरो जागिर प्रस्ताव जाँच्नुहोस्' },
  'home.how.title': { en: 'How it works', ne: 'यसले कसरी काम गर्छ' },
  'home.how.upload': { en: 'Upload', ne: 'अपलोड' },
  'home.how.extract': { en: 'Extract', ne: 'निकाल्नुहोस्' },
  'home.how.verify': { en: 'Verify', ne: 'जाँच गर्नुहोस्' },
  'home.how.understand': { en: 'Understand Risk', ne: 'जोखिम बुझ्नुहोस्' },
  'home.how.decide': { en: 'Decide', ne: 'निर्णय गर्नुहोस्' },

  // Intake
  'check.title': { en: 'Check Your Job Offer', ne: 'तपाईंको जागिर प्रस्ताव जाँच्नुहोस्' },
  'check.subtitle': { en: 'Upload your offer document, paste the text, or enter the details manually.', ne: 'तपाईंको प्रस्ताव कागजात अपलोड गर्नुहोस्, पाठ टाँस्नुहोस्, वा विवरणहरू म्यानुअल रूपमा प्रविष्ट गर्नुहोस्।' },
  'check.upload': { en: 'Upload your job offer', ne: 'तपाईंको जागिर प्रस्ताव अपलोड गर्नुहोस्' },
  'check.upload.hint': { en: 'Drop a PDF or image here, or choose a file. Supported: PDF, JPG, PNG. Max 10MB.', ne: 'PDF वा छवि यहाँ राख्नुहोस्, वा फाइल छान्नुहोस्। समर्थित: PDF, JPG, PNG। अधिकतम १०MB।' },
  'check.browse': { en: 'Browse Files', ne: 'फाइलहरू ब्राउज गर्नुहोस्' },
  'check.manual': { en: 'Enter Manually', ne: 'म्यानुअल रूपमा प्रविष्ट गर्नुहोस्' },
  'check.paste': { en: 'Paste Offer Text', ne: 'प्रस्ताव पाठ टाँस्नुहोस्' },
  'check.demo': { en: 'Try a Demo Scenario', ne: 'डेमो परिदृश्य प्रयास गर्नुहोस्' },
  'check.browse.file': { en: 'Browse Files', ne: 'फाइलहरू ब्राउज गर्नुहोस्' },
  'check.how_works': { en: 'How It Works', ne: 'यसले कसरी काम गर्छ' },
  'check.disclaimer.pay': { en: 'BideshVerify identifies risk signals. It does not determine whether an offer is fraudulent or guaranteed safe.', ne: 'बिदेशभेरिफाईले जोखिम संकेतहरू पहिचान गर्दछ। यसले कुनै प्रस्ताव ठगी हो वा सुरक्षित छ भनी निर्धारण गर्दैन।' },

  // Form
  'form.country': { en: 'Country', ne: 'देश' },
  'form.job': { en: 'Job / Position', ne: 'काम / पद' },
  'form.salary': { en: 'Salary', ne: 'तलब' },
  'form.currency': { en: 'Currency', ne: 'मुद्रा' },
  'form.employer': { en: 'Employer', ne: 'रोजगारदाता' },
  'form.agency': { en: 'Recruitment Agency', ne: 'भर्ती एजेन्सी' },
  'form.fee': { en: 'Recruitment Fee (NPR)', ne: 'भर्ती शुल्क (रुपैयाँ)' },
  'form.date': { en: 'Offer / Contract Date', ne: 'प्रस्ताव / सम्झौता मिति' },
  'form.contract': { en: 'Important Contract Text', ne: 'महत्वपूर्ण सम्झौता पाठ' },
  'form.submit': { en: 'Continue to Verification', ne: 'जाँचमा जारी राख्नुहोस्' },

  // Verification
  'verification.title': { en: 'Verifying Your Offer', ne: 'तपाईंको प्रस्ताव जाँच गर्दै' },
  'verification.checking': { en: 'Checking available information…', ne: 'उपलब्ध जानकारी जाँच गर्दै…' },
  'verification.preparing': { en: 'Preparing your result…', ne: 'तपाईंको नतिजा तयार गर्दै…' },

  // Result
  'result.risk': { en: 'Risk Level', ne: 'जोखिम स्तर' },
  'result.green': { en: 'GREEN — Lower risk signals', ne: 'हरियो — कम जोखिम संकेत' },
  'result.amber': { en: 'AMBER — Review carefully', ne: 'पहेंलो — ध्यानपूर्वक समीक्षा गर्नुहोस्' },
  'result.red': { en: 'RED — High-risk signals, verify before paying', ne: 'रातो — उच्च जोखिम संकेत, भुक्तानी अघि जाँच गर्नुहोस्' },
  'result.why': { en: 'Why did we get this result?', ne: 'हामीले यो नतिजा किन पायौं?' },
  'result.next': { en: 'What should you do next?', ne: 'तपाईंले अब के गर्नुपर्छ?' },
  'result.responsible': { en: 'This result identifies risk signals and does not prove fraud.', ne: 'यो नतिजाले जोखिम संकेतहरू पहिचान गर्दछ र ठगी प्रमाणित गर्दैन।' },
  'result.dofe': { en: 'DoFE Verification', ne: 'DoFE जाँच' },
  'result.save': { en: 'Save to Evidence Locker', ne: 'प्रमाण भण्डारमा सुरक्षित गर्नुहोस्' },
  'result.share': { en: 'Share with Family', ne: 'परिवारसँग साझेदारी गर्नुहोस्' },

  // Evidence Locker
  'locker.title': { en: 'Evidence Locker', ne: 'प्रमाण भण्डार' },
  'locker.empty': { en: 'No reports saved yet.', ne: 'अहिलेसम्म कुनै रिपोर्ट सुरक्षित छैन।' },

  // Dashboard
  'dashboard.title': { en: 'Dashboard', ne: 'ड्यासबोर्ड' },
  'dashboard.recent': { en: 'Recent Verification Checks', ne: 'भर्खरका जाँचहरू' },

  // Share
  'share.title': { en: 'Share Verification Report', ne: 'जाँच रिपोर्ट साझेदारी गर्नुहोस्' },
  'share.copy': { en: 'Copy Share Link', ne: 'साझेदारी लिंक प्रतिलिपि गर्नुहोस्' },
  'share.copied': { en: 'Link copied!', ne: 'लिंक प्रतिलिपि भयो!' },
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

const STORAGE_KEY = 'bidhesh_language'

function readStoredLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'ne' ? 'ne' : 'en'
  } catch {
    // Private-mode / storage-disabled browsers fall back to English
    return 'en'
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage)

  const setLanguage = (lang: Language) => {
    setLanguageState(lang)
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Persistence is best-effort only
    }
  }

  // Keep the document language in sync for screen readers and font selection
  useEffect(() => {
    document.documentElement.lang = language === 'ne' ? 'ne' : 'en'
  }, [language])

  const t = (key: string): string => {
    const entry = translations[key]
    if (!entry) return key
    return entry[language]
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

// Exposed for tests: the full translation table must stay in sync across locales.
export { translations }

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}