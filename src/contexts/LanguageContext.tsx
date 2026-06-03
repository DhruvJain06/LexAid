import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';

export type Lang = 'en' | 'hi';

// ── UI Translation dictionary ─────────────────────────────────────
const DICT: Record<string, Record<Lang, string>> = {
  // Navbar
  'nav.home':              { en: 'Home',              hi: 'होम' },
  'nav.askAI':             { en: 'Ask Legal AI',      hi: 'AI से पूछें' },
  'nav.getHelp':           { en: 'Get Help',          hi: 'सहायता लें' },
  'nav.subscribe':         { en: 'Premium',           hi: 'प्रीमियम' },
  'nav.docReview':         { en: 'Doc Review',        hi: 'दस्तावेज़ समीक्षा' },
  'nav.dashboard':         { en: 'My Dashboard',      hi: 'मेरा डैशबोर्ड' },
  'nav.appointments':      { en: 'My Appointments',   hi: 'मेरी अपॉइंटमेंट' },
  'nav.consultation':      { en: 'My Consultation',   hi: 'मेरी सलाह' },
  'nav.login':             { en: 'Login',             hi: 'लॉगिन' },
  'nav.logout':            { en: 'Logout',            hi: 'लॉगआउट' },

  // Consult / Triage page
  'triage.title':          { en: 'Describe Your Legal Problem', hi: 'अपनी कानूनी समस्या बताएं' },
  'triage.badge':          { en: 'AI Triage',         hi: 'AI विश्लेषण' },
  'triage.subtitle':       { en: 'Our AI classifies your situation into the right legal domain and recommends specialised lawyers. Be as detailed as possible for the most accurate analysis.', hi: 'हमारा AI आपकी स्थिति को सही कानूनी क्षेत्र में वर्गीकृत करता है और विशेषज्ञ वकीलों की सिफारिश करता है। सटीक विश्लेषण के लिए अधिक से अधिक विवरण दें।' },
  'triage.label':          { en: 'Describe your legal situation in detail', hi: 'अपनी कानूनी स्थिति विस्तार से बताएं' },
  'triage.placeholder':    { en: 'e.g. My landlord is refusing to return my security deposit…', hi: 'जैसे: मेरे मकान मालिक ने मेरी सुरक्षा जमा राशि वापस करने से मना कर दिया…' },
  'triage.analyze':        { en: '🔍 Analyze My Case', hi: '🔍 मेरा केस विश्लेषण करें' },
  'triage.analyzing':      { en: 'Analyzing your case', hi: 'आपका केस विश्लेषण हो रहा है' },
  'triage.minChars':       { en: 'Please describe your legal problem in at least 20 characters.', hi: 'कृपया अपनी कानूनी समस्या कम से कम 20 अक्षरों में बताएं।' },
  'triage.findLawyers':    { en: 'Find Specialists →', hi: 'विशेषज्ञ खोजें →' },
  'triage.domainDetected': { en: 'Detected Domain:', hi: 'पहचाना गया क्षेत्र:' },
  'triage.aiConfidence':   { en: 'AI Confidence',    hi: 'AI विश्वास' },
  'triage.aiSummary':      { en: 'AI Summary:',      hi: 'AI सारांश:' },
  'triage.analysisComplete': { en: '🔍 Triage Analysis Complete', hi: '🔍 विश्लेषण पूरा हुआ' },

  // Voice input
  'voice.speak':           { en: 'Speak now…',        hi: 'अभी बोलें…' },
  'voice.listening':       { en: 'Listening…',        hi: 'सुन रहा हूं…' },
  'voice.startVoice':      { en: 'Speak your query',  hi: 'अपनी बात बोलें' },
  'voice.stopVoice':       { en: 'Stop recording',    hi: 'रिकॉर्डिंग बंद करें' },
  'voice.processing':      { en: 'Processing audio…', hi: 'ऑडियो प्रोसेस हो रहा है…' },
  'voice.notSupported':    { en: 'Voice input not supported in this browser. Try Chrome.', hi: 'इस ब्राउज़र में आवाज़ इनपुट नहीं है। Chrome आज़माएं।' },
  // Voice output (TTS)
  'voice.readAloud':       { en: 'Read aloud',        hi: 'ज़ोर से पढ़ें' },
  'voice.stopSpeaking':    { en: 'Stop speaking',     hi: 'बोलना बंद करें' },
  'voice.voiceMode':       { en: 'Voice mode — auto-reads AI replies', hi: 'वॉयस मोड — AI उत्तर अपने आप पढ़े' },
  'voice.voiceModeOn':     { en: 'Voice mode on',     hi: 'वॉयस मोड चालू' },
  'voice.voiceModeOff':    { en: 'Voice mode off',    hi: 'वॉयस मोड बंद' },

  // Document upload
  'doc.upload':            { en: 'Upload Document',   hi: 'दस्तावेज़ अपलोड करें' },
  'doc.hint':              { en: 'PDF or image (JPG, PNG) — text will be extracted automatically', hi: 'PDF या छवि (JPG, PNG) — टेक्स्ट अपने आप निकाला जाएगा' },
  'doc.extracting':        { en: 'Extracting text…',  hi: 'टेक्स्ट निकाला जा रहा है…' },
  'doc.extracted':         { en: 'Document text extracted and added to your description.', hi: 'दस्तावेज़ का टेक्स्ट आपके विवरण में जोड़ा गया।' },
  'doc.error':             { en: 'Could not extract text from document.', hi: 'दस्तावेज़ से टेक्स्ट नहीं निकाला जा सका।' },
  'doc.remove':            { en: 'Remove',            hi: 'हटाएं' },
  'doc.attached':          { en: 'Document attached', hi: 'दस्तावेज़ जुड़ा हुआ है' },

  // Chat page
  'chat.placeholder':      { en: 'Ask a legal question…', hi: 'कानूनी सवाल पूछें…' },
  'chat.send':             { en: 'Send',              hi: 'भेजें' },
  'chat.title':            { en: 'Ask Legal AI',      hi: 'AI से कानूनी सवाल पूछें' },

  // Language toggle
  'lang.switch':           { en: 'हिं',               hi: 'EN' },
  'lang.tooltip':          { en: 'Switch to Hindi',   hi: 'English में बदलें' },

  // Disclaimer
  'disclaimer':            { en: '⚠️ This AI analysis is for informational purposes only. Consult a qualified advocate for legal advice.', hi: '⚠️ यह AI विश्लेषण केवल जानकारी के लिए है। कानूनी सलाह के लिए किसी योग्य वकील से परामर्श करें।' },
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  translateToEnglish: (text: string) => Promise<string>;
  translateFromEnglish: (text: string) => Promise<string>;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k,
  translateToEnglish: async (t) => t,
  translateFromEnglish: async (t) => t,
});

const _supa = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
);

async function googleTranslate(text: string, target: string, source?: string): Promise<string> {
  if (!text.trim()) return text;
  try {
    const { data, error } = await _supa.functions.invoke('google-text-translation', {
      body: { q: text, target, source },
    });
    if (error) return text;
    return data?.data?.translations?.[0]?.translatedText ?? text;
  } catch {
    return text;
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    return (localStorage.getItem('lexaid_lang') as Lang) ?? 'en';
  });

  useEffect(() => {
    localStorage.setItem('lexaid_lang', lang);
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);

  const t = (key: string): string => {
    const entry = DICT[key];
    if (!entry) return key;
    return entry[lang] ?? entry['en'] ?? key;
  };

  const translateToEnglish = async (text: string): Promise<string> => {
    if (lang === 'en') return text;
    return googleTranslate(text, 'en', 'hi');
  };

  const translateFromEnglish = async (text: string): Promise<string> => {
    if (lang === 'en') return text;
    return googleTranslate(text, 'hi', 'en');
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, translateToEnglish, translateFromEnglish }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
