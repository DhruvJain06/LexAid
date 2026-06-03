/**
 * LexAid API — fully self-contained mock layer.
 * All data is persisted in localStorage. No backend required.
 * Streaming chat is simulated with realistic legal content + citations.
 */

import { createClient } from '@supabase/supabase-js';

// ── Types ────────────────────────────────────────────────────────
export interface User {
  id: number;
  email: string;
  full_name: string;
  role: 'citizen' | 'lawyer';
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Lawyer {
  id: number;
  name: string;
  email: string;
  specialization: string;
  experience_years: number;
  bar_council_id: string;
  bio: string;
  is_verified: boolean;
  urgency_queue_score: number;
}

export interface TriageResult {
  domain: string;
  confidence: number;
  summary: string;
}

export interface BookingResponse {
  room_id: string;
  consultation_id: number;
  message: string;
}

export interface Consultation {
  id: number;
  room_id: string;
  client_id: number;
  lawyer_id: number;
  domain: string;
  status: 'pending' | 'active' | 'completed';
  transcript: string;
  case_brief: string;
  match_score: number;
  created_at: string;
}

export interface DashboardEntry {
  consultation_id: number;
  room_id: string;
  client_id: number;
  lawyer_id: number;
  domain: string;
  status: string;
  match_score: number;
  case_brief: string;
}

export interface AuditResult {
  is_compliant: boolean;
  flags: string[];
  case_brief: string;
}

export interface Citation {
  source: string;
  section?: string;
  snippet?: string;
}

export interface LegalAct {
  id: string;
  title: string;
  short_title: string;
  year: number;
  domain: string;
  sections: number;
  description: string;
}

// ── Session ──────────────────────────────────────────────────────
export interface Session {
  token: string | null;
  email: string | null;
  role: string | null;
  userId: number | null;
}

export function getSession(): Session {
  try {
    const raw = sessionStorage.getItem('lexaid_session');
    if (raw) return JSON.parse(raw) as Session;
  } catch { /* ignore */ }
  return { token: null, email: null, role: null, userId: null };
}

export function setSession(token: string, user: User): void {
  const s: Session = { token, email: user.email, role: user.role, userId: user.id };
  sessionStorage.setItem('lexaid_session', JSON.stringify(s));
}

export function clearSession(): void {
  sessionStorage.removeItem('lexaid_session');
}

// ── Mock DB helpers (localStorage) ───────────────────────────────
function dbGet<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) ?? '[]') as T[]; }
  catch { return []; }
}
function dbSet<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}
function delay(ms: number) { return new Promise<void>((r) => setTimeout(r, ms)); }

// ── Seeded lawyers ────────────────────────────────────────────────
export const SEED_LAWYERS: Lawyer[] = [
  { id: 1, name: 'Adv. Priya Sharma', email: 'priya@lexaid.in', specialization: 'Criminal Law', experience_years: 14, bar_council_id: 'DBC/2010/1234', bio: 'Senior advocate specialising in criminal defence and bail applications before Delhi High Court and Supreme Court. Over 400 successful bail matters.', is_verified: true, urgency_queue_score: 0.95 },
  { id: 2, name: 'Adv. Rajesh Verma', email: 'rajesh@lexaid.in', specialization: 'Property Law', experience_years: 18, bar_council_id: 'MBC/2006/5678', bio: 'Expert in property disputes, title verification, and RERA matters across Maharashtra. Former deputy registrar with deep documentation expertise.', is_verified: true, urgency_queue_score: 0.91 },
  { id: 3, name: 'Adv. Sunita Nair', email: 'sunita@lexaid.in', specialization: 'Family Law', experience_years: 11, bar_council_id: 'KBC/2013/9012', bio: 'Compassionate family law practitioner handling divorce, custody, and domestic violence cases in Karnataka. DLSA empanelled advocate.', is_verified: true, urgency_queue_score: 0.88 },
  { id: 4, name: 'Adv. Arjun Mehta', email: 'arjun@lexaid.in', specialization: 'Consumer Law', experience_years: 9, bar_council_id: 'GBC/2015/3456', bio: 'Consumer rights champion with 250+ cases before District Consumer Forums and NCDRC. Specialist in e-commerce fraud and insurance claim disputes.', is_verified: true, urgency_queue_score: 0.86 },
  { id: 5, name: 'Adv. Kavita Reddy', email: 'kavita@lexaid.in', specialization: 'RTI', experience_years: 7, bar_council_id: 'TBC/2017/7890', bio: 'RTI activist-turned-advocate. Filed 1,200+ RTI applications and represented applicants in CIC appeals. Transparency and accountability expert.', is_verified: true, urgency_queue_score: 0.83 },
  { id: 6, name: 'Adv. Vikram Singh', email: 'vikram@lexaid.in', specialization: 'Criminal Law', experience_years: 22, bar_council_id: 'PBC/2002/2345', bio: 'Veteran criminal lawyer with extensive experience in sessions courts and High Court. Handled high-profile IPC 498A and POCSO cases in Punjab.', is_verified: true, urgency_queue_score: 0.82 },
  { id: 7, name: 'Adv. Meena Pillai', email: 'meena@lexaid.in', specialization: 'Property Law', experience_years: 13, bar_council_id: 'KBC/2011/6789', bio: 'Specialist in landlord-tenant disputes, lease agreement drafting, and stamp duty matters under Transfer of Property Act in Kerala.', is_verified: true, urgency_queue_score: 0.79 },
  { id: 8, name: 'Adv. Deepak Joshi', email: 'deepak@lexaid.in', specialization: 'Family Law', experience_years: 16, bar_council_id: 'RBC/2008/0123', bio: 'Seasoned family court practitioner in Rajasthan. Expert in Hindu Marriage Act proceedings, mutual consent divorce, and maintenance applications.', is_verified: true, urgency_queue_score: 0.77 },
  { id: 9, name: 'Adv. Anjali Gupta', email: 'anjali@lexaid.in', specialization: 'Consumer Law', experience_years: 6, bar_council_id: 'UBC/2018/4567', bio: 'Young and dynamic consumer advocate specialising in defective goods, service deficiencies, and unfair trade practices in Uttar Pradesh.', is_verified: true, urgency_queue_score: 0.74 },
  { id: 10, name: 'Adv. Suresh Kumar', email: 'suresh@lexaid.in', specialization: 'RTI', experience_years: 10, bar_council_id: 'NBC/2014/8901', bio: 'RTI and administrative law expert with experience in Central and State Information Commission proceedings across northern India.', is_verified: true, urgency_queue_score: 0.71 },
];

// ── Domain triage logic ───────────────────────────────────────────
const DOMAIN_KEYWORDS: Record<string, string[]> = {
  'Criminal Law':  [
    'arrest', 'bail', 'fir', 'police', 'ipc', 'crime', 'murder', 'theft', 'assault', '498a',
    'accused', 'crpc', 'criminal', 'jail', 'custody', 'chargesheet', 'cheating', '420',
    // Hindi keywords
    'गिरफ्तारी', 'जमानत', 'एफआईआर', 'पुलिस', 'अपराध', 'हत्या', 'चोरी', 'मारपीट',
    'आरोपी', 'जेल', 'हिरासत', 'आरोप पत्र', 'धोखाधड़ी', 'दंड संहिता',
  ],
  'Property Law':  [
    'property', 'land', 'house', 'flat', 'rent', 'landlord', 'tenant', 'deposit', 'lease',
    'mortgage', 'title', 'sale deed', 'registry', 'rera', 'builder', 'plot', 'encroachment',
    // Hindi keywords
    'संपत्ति', 'जमीन', 'मकान', 'किराया', 'मकान मालिक', 'किरायेदार', 'जमानत राशि',
    'पट्टा', 'बंधक', 'बिक्री विलेख', 'रजिस्ट्री', 'भूखंड', 'अतिक्रमण', 'बिल्डर',
  ],
  'Family Law':    [
    'divorce', 'marriage', 'custody', 'alimony', 'maintenance', 'wife', 'husband', 'domestic',
    'violence', 'dowry', 'child', 'adoption', 'separation', 'hindu marriage', 'matrimonial',
    // Hindi keywords
    'तलाक', 'विवाह', 'शादी', 'अभिरक्षा', 'गुजारा भत्ता', 'भरण पोषण', 'पत्नी', 'पति',
    'घरेलू हिंसा', 'दहेज', 'बच्चा', 'गोद लेना', 'अलगाव', 'हिंदू विवाह',
  ],
  'Consumer Law':  [
    'product', 'defective', 'consumer', 'refund', 'warranty', 'insurance', 'hospital', 'service',
    'complaint', 'fraud', 'ecommerce', 'amazon', 'flipkart', 'bank', 'chargeback',
    // Hindi keywords
    'उत्पाद', 'खराब', 'उपभोक्ता', 'वापसी', 'वारंटी', 'बीमा', 'अस्पताल', 'सेवा',
    'शिकायत', 'धोखा', 'ई-कॉमर्स', 'बैंक', 'ऑनलाइन खरीदारी',
  ],
  'RTI':           [
    'rti', 'information', 'government', 'public authority', 'officer', 'transparency',
    'application', 'file', 'records', 'pio', 'cic', 'first appeal', 'disclosure',
    // Hindi keywords
    'सूचना का अधिकार', 'आरटीआई', 'सरकार', 'सार्वजनिक प्राधिकरण', 'अधिकारी',
    'पारदर्शिता', 'आवेदन', 'फाइल', 'रिकॉर्ड', 'प्रथम अपील', 'प्रकटीकरण',
  ],
};

function classifyDomain(description: string): { domain: string; confidence: number } {
  const lower = description.toLowerCase();
  const scores: Record<string, number> = {};
  for (const [domain, keywords] of Object.entries(DOMAIN_KEYWORDS)) {
    scores[domain] = keywords.filter((k) => lower.includes(k)).length;
  }
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const topScore = sorted[0][1];
  const domain = topScore > 0 ? sorted[0][0] : 'Consumer Law';
  const confidence = topScore > 0 ? Math.min(0.65 + topScore * 0.06, 0.97) : 0.55;
  return { domain, confidence: Math.round(confidence * 100) / 100 };
}

const TRIAGE_SUMMARIES: Record<string, string> = {
  'Criminal Law':  'Your matter appears to involve criminal proceedings under the Indian Penal Code or Code of Criminal Procedure. Key considerations include applicable IPC sections, bail eligibility, and procedural rights. Immediate consultation with a criminal advocate is strongly recommended.',
  'Property Law':  'Your issue relates to immovable property rights, governed primarily by the Transfer of Property Act 1882 and applicable state registration laws. A title search and review of relevant documents would be the first step.',
  'Family Law':    'Your situation falls under personal and family law, likely governed by the Hindu Marriage Act 1955 or applicable personal laws. Courts prioritise child welfare and equitable settlements in such matters.',
  'Consumer Law':  'Your complaint appears to be a consumer dispute under the Consumer Protection Act 2019. You have the right to approach the District Consumer Disputes Redressal Commission for deficiency of service or defective goods.',
  'RTI':           'Your query relates to the Right to Information Act 2005. You can file an RTI application with the concerned Public Information Officer. First appeals go to the Appellate Authority and second appeals to the Central/State Information Commission.',
};

// ── Chat knowledge base ───────────────────────────────────────────
interface KnowledgeSubtopic {
  /** Keywords that indicate the user is asking about this specific sub-topic */
  match: string[];
  answer: string;
  citations: Citation[];
}

interface KnowledgeEntry {
  /** Short topic id for scoring */
  id: string;
  /** Every keyword token that should boost this entry's score */
  keywords: string[];
  /** Optional focused sub-topic answers keyed on specific question keywords */
  subtopics?: KnowledgeSubtopic[];
  answer: string;
  citations: Citation[];
}

// ── Knowledge base (keyword-scored matching) ───────────────────────
const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'rti',
    keywords: [
      'rti', 'right to information', 'information act', 'pio', 'public information',
      'file information', 'government information', 'cic', 'sic', 'transparency',
      'information officer', 'rtionline', 'appeal information', 'disclosure',
    ],
    answer: `The Right to Information Act, 2005 (RTI Act) empowers every Indian citizen to request information from any public authority.

**How to file an RTI application:**

1. **Identify the Public Information Officer (PIO)** of the department that holds the information you need.
2. **Write your application** — hand-written or typed — addressed to the PIO. Include:
   - Your full name and contact address
   - Clear description of the information requested
   - The time period for which information is sought
3. **Pay the fee** — ₹10 by IPO / demand draft / court fee stamp (Central Government). State governments may differ.
4. **Submit** — in person, by post, or online at https://rtionline.gov.in for Central Government departments.

**Key timelines:**
- PIO must respond within **30 days** (Section 7)
- If life or liberty is at stake: **48 hours**
- First appeal if dissatisfied: within **30 days** of receiving response
- Second appeal to CIC/SIC: within **90 days**

**Exemptions (Section 8)** include national security, Cabinet deliberations, and information that would harm third-party privacy.`,
    citations: [
      { source: 'Right to Information Act, 2005', section: 'Section 6', snippet: 'A citizen desiring to obtain any information under this Act shall make a request in writing or through electronic means in English or Hindi or in the official language of the area.' },
      { source: 'Right to Information Act, 2005', section: 'Section 7', snippet: 'Subject to the proviso to sub-section (2) of section 5, the CPIO or SPIO shall, as expeditiously as possible, provide the information within thirty days of the receipt of the request.' },
      { source: 'Right to Information Act, 2005', section: 'Section 8', snippet: 'There shall be no obligation to give any citizen information which would prejudicially affect the sovereignty and integrity of India, the security, strategic, scientific or economic interests of the State.' },
    ],
  },
  {
    id: 'consumer',
    keywords: [
      'consumer', 'consumer complaint', 'consumer forum', 'consumer protection', 'consumer court',
      'defective product', 'defective goods', 'refund', 'replacement', 'warranty',
      'service deficiency', 'unfair trade', 'ncdrc', 'district commission',
      'insurance claim', 'overcharging', 'misleading advertisement', 'e-commerce',
      'amazon refund', 'flipkart', 'online shopping', 'product damaged',
    ],
    answer: `Under the Consumer Protection Act, 2019, you have strong rights as a consumer in India.

**Your core rights:**
- Right to be protected against hazardous goods
- Right to be informed about quality, quantity, and price
- Right to redressal against unfair trade practices
- Right to seek compensation for deficiency of service

**How to file a consumer complaint:**

1. **Send a legal notice** first to the seller/service provider (recommended but not mandatory).
2. **Choose the right forum** based on your claim value:
   - **District Commission** — up to ₹1 crore
   - **State Commission** — ₹1 crore to ₹10 crore
   - **National Commission (NCDRC)** — above ₹10 crore
3. **File your complaint** with:
   - Complaint in writing (no court fee for District Commission)
   - Copies of bills, warranty cards, correspondence
   - Affidavit verifying the complaint
4. **Online filing** available at https://consumerhelpline.gov.in

**Limitation:** Complaint must be filed within **2 years** from the date of cause of action.

**Relief available:** Replacement, refund, compensation, punitive damages, and legal costs.`,
    citations: [
      { source: 'Consumer Protection Act, 2019', section: 'Section 34', snippet: 'The District Consumer Disputes Redressal Commission shall have jurisdiction to entertain complaints where the value of the goods or services paid as consideration does not exceed one crore rupees.' },
      { source: 'Consumer Protection Act, 2019', section: 'Section 2(6)', snippet: '"complaint" means any allegation in writing, made by a complainant for obtaining any relief provided by or under this Act.' },
      { source: 'Consumer Protection Act, 2019', section: 'Section 69', snippet: 'The District Commission, the State Commission or the National Commission shall not admit a complaint unless it is filed within two years from the date on which the cause of action has arisen.' },
    ],
  },
  {
    id: 'domestic_violence',
    keywords: [
      'domestic violence', 'domestic abuse', 'protection order', 'restraining order',
      'dowry', 'dowry harassment', 'cruelty wife', 'beaten by husband', 'husband beating',
      'wife abuse', 'physical abuse', 'battered', 'pwdva', 'protection officer',
      'shared household', 'women safety', 'abusive husband', 'abusive relationship',
    ],
    answer: `The Protection of Women from Domestic Violence Act, 2005 provides comprehensive civil remedies, while the IPC offers additional criminal protection.

**Who is covered:**
- Wife or female live-in partner
- Women in shared households (mother, sister, daughter)

**Types of relief under PWDVA:**
1. **Protection Orders** — restraining the abuser from committing violence
2. **Residence Orders** — ensuring you cannot be evicted from the shared home
3. **Monetary Relief** — for medical expenses, loss of earnings, property damage
4. **Custody Orders** — interim custody of children
5. **Compensation Orders** — for mental torture and emotional distress

**Criminal remedies:**
- **Section 498A IPC** — cruelty by husband or his relatives (cognisable, non-bailable)
- **Section 304B IPC** — dowry death
- **Dowry Prohibition Act, 1961** — giving/taking/demanding dowry is illegal

**Immediate steps:**
1. Contact the Protection Officer in your district (free service)
2. Approach a Magistrate directly under Section 12 PWDVA
3. Call **181** (Women's Helpline) or **112** (Emergency)
4. File an FIR at the nearest police station

The Magistrate can grant ex-parte interim orders on the **same day** if your safety is at risk.`,
    citations: [
      { source: 'Protection of Women from Domestic Violence Act, 2005', section: 'Section 18', snippet: 'The Magistrate may pass a protection order in favour of the aggrieved person and prohibit the respondent from committing any act of domestic violence.' },
      { source: 'Indian Penal Code, 1860', section: 'Section 498A', snippet: 'Whoever, being the husband or the relative of the husband of a woman, subjects such woman to cruelty shall be punished with imprisonment for a term which may extend to three years and shall also be liable to fine.' },
      { source: 'Dowry Prohibition Act, 1961', section: 'Section 3', snippet: 'If any person gives or takes or abets the giving or taking of dowry, he shall be punishable with imprisonment for a term which shall not be less than five years.' },
    ],
  },
  {
    id: 'bail',
    keywords: [
      'bail', 'get bail', 'bail application', 'anticipatory bail', 'regular bail',
      'arrested', 'arrest', 'jail', 'custody', 'detained', 'police station',
      'bailable', 'non bailable', 'crpc bail', 'sessions court bail',
      'default bail', 'statutory bail', 'chargesheet', 'remand',
    ],
    answer: `Bail in India is governed primarily by the Code of Criminal Procedure (CrPC), 1973.

**Types of bail:**

1. **Regular Bail (Section 437/439 CrPC)** — applied for after arrest
   - Section 437: Before a Magistrate
   - Section 439: Before Sessions Court or High Court
2. **Anticipatory Bail (Section 438 CrPC)** — applied for *in anticipation* of arrest
   - Granted by Sessions Court or High Court
   - Protects you before you are actually arrested
3. **Default/Statutory Bail (Section 167(2) CrPC)** — if police fail to file chargesheet within:
   - **60 days** (offences punishable with death/life/≥10 years)
   - **90 days** (offences punishable with ≥10 years)

**Bailable vs Non-Bailable offences:**
- **Bailable:** Bail is a right — police must grant it.
- **Non-Bailable:** Court discretion, considering flight risk, evidence tampering, gravity.

**Factors courts weigh:**
- Nature and gravity of the accusation
- Antecedents of the accused
- Possibility of fleeing justice
- Safety of the community

**Important:** For heinous offences (rape, POCSO, dacoity), special restrictions apply.`,
    citations: [
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 437', snippet: 'When any person accused of a non-bailable offence is arrested, he may be released on bail, but he shall not be so released if there appear reasonable grounds for believing that he has been guilty of an offence punishable with death or imprisonment for life.' },
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 438', snippet: 'When any person has reason to believe that he may be arrested on accusation of a non-bailable offence, he may apply to the High Court or the Court of Session for anticipatory bail.' },
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 167(2)', snippet: 'A Magistrate may authorise detention not exceeding ninety days where investigation relates to an offence punishable with death, imprisonment for life or imprisonment for a term of not less than ten years.' },
    ],
  },
  {
    id: 'tenant',
    keywords: [
      'tenant', 'landlord', 'rent', 'eviction', 'evicted', 'security deposit',
      'deposit refund', 'rental agreement', 'lease', 'lease agreement', 'rent control',
      'paying guest', 'pg accommodation', 'notice period', 'vacate', 'house rent',
      'flat rent', 'rent increase', 'transfer of property', 'licensee',
    ],
    subtopics: [
      {
        // Only trigger when the question is clearly about RENTAL/TENANCY agreements
        // Requires domain anchors (rent/tenant/landlord/deposit/lease/property) alongside agreement
        match: [
          'rental agreement', 'lease agreement', 'tenancy agreement',
          'rent agreement', 'agreement rent', 'agreement tenant',
          'agreement landlord', 'agreement deposit', 'agreement lease',
          'agreement property', 'written agreement rent', 'agreement important rent',
          'agreement security deposit', 'is agreement important',
        ],
        answer: `**Yes, a written rental agreement is essential** when paying a security deposit — it is your primary legal protection under Indian law.

**Why it matters:**
- Under the **Model Tenancy Act, 2021 (Section 4)**, a written tenancy agreement is mandatory. It must state the deposit amount, rent, duration, and conditions for deduction.
- Without a written agreement, proving the deposit amount in court becomes difficult.
- The agreement is the only document that legally obligates the landlord to refund your deposit.

**What your agreement must include for the deposit:**
- Exact deposit amount paid
- Conditions under which deductions are allowed (only for genuine damage, not normal wear and tear)
- Timeline for refund after vacating (typically 30 days)

**Tip:** Get the agreement registered with the Rent Authority — unregistered agreements have limited evidentiary value in court.`,
        citations: [
          { source: 'Model Tenancy Act, 2021', section: 'Section 4', snippet: 'No person shall let or take on rent any premises except by an agreement in writing.' },
          { source: 'Model Tenancy Act, 2021', section: 'Section 11', snippet: 'The security deposit shall not exceed two months\' rent in case of residential premises.' },
        ],
      },
      {
        match: ['security deposit', 'deposit refund', 'get deposit back', 'deposit withheld', 'refund deposit', 'deposit back'],
        answer: `**Your security deposit must be refunded** after you vacate, subject only to deductions for genuine damage (not normal wear and tear).

**Legal basis:**
- **Model Tenancy Act, 2021 (Section 11):** Deposit cap is 2 months' rent (residential) and 6 months' rent (commercial).
- Landlord must refund the deposit within the period specified in the agreement (typically 30 days of vacating).

**If your deposit is withheld:**
1. Send a written demand notice to the landlord (keep proof of delivery)
2. File a complaint before the Rent Authority / Civil Court
3. You can also approach a Consumer Forum

⚠️ This is general legal information. Consult a qualified advocate for advice specific to your situation.`,
        citations: [
          { source: 'Model Tenancy Act, 2021', section: 'Section 11', snippet: 'The security deposit shall not exceed two months\' rent in case of residential premises and six months\' rent in case of non-residential premises.' },
        ],
      },
      {
        match: ['eviction', 'evicted', 'vacate', 'notice period', 'notice eviction', 'illegal eviction', 'forcibly'],
        answer: `**A landlord cannot evict you without a court order** — forcible eviction is illegal under Indian law.

**Legal basis:**
- **Section 108(b), Transfer of Property Act, 1882:** You have the right to peaceful possession.
- **Notice period:** Usually 1–3 months depending on your state's Rent Control Act and the terms of your agreement.
- The landlord cannot cut electricity, water, or lock you out to force eviction.

**If facing illegal eviction:** Approach the Civil Court immediately for an injunction.

⚠️ This is general legal information. Consult a qualified advocate for advice specific to your situation.`,
        citations: [
          { source: 'Transfer of Property Act, 1882', section: 'Section 108(b)', snippet: 'The lessor shall be deemed to have contracted that the lessee shall have quiet enjoyment of the property during the time he is in possession.' },
        ],
      },
    ],
    answer: `Tenant rights in India are governed by the **Transfer of Property Act, 1882** and state-specific Rent Control Acts. Could you be more specific about what you need to know — e.g., security deposit, eviction, notice period, or the rental agreement? I can give you a precise answer.`,
    citations: [
      { source: 'Transfer of Property Act, 1882', section: 'Section 108(b)', snippet: 'The lessor shall be deemed to have contracted that the lessee shall have quiet enjoyment of the property during the time he is in possession.' },
      { source: 'Model Tenancy Act, 2021', section: 'Section 11', snippet: 'The security deposit shall not exceed two months\' rent in case of residential premises and six months\' rent in case of non-residential premises.' },
    ],
  },
  {
    id: 'divorce',
    keywords: [
      'divorce', 'mutual consent', 'divorce procedure', 'how to divorce',
      'hindu marriage', 'separation', 'matrimonial', 'marriage dissolution',
      'alimony', 'maintenance spouse', 'marriage act', 'family court',
      'contested divorce', 'divorce grounds', 'legal separation',
      'divorce petition', 'restitution conjugal', 'nullity marriage',
    ],
    answer: `Divorce in India under the Hindu Marriage Act, 1955 can be obtained through two main routes:

**1. Mutual Consent Divorce (Section 13B) — Faster**
- File joint petition before the Family Court
- First motion: Court records statements
- **6-month cooling period** (waivable in some courts since *Amardeep Singh* judgment)
- Second motion: Final hearing and decree

**2. Contested Divorce (Section 13) — Common grounds:**
- Cruelty (mental or physical) — most commonly used
- Adultery
- Desertion for 2+ years
- Conversion to another religion
- Unsoundness of mind
- Communicable venereal disease

**Maintenance and Alimony:**
- **Section 25 HMA** — Permanent alimony (either spouse)
- **Section 24 HMA** — Interim maintenance during proceedings
- **Section 125 CrPC** — Maintenance for wife, children, and parents

**Child Custody:**
- Courts prioritise the **best interests of the child**
- Typically, mother gets custody of young children; father gets visitation rights
- Joint custody is increasingly granted

**Documents you'll need:** Marriage certificate, wedding photographs, proof of address, income proof, evidence supporting your grounds.`,
    citations: [
      { source: 'Hindu Marriage Act, 1955', section: 'Section 13B', snippet: 'A petition for dissolution of marriage by a decree of divorce may be presented by both parties together on the ground that they have been living separately for a period of one year or more and have mutually agreed that the marriage should be dissolved.' },
      { source: 'Hindu Marriage Act, 1955', section: 'Section 13(1)(ia)', snippet: 'A marriage may be dissolved by a decree of divorce on the ground that the other party has treated the petitioner with cruelty.' },
      { source: 'Hindu Marriage Act, 1955', section: 'Section 25', snippet: 'Any court may order the respondent to pay to the applicant for her or his maintenance and support such gross sum or such monthly or periodical sum for a term not exceeding the life of the applicant.' },
    ],
  },
  {
    id: 'fir',
    keywords: [
      'fir', 'first information report', 'file fir', 'file a complaint police',
      'police complaint', 'police station complaint', 'zero fir', 'register fir',
      'police refusing fir', 'police not registering', 'cognisable offence',
      'how to report crime', 'crime report',
    ],
    answer: `An FIR (First Information Report) is the first step in criminal proceedings under Section 154 CrPC.

**How to file an FIR:**

1. **Go to the police station** with jurisdiction over the place of offence.
2. **Narrate the incident** — the officer must record your statement in writing.
3. **Get a free copy** of the FIR (Section 154(2) CrPC). This is your legal right — never leave without it.
4. **Sign the FIR** after verifying it accurately records your complaint.

**If police refuses to register FIR:**
- Send complaint in writing to the Superintendent of Police (Section 154(3) CrPC)
- File a complaint before the Judicial Magistrate under Section 156(3) CrPC
- Approach the High Court for a direction to register the FIR
- File a **Zero FIR** at any police station (regardless of jurisdiction) — it must then be transferred

**Zero FIR:**
Can be filed at any police station in India regardless of jurisdiction, then transferred to the correct station. Especially useful in cases of rape, kidnapping, and heinous offences.

**Online FIR:**
Many states allow online FIR for certain offences (theft, lost documents) through state police portals.

**Note:** FIR registration for cognisable offences is mandatory. Police have no discretion to refuse — failure is an offence under Section 166A IPC.`,
    citations: [
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 154(1)', snippet: 'Every information relating to the commission of a cognisable offence shall be reduced to writing by the officer in charge of the police station and read over to the informant.' },
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 154(2)', snippet: 'A copy of the information as recorded shall be given forthwith, free of cost, to the informant.' },
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 154(3)', snippet: 'Any person aggrieved by a refusal to record the information may send the substance in writing and by post to the Superintendent of Police concerned.' },
    ],
  },
  {
    id: '498a',
    keywords: [
      '498a', 'section 498a', 'ipc 498', 'cruelty husband', 'matrimonial cruelty',
      'husband cruelty', 'in-laws cruelty', 'husband relatives', 'dowry demand',
      'mental harassment marriage', 'marital harassment',
    ],
    answer: `Section 498A of the Indian Penal Code, 1860 deals with cruelty by a husband or his relatives towards a married woman.

**What constitutes cruelty under 498A:**

1. **Physical cruelty** — assault, battery, causing bodily harm
2. **Mental cruelty** — harassment, humiliation, threats, emotional abuse
3. **Dowry demands** — harassment to coerce the woman or her family to meet unlawful demands
4. **Conduct driving to suicide** — behaviour likely to drive the woman to suicide or cause grave injury

**Nature of the offence:**
- Cognisable (police can arrest without warrant)
- Non-bailable (bail at court's discretion)
- Non-compoundable (though Supreme Court has given some flexibility)

**Punishment:** Up to 3 years imprisonment + fine

**Landmark judgments:**
- *Arnesh Kumar v. State of Bihar (2014):* Police must apply mind before arrest — no mechanical arrests
- *Social Action Forum v. UOI (2018):* Mediation attempts should be made
- Section 41A CrPC: Police must issue notice before arresting in 498A cases

**How to file:**
- File FIR at the local police station
- Approach Magistrate under Section 200 CrPC for private complaint
- Contact Women's Cell of the police department`,
    citations: [
      { source: 'Indian Penal Code, 1860', section: 'Section 498A', snippet: 'Whoever, being the husband or the relative of the husband of a woman, subjects such woman to cruelty shall be punished with imprisonment for a term which may extend to three years and shall also be liable to fine.' },
      { source: 'Indian Penal Code, 1860', section: 'Section 498A Explanation', snippet: '"cruelty" means: (a) any wilful conduct which is of such a nature as is likely to drive the woman to commit suicide or to cause grave injury or danger to life, limb or health; (b) harassment with a view to coercing her or any related person to meet any unlawful demand for property.' },
      { source: 'Code of Criminal Procedure, 1973', section: 'Section 41A', snippet: 'The police officer shall issue a notice directing the person against whom a reasonable complaint has been made to appear before him, before making an arrest.' },
    ],
  },
  {
    id: 'property',
    keywords: [
      'property', 'property dispute', 'property registration', 'sale deed', 'title deed',
      'land dispute', 'land record', 'mutation', 'encroachment', 'property tax',
      'stamp duty', 'registration', 'rera', 'builder fraud', 'flat possession',
      'plot dispute', 'ancestral property', 'partition', 'will', 'inheritance',
    ],
    answer: `Property matters in India are primarily governed by the Transfer of Property Act, 1882 and the Registration Act, 1908, along with state-specific laws.

**Property Purchase — key steps:**
1. **Title verification** — Search for 30 years to check for encumbrances
2. **Sale agreement** — Negotiate and execute sale agreement
3. **Stamp duty** — Pay applicable stamp duty (varies by state, typically 4–7%)
4. **Registration** — Register the sale deed at the Sub-Registrar's office within 4 months
5. **Mutation** — Get the property mutated in your name in revenue records

**RERA (Real Estate Regulatory Authority):**
- Applies to projects above 500 sq.m. or 8 units
- Builders must register projects and upload approvals, timelines, finances
- Buyers can file complaints for delayed possession, defects, or fraud
- Visit https://rera.gov.in for your state's portal

**Property disputes — remedies:**
- **Civil suit for declaration/injunction** in Civil Court
- **Partition suit** for division of co-owned/ancestral property
- **RERA complaint** for builder-related issues
- **Revenue Court** for agricultural land disputes

**Ancestral property rights:**
- Daughters have equal rights in Hindu Undivided Family (HUF) property since 2005 amendment to the Hindu Succession Act
- Coparceners can demand partition by filing a suit`,
    citations: [
      { source: 'Transfer of Property Act, 1882', section: 'Section 54', snippet: '"Sale" is a transfer of ownership in exchange for a price paid or promised or part-paid and part-promised. A sale of immovable property of the value of one hundred rupees and upwards can only be made by a registered instrument.' },
      { source: 'Registration Act, 1908', section: 'Section 17', snippet: 'The following documents shall be registered: instruments of gift of immovable property; other non-testamentary instruments which purport or operate to create, declare, assign, limit or extinguish any right, title or interest of the value of one hundred rupees and upwards.' },
      { source: 'Real Estate (Regulation and Development) Act, 2016', section: 'Section 31', snippet: 'Any aggrieved person may file a complaint with the Authority or the adjudicating officer for any violation or contravention of the provisions of this Act.' },
    ],
  },
  {
    id: 'salary',
    keywords: [
      'salary', 'unpaid salary', 'salary not paid', 'wages', 'payment of wages',
      'employer not paying', 'labour law', 'minimum wages', 'overtime', 'gratuity',
      'provident fund', 'pf', 'esic', 'wrongful termination', 'dismissal', 'retrenchment',
      'labour court', 'industrial dispute', 'workman', 'employment rights',
      'stop salary', 'stop giving salary', 'without notice', 'without any notice',
      'company stop', 'company stops', 'can company', 'salary stopped', 'salary withheld',
    ],
    subtopics: [
      {
        match: [
          'stop', 'stops', 'without notice', 'without any notice', 'can company',
          'stop giving', 'stop salary', 'stops giving', 'company stop', 'company stops',
          'notice before', 'suddenly stop', 'company not giving', 'notice salary',
          'withhold salary', 'salary stopped', 'held salary',
        ],
        answer: `**No — a company cannot legally stop your salary without notice.** Doing so violates multiple Indian labour laws.

**What the law says:**

- **Payment of Wages Act, 1936 (Section 5):** Wages must be paid on a fixed, regular date — any delay or stoppage without cause is a criminal offence. The employer can be fined up to ₹7,500 for the first offence.
- **Industrial Disputes Act, 1947 (Section 25F):** Before terminating a "workman" (anyone not in a supervisory/managerial role), the company must give **one month's written notice** or pay wages in lieu of that notice. Stopping salary without this notice is illegal retrenchment.
- **Contract of Employment:** Your employment contract itself creates a binding obligation — stopping salary without notice is a breach of contract regardless of the above statutes.

**The only lawful reasons a company can withhold salary:**
- A court order (e.g., salary attachment)
- Authorised deductions listed in Section 7 of the Payment of Wages Act (e.g., advance recovery, fines — each capped)
- A legally valid suspension under a certified standing order with subsistence allowance paid

**What you should do immediately:**
1. Send a written demand by email and registered post — this creates a legal paper trail.
2. File a complaint with the **District Labour Commissioner** — free, no lawyer needed.
3. File under **Section 33C(2) of the Industrial Disputes Act** in the Labour Court for recovery of dues.
4. Report to the **Payment of Wages Inspector** — they have powers to investigate and recover wages directly.

**Helpline:** Shram Suvidha Portal — https://shramsuvidha.gov.in`,
        citations: [
          { source: 'Payment of Wages Act, 1936', section: 'Section 5', snippet: 'The wages of every person employed shall be paid before the expiry of the seventh day after the last day of the wage period in respect of which the wages are payable.' },
          { source: 'Industrial Disputes Act, 1947', section: 'Section 25F', snippet: 'No workman employed in any industry who has been in continuous service for not less than one year shall be retrenched unless the workman has been given one month\'s notice in writing indicating the reasons for retrenchment.' },
          { source: 'Payment of Wages Act, 1936', section: 'Section 7', snippet: 'Notwithstanding the provisions of any enactment, the wages of an employed person shall be paid to him without deductions of any kind except those authorised by this Act.' },
        ],
      },
      {
        match: ['not paid', 'unpaid', 'employer not paying', 'salary withheld', 'not received salary', 'not getting salary'],
        answer: `**Your employer is legally required to pay your salary on time.** Withholding it is an offence under Indian law.

**Immediate steps:**
1. **Send a written demand** via email and registered post — creates a paper trail.
2. **File a complaint with the Labour Commissioner** of your district — most effective first step, free to file.
3. **Approach the Labour Court** under Section 33C(2) of the Industrial Disputes Act for recovery of dues.
4. **File a complaint under Payment of Wages Act** — Inspector has powers to investigate and recover wages.

**Limitation:** File within **1 year** under the Payment of Wages Act.

**Helpline:** Shram Suvidha Portal — https://shramsuvidha.gov.in

⚠️ This is general legal information. Consult a qualified advocate for advice specific to your situation.`,
        citations: [
          { source: 'Payment of Wages Act, 1936', section: 'Section 15', snippet: 'The appropriate Government may appoint an authority to hear and decide claims arising out of deductions from wages or delay in payment of wages.' },
          { source: 'Industrial Disputes Act, 1947', section: 'Section 33C(2)', snippet: 'Any workman entitled to receive from the employer any money which has not been paid may make an application to the Labour Court.' },
        ],
      },
      {
        match: ['terminated', 'fired', 'dismissed', 'retrenchment', 'wrongful termination', 'laid off', 'layoff'],
        answer: `**A company cannot terminate a workman without following the procedure under the Industrial Disputes Act, 1947.**

**Mandatory requirements before termination (Section 25F):**
- **One month's written notice** stating reasons, OR wages in lieu of notice
- **Retrenchment compensation:** 15 days' average pay for every completed year of service
- Written notice to the appropriate government authority

**If wrongfully terminated:**
- Approach Labour Court for reinstatement or compensation
- File an industrial dispute within **3 years**

⚠️ This is general legal information. Consult a qualified advocate for advice specific to your situation.`,
        citations: [
          { source: 'Industrial Disputes Act, 1947', section: 'Section 25F', snippet: 'No workman in continuous service for not less than one year shall be retrenched unless given one month\'s notice in writing with reasons for retrenchment and paid retrenchment compensation.' },
        ],
      },
    ],
    answer: `Under Indian labour law, companies have strict obligations regarding salary payment and termination notice. Could you clarify what specifically happened — did the company stop your salary, terminate you without notice, or is there a salary deduction issue? I can give you a precise answer.`,
    citations: [
      { source: 'Payment of Wages Act, 1936', section: 'Section 5', snippet: 'The wages of every person employed shall be paid before the expiry of the seventh day after the last day of the wage period.' },
      { source: 'Industrial Disputes Act, 1947', section: 'Section 25F', snippet: 'No workman shall be retrenched unless given one month\'s notice in writing indicating the reasons for retrenchment.' },
    ],
  },
  {
    id: 'cyber',
    keywords: [
      'cyber crime', 'online fraud', 'online scam', 'hacked', 'account hacked',
      'identity theft', 'phishing', 'it act', 'information technology act',
      'cyber cell', 'cybercrime complaint', 'social media abuse', 'revenge porn',
      'morphed photo', 'upi fraud', 'bank fraud', 'otp fraud', 'fake call',
    ],
    answer: `Cyber crimes in India are primarily governed by the Information Technology Act, 2000 (IT Act) and the Indian Penal Code.

**Common cyber crimes and applicable sections:**

| Offence | Law | Punishment |
|---|---|---|
| Hacking / Unauthorised access | Section 66 IT Act | 3 years + fine |
| Identity theft | Section 66C IT Act | 3 years + ₹1 lakh fine |
| Cheating by impersonation | Section 66D IT Act | 3 years + ₹1 lakh fine |
| Publishing obscene content | Section 67 IT Act | 5 years + fine |
| Online fraud / UPI fraud | Sections 420 + 66 IPC/IT Act | 7 years + fine |
| Cyberstalking | Section 354D IPC | 1–3 years |

**How to file a cybercrime complaint:**

1. **Online:** Visit https://cybercrime.gov.in (national cybercrime reporting portal)
2. **Offline:** File FIR at the nearest Cyber Crime Police Station or any police station
3. For financial fraud (UPI/bank): Also report to your bank immediately and call **1930** (National Cyber Helpline)

**Evidence to preserve:**
- Screenshots of conversations, transactions, fraud notices
- URLs, email headers, transaction IDs
- Any communications from the fraudster

**Important:** For financial fraud, report to **1930** within **golden hour** (first few hours) — banks can reverse transactions if reported quickly.`,
    citations: [
      { source: 'Information Technology Act, 2000', section: 'Section 66', snippet: 'If any person, dishonestly or fraudulently, does any act referred to in section 43, he shall be punishable with imprisonment for a term which may extend to three years or with fine which may extend to five lakh rupees.' },
      { source: 'Information Technology Act, 2000', section: 'Section 66C', snippet: 'Whoever, fraudulently or dishonestly makes use of the electronic signature, password or any other unique identification feature of any other person, shall be punished with imprisonment of either description for a term which may extend to three years.' },
      { source: 'Indian Penal Code, 1860', section: 'Section 420', snippet: 'Whoever cheats and thereby dishonestly induces the person deceived to deliver any property to any person, shall be punished with imprisonment of either description for a term which may extend to seven years, and shall also be liable to fine.' },
    ],
  },
  {
    id: 'property_registration',
    keywords: [
      'property registration', 'register property', 'sale deed registration',
      'sub registrar', 'stamp duty', 'how to register', 'property transfer',
      'gift deed', 'power of attorney', 'poa',
    ],
    answer: `Property registration in India is mandatory under the Registration Act, 1908, for all immovable property transactions above ₹100 in value.

**Step-by-step property registration process:**

1. **Prepare the Sale Deed** — drafted by a lawyer, signed by buyer and seller.
2. **Calculate stamp duty** — Varies by state (typically 4–8% of market/circle rate value).
3. **Pay stamp duty** — via e-stamp paper (Shcil portal) or franking at designated banks.
4. **Book appointment** — at the Sub-Registrar Office (SRO) of the jurisdiction where property is located.
5. **Attend registration** — Both buyer and seller must be present with 2 witnesses and original documents.
6. **Biometric verification** — Thumb impression and photo taken.
7. **Receive registered deed** — Typically within 2–7 working days.

**Documents required:**
- Original sale deed (on stamp paper)
- PAN cards of buyer and seller
- Aadhar cards
- NOC from society (if applicable)
- Encumbrance certificate
- Latest property tax receipts

**Registration charges:** Additional 1% (capped at ₹30,000 in most states).

**Mutation after registration:** Update property records at the municipal body / panchayat within 30–60 days.`,
    citations: [
      { source: 'Registration Act, 1908', section: 'Section 17', snippet: 'Non-testamentary instruments which purport to create, declare or transfer any right, title or interest of value exceeding one hundred rupees in immovable property shall be registered.' },
      { source: 'Registration Act, 1908', section: 'Section 49', snippet: 'No document required by Section 17 shall affect any immovable property comprised therein, or be received as evidence of any transaction affecting such property, unless it has been registered.' },
      { source: 'Indian Stamp Act, 1899', section: 'Section 17', snippet: 'All instruments chargeable with duty and executed in India shall be stamped before or at the time of execution.' },
    ],
  },
];

// ── Scored matching — returns best-matching entry or null ──────────
// Domain anchors: an entry may only be selected if the question contains
// at least one of these domain-specific anchor phrases/words.
// This prevents generic words like "agreement", "notice", "rights" from
// matching the wrong domain (e.g. "job recruitment agreement" → tenant KB).
const DOMAIN_ANCHORS: Record<string, string[]> = {
  rti:              ['rti', 'right to information', 'information act', 'public information', 'government information'],
  consumer:         ['consumer', 'product', 'refund', 'warranty', 'defective', 'ncdrc', 'consumer forum', 'consumer court', 'shopping', 'goods', 'service deficiency'],
  domestic_violence:['domestic violence', 'domestic abuse', 'dowry', 'cruelty wife', 'husband beating', 'beaten by husband', 'abusive', 'pwdva', 'restraining order'],
  bail:             ['bail', 'arrest', 'arrested', 'jail', 'custody', 'detained', 'police station', 'chargesheet', 'remand'],
  tenant:           ['tenant', 'landlord', 'rent', 'eviction', 'evicted', 'security deposit', 'rental', 'lease', 'tenancy', 'vacate', 'house rent', 'flat rent', 'pg accommodation'],
  divorce:          ['divorce', 'separation', 'alimony', 'matrimonial', 'marriage dissolution', 'family court', 'maintenance spouse'],
  fir:              ['fir', 'first information report', 'police complaint', 'zero fir', 'police station', 'cognisable', 'file complaint police'],
  salary:           ['salary', 'wages', 'employer', 'employee', 'company', 'job', 'work', 'labour', 'payroll', 'fired', 'terminated', 'retrenchment', 'gratuity', 'provident fund', 'pf', 'esic', 'recruitment'],
  cyber:            ['cyber', 'online fraud', 'hacked', 'phishing', 'upi fraud', 'bank fraud', 'otp fraud', 'cybercrime', 'identity theft'],
  property:         ['property', 'land', 'builder', 'rera', 'registration', 'stamp duty', 'deed', 'encroachment', 'real estate'],
  constitutional:   ['constitutional', 'fundamental right', 'article 21', 'writ', 'high court', 'supreme court', 'habeas corpus', 'mandamus'],
};

function findBestAnswer(question: string): { answer: string; citations: Citation[] } | null {
  const lower = question.toLowerCase().replace(/[?,.!]/g, ' ');
  const words = lower.split(/\s+/).filter((w) => w.length > 2);

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    // DOMAIN GATE: skip this entry entirely if the question has no domain anchor for it
    const anchors = DOMAIN_ANCHORS[entry.id];
    if (anchors) {
      const hasDomainAnchor = anchors.some((a) => lower.includes(a));
      if (!hasDomainAnchor) continue; // question is not about this domain — skip
    }

    let score = 0;
    for (const keyword of entry.keywords) {
      if (lower.includes(keyword)) {
        score += keyword.split(' ').length * 2;
      }
    }
    for (const word of words) {
      for (const keyword of entry.keywords) {
        if (keyword.includes(word) && word.length > 3) score += 0.5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (!bestEntry || bestScore < 1) return null;

  // Check subtopics first — return the most specific focused answer
  if (bestEntry.subtopics) {
    let bestSubtopic: KnowledgeSubtopic | null = null;
    let bestSubScore = 0;
    for (const sub of bestEntry.subtopics) {
      let subScore = 0;
      for (const kw of sub.match) {
        if (lower.includes(kw)) subScore += kw.split(' ').length * 3;
      }
      for (const word of words) {
        for (const kw of sub.match) {
          if (kw.includes(word) && word.length > 3) subScore += 1;
        }
      }
      if (subScore > bestSubScore) {
        bestSubScore = subScore;
        bestSubtopic = sub;
      }
    }
    if (bestSubtopic && bestSubScore >= 3) {
      return { answer: bestSubtopic.answer, citations: bestSubtopic.citations };
    }
  }

  // Fall back to the generic entry answer
  return { answer: bestEntry.answer, citations: bestEntry.citations };
}

const OUT_OF_SCOPE_ANSWER = `I'm sorry, I don't have specific information on that topic in my current knowledge base.

**I can confidently answer questions about:**
- 🔵 **RTI Act** — filing RTI applications, timelines, appeals
- 🔴 **Criminal Law** — bail, FIR filing, Section 498A, arrest rights
- 🟠 **Consumer Rights** — filing consumer complaints, refunds, NCDRC
- 🟣 **Family Law** — divorce, maintenance, child custody
- 🟢 **Property Law** — tenant rights, registration, RERA, deposit refund
- 🔵 **Domestic Violence** — protection orders, PWDVA, helplines
- 🟡 **Labour / Salary** — unpaid wages, wrongful termination, labour court
- 🔶 **Cyber Crime** — online fraud, UPI fraud, IT Act complaints

**Try asking something like:**
- *"How do I file an RTI application?"*
- *"What are my rights as a tenant?"*
- *"How to get bail in India?"*
- *"My employer hasn't paid salary — what can I do?"*

If your issue is urgent or complex, I recommend clicking **"Get Help"** above to connect with a verified lawyer. Free legal aid is also available through your District Legal Services Authority (DLSA) — call **15100**.`;

// ── Session ──────────────────────────────────────────────────────
export function getToken(): string | null { return getSession().token; }

// ── Auth ─────────────────────────────────────────────────────────
type StoredUser = User & { hashed_password: string };

export async function register(
  email: string,
  password: string,
  full_name: string,
  role: 'citizen' | 'lawyer',
): Promise<AuthResponse> {
  await delay(600);
  const users = dbGet<StoredUser>('lexaid_users');
  if (users.find((u) => u.email === email)) throw new Error('Email already registered. Please log in.');
  if (password.length < 8) throw new Error('Password must be at least 8 characters.');

  const newUser: StoredUser = {
    id: Date.now(),
    email,
    full_name,
    role,
    created_at: new Date().toISOString(),
    hashed_password: btoa(password), // lightweight obfuscation for demo
  };
  users.push(newUser);
  dbSet('lexaid_users', users);

  const token = btoa(JSON.stringify({ userId: newUser.id, email, role, exp: Date.now() + 86400000 }));
  const user: User = { id: newUser.id, email, full_name, role, created_at: newUser.created_at };
  return { access_token: token, token_type: 'bearer', user };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  await delay(500);
  const users = dbGet<StoredUser>('lexaid_users');
  const user = users.find((u) => u.email === email);
  if (!user || atob(user.hashed_password) !== password) {
    throw new Error('Invalid email or password.');
  }
  const token = btoa(JSON.stringify({ userId: user.id, email: user.email, role: user.role, exp: Date.now() + 86400000 }));
  const u: User = { id: user.id, email: user.email, full_name: user.full_name, role: user.role, created_at: user.created_at };
  return { access_token: token, token_type: 'bearer', user: u };
}

export async function getMe(): Promise<User> {
  await delay(200);
  const session = getSession();
  if (!session.token) throw new Error('Not authenticated');
  const users = dbGet<StoredUser>('lexaid_users');
  const user = users.find((u) => u.id === session.userId);
  if (!user) throw new Error('User not found');
  return { id: user.id, email: user.email, full_name: user.full_name, role: user.role, created_at: user.created_at };
}

// ── Chat streaming (Cerebras AI via Edge Function, mock fallback) ─
const EDGE_FUNCTION_URL =
  `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lexaid-chat`;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

/**
 * Stream a chat answer.
 * PRIMARY  : Calls the `lexaid-chat` Supabase Edge Function which proxies
 *            the Cerebras llama-3.3-70b model with real streaming SSE.
 * FALLBACK : If the Edge Function is unreachable, falls back to the local
 *            keyword-matched knowledge base so the UI is never broken.
 *
 * @param history  Optional prior [{role,content}] turns for multi-turn context
 */
export function streamChat(
  question: string,
  onChunk: (text: string) => void,
  onCitations: (citations: Citation[]) => void,
  onDone: () => void,
  onError: (err: string) => void,
  history: { role: string; content: string }[] = [],
): () => void {
  const ctrl = new AbortController();

  (async () => {
    try {
      // Get current session token if available, otherwise use apikey
      const session = getSession();
      const authToken = session.token || SUPABASE_ANON_KEY;
      
      const res = await fetch(EDGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ question, history }),
        signal: ctrl.signal,
      });

      if (!res.ok) {
        // Non-2xx from the edge function — log details and fall back to local mock
        const errText = await res.text().catch(() => '(no response body)');
        console.error(`[LexAid] Edge function error ${res.status}:`, errText);
        throw new Error(`Edge function returned ${res.status}`);
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() ?? '';           // keep incomplete last line in buffer

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const raw = trimmed.slice(6).trim();
          if (raw === '[DONE]') {
            // Attach local-KB citations even when the live edge function answered,
            // so the collapsible source cards always appear below AI responses.
            const liveMatch = findBestAnswer(question);
            if (liveMatch && liveMatch.citations.length > 0) {
              onCitations(liveMatch.citations);
            }
            onDone();
            return;
          }
          try {
            const parsed = JSON.parse(raw) as {
              choices?: { delta?: { content?: string } }[];
              error?: string;
            };
            if (parsed.error) throw new Error(parsed.error);
            const text = parsed.choices?.[0]?.delta?.content;
            if (text) onChunk(text);
          } catch {
            // skip malformed SSE data lines silently
          }
        }
      }
      // Stream ended without [DONE] token — still emit citations + done
      const liveMatch = findBestAnswer(question);
      if (liveMatch && liveMatch.citations.length > 0) {
        onCitations(liveMatch.citations);
      }
      onDone();
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') return;

      // ── Graceful fallback: local keyword-matched knowledge base ──
      console.warn('[LexAid] Edge function unavailable, falling back to local KB:', (err as Error).message);
      const match = findBestAnswer(question);
      const answer    = match ? match.answer    : OUT_OF_SCOPE_ANSWER;
      const citations = match ? match.citations : [];

      // Simulate token-by-token streaming from local KB answer
      const tokens: string[] = [];
      let remaining = answer;
      while (remaining.length > 0) {
        const len = Math.floor(Math.random() * 6) + 2;
        tokens.push(remaining.slice(0, len));
        remaining = remaining.slice(len);
      }

      let idx = 0;
      const tick = () => {
        if (ctrl.signal.aborted) return;
        if (idx < tokens.length) {
          onChunk(tokens[idx++]);
          setTimeout(tick, 18 + Math.random() * 20);
        } else {
          setTimeout(() => {
            if (!ctrl.signal.aborted) {
              if (citations.length > 0) onCitations(citations);
              onDone();
            }
          }, 300);
        }
      };
      setTimeout(tick, 400);
    }
  })();

  return () => ctrl.abort();
}

// ── Triage ────────────────────────────────────────────────────────
export async function runTriage(description: string): Promise<TriageResult> {
  await delay(1200);
  const { domain, confidence } = classifyDomain(description);
  const summary = TRIAGE_SUMMARIES[domain] ?? TRIAGE_SUMMARIES['Consumer Law'];
  return { domain, confidence, summary };
}

// ── Lawyers ───────────────────────────────────────────────────────
export async function getLawyers(domain: string): Promise<Lawyer[]> {
  await delay(500);
  const lower = (domain ?? '').toLowerCase();
  const filtered = lower
    ? SEED_LAWYERS.filter((l) => l.specialization.toLowerCase().includes(lower))
    : SEED_LAWYERS;
  return [...filtered].sort((a, b) => b.urgency_queue_score - a.urgency_queue_score);
}

// ── Consultations (localStorage) ─────────────────────────────────
export async function bookConsultation(lawyerId: number): Promise<BookingResponse> {
  await delay(700);
  const lawyer = SEED_LAWYERS.find((l) => l.id === lawyerId);
  if (!lawyer) throw new Error('Lawyer not found');

  const session = getSession();
  const consultations = dbGet<Consultation>('lexaid_consultations');
  const newConsult: Consultation = {
    id: Date.now(),
    room_id: crypto.randomUUID(),
    client_id: session.userId ?? 0,
    lawyer_id: lawyerId,
    domain: lawyer.specialization,
    status: 'pending',
    transcript: '',
    case_brief: '',
    match_score: lawyer.urgency_queue_score,
    created_at: new Date().toISOString(),
  };
  consultations.push(newConsult);
  dbSet('lexaid_consultations', consultations);
  return { room_id: newConsult.room_id, consultation_id: newConsult.id, message: 'Consultation booked successfully' };
}

export async function getRoom(roomId: string): Promise<Consultation> {
  await delay(300);
  const consultations = dbGet<Consultation>('lexaid_consultations');
  const c = consultations.find((x) => x.room_id === roomId);
  if (!c) throw new Error('Consultation room not found');
  return c;
}

export async function sendMessage(
  roomId: string,
  sender: 'client' | 'lawyer',
  content: string,
): Promise<void> {
  await delay(200);
  const consultations = dbGet<Consultation>('lexaid_consultations');
  const idx = consultations.findIndex((x) => x.room_id === roomId);
  if (idx === -1) throw new Error('Room not found');
  const c = consultations[idx];
  if (c.status === 'completed') throw new Error('Consultation has ended');
  if (c.status === 'pending') c.status = 'active';
  const line = `[${sender.toUpperCase()}]: ${content}`;
  c.transcript = c.transcript ? c.transcript + '\n' + line : line;
  consultations[idx] = c;
  dbSet('lexaid_consultations', consultations);
}

export async function runAudit(roomId: string): Promise<AuditResult> {
  await delay(1500);
  const consultations = dbGet<Consultation>('lexaid_consultations');
  const idx = consultations.findIndex((x) => x.room_id === roomId);
  if (idx === -1) throw new Error('Room not found');
  const c = consultations[idx];

  const transcript = c.transcript ?? '';
  const bypassPatterns = [
    /\b\d{10}\b/,                              // phone number
    /whatsapp/i,
    /telegram/i,
    /direct(ly)? contact/i,
    /outside (the )?platform/i,
    /my (personal |private )?email/i,
    /call me (at|on)/i,
  ];

  const flags: string[] = [];
  for (const pattern of bypassPatterns) {
    const match = transcript.match(pattern);
    if (match) flags.push(`Potential bypass attempt: "${match[0]}"`);
  }

  const lawyer = SEED_LAWYERS.find((l) => l.id === c.lawyer_id);
  const domain = lawyer?.specialization ?? 'Legal';
  const msgCount = transcript.split('\n').filter(Boolean).length;

  const case_brief = transcript
    ? `CASE BRIEF — ${domain} Consultation\n\nThis consultation involved ${msgCount} message exchange(s) between client and advocate. The matter pertains to ${domain.toLowerCase()} and was handled by ${lawyer?.name ?? 'the assigned advocate'}.\n\n${flags.length > 0 ? `⚠️ Compliance Notice: ${flags.length} potential off-platform communication attempt(s) detected and flagged for review.\n\n` : ''}The consultation ${c.status === 'completed' ? 'has been concluded' : 'is ongoing'}. All communications are recorded for compliance and quality assurance purposes. This brief has been auto-generated by the LexAid Guardian AI.`
    : 'No transcript available for brief generation.';

  consultations[idx].case_brief = case_brief;
  dbSet('lexaid_consultations', consultations);

  return { is_compliant: flags.length === 0, flags, case_brief };
}

export async function endConsultation(roomId: string): Promise<void> {
  await delay(400);
  const consultations = dbGet<Consultation>('lexaid_consultations');
  const idx = consultations.findIndex((x) => x.room_id === roomId);
  if (idx === -1) throw new Error('Room not found');
  consultations[idx].status = 'completed';
  dbSet('lexaid_consultations', consultations);
}

export async function getDashboardQueue(): Promise<DashboardEntry[]> {
  await delay(400);
  const consultations = dbGet<Consultation>('lexaid_consultations');
  return consultations
    .filter((c) => c.status === 'pending' || c.status === 'active')
    .sort((a, b) => b.match_score - a.match_score)
    .map((c) => ({
      consultation_id: c.id,
      room_id: c.room_id,
      client_id: c.client_id,
      lawyer_id: c.lawyer_id,
      domain: c.domain,
      status: c.status,
      match_score: c.match_score,
      case_brief: c.case_brief,
    }));
}

export async function getAllConsultations(): Promise<DashboardEntry[]> {
  await delay(400);
  const consultations = dbGet<Consultation>('lexaid_consultations');
  return consultations
    .sort((a, b) => b.id - a.id)
    .map((c) => ({
      consultation_id: c.id,
      room_id: c.room_id,
      client_id: c.client_id,
      lawyer_id: c.lawyer_id,
      domain: c.domain,
      status: c.status,
      match_score: c.match_score,
      case_brief: c.case_brief,
    }));
}

// ── Domain colors ─────────────────────────────────────────────────
export const DOMAIN_COLORS: Record<string, string> = {
  'Criminal Law': 'lx-badge-criminal',
  'Property Law': 'lx-badge-property',
  'Family Law':   'lx-badge-family',
  'Consumer Law': 'lx-badge-consumer',
  'RTI':          'lx-badge-rti',
  'Labour Law':   'lx-badge-muted',
  'Cyber Law':    'lx-badge-primary',
};

// ═══════════════════════════════════════════════════════════════════
// SUPABASE-BACKED CONSULTATION PLATFORM API
// ═══════════════════════════════════════════════════════════════════

const _supa = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
);

// ── DB types ───────────────────────────────────────────────────────
export interface LawyerProfile {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  specialization: string;
  secondary_specs: string[];
  experience_years: number;
  bar_council_id: string;
  bar_council_state: string;
  bio: string;
  languages: string[];
  court_practice: string[];
  fee_per_hour: number;
  is_verified: boolean;
  is_profile_complete: boolean;
  profile_photo_url: string;
  terms_accepted: boolean;
  terms_accepted_at: string | null;
  created_at: string;
}

export interface TimeSlot {
  id: number;
  lawyer_id: number;
  slot_date: string;   // 'YYYY-MM-DD'
  start_time: string;  // 'HH:MM'
  end_time: string;
  is_booked: boolean;
}

export interface Appointment {
  id: number;
  client_id: number;
  lawyer_id: number;
  slot_id: number;
  room_id: string;
  problem_description: string;
  domain: string;
  status: 'booked' | 'active' | 'completed' | 'cancelled' | 'violated';
  violation_reason: string | null;
  transcript_summary: string;
  created_at: string;
  // joined
  time_slots?: TimeSlot;
  lawyer_profiles?: LawyerProfile;
}

export interface ConsultationMessage {
  id: number;
  appointment_id: number;
  sender_id: number;
  sender_role: 'client' | 'lawyer' | 'guardian';
  content: string;
  is_flagged: boolean;
  flag_reason: string | null;
  is_voice: boolean;
  created_at: string;
}

export interface AppNotification {
  id: number;
  user_id: number;
  type: 'booking' | 'cancellation' | 'violation' | 'reminder' | 'system';
  title: string;
  body: string;
  appointment_id: number | null;
  is_read: boolean;
  created_at: string;
}

// ── Lawyer profile API ─────────────────────────────────────────────
export async function saveLawyerProfile(
  profile: Omit<LawyerProfile, 'id' | 'is_verified' | 'created_at'>,
): Promise<LawyerProfile> {
  // Upsert on user_id
  const { data, error } = await _supa
    .from('lawyer_profiles')
    .upsert({ ...profile, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as LawyerProfile;
}

export async function getLawyerProfile(userId: number): Promise<LawyerProfile | null> {
  const { data } = await _supa
    .from('lawyer_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return (data as LawyerProfile) ?? null;
}

export async function getLawyerProfileById(id: number): Promise<LawyerProfile | null> {
  const { data } = await _supa
    .from('lawyer_profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  return (data as LawyerProfile) ?? null;
}

/** Returns Supabase-backed lawyers for the marketplace, falling back to seeds. */
export async function getLawyersByDomain(domain: string): Promise<LawyerProfile[]> {
  let query = _supa
    .from('lawyer_profiles')
    .select('*')
    .eq('is_profile_complete', true)
    .order('experience_years', { ascending: false });
  if (domain) {
    query = query.or(`specialization.ilike.%${domain}%,secondary_specs.cs.{${domain}}`);
  }
  const { data, error } = await query.limit(20);
  if (error || !data || data.length === 0) {
    // Fall back to seeded mock lawyers
    return SEED_LAWYERS.map((l, i) => ({
      id: i + 1,
      user_id: -(i + 1),
      full_name: l.name,
      email: l.email,
      specialization: l.specialization,
      secondary_specs: [],
      experience_years: l.experience_years,
      bar_council_id: l.bar_council_id,
      bar_council_state: 'India',
      bio: l.bio,
      languages: ['English', 'Hindi'],
      court_practice: ['District Court', 'High Court'],
      fee_per_hour: 1000,
      is_verified: true,
      is_profile_complete: true,
      profile_photo_url: '',
      terms_accepted: true,
      terms_accepted_at: null,
      created_at: new Date().toISOString(),
    })).filter((l) =>
      !domain || l.specialization.toLowerCase().includes(domain.toLowerCase()),
    );
  }
  return data as LawyerProfile[];
}

/** Returns all verified + profile-complete lawyers (used by Document Review page). */
export async function getLawyerProfiles(): Promise<LawyerProfile[]> {
  console.log('[API] getLawyerProfiles called');
  const { data, error } = await _supa
    .from('lawyer_profiles')
    .select('*')
    .eq('is_profile_complete', true)
    .eq('is_verified', true)
    .order('experience_years', { ascending: false })
    .limit(50);
  if (error || !data || data.length === 0) {
    console.log('[API] getLawyerProfiles falling back to seed, error:', error, 'dataLen:', data?.length ?? 0);
    // Fall back to seed data when DB has no real profiles yet
    return SEED_LAWYERS.map((l, i) => ({
      id: i + 1,
      user_id: -(i + 1),
      full_name: l.name,
      email: l.email,
      specialization: l.specialization,
      secondary_specs: [],
      experience_years: l.experience_years,
      bar_council_id: l.bar_council_id,
      bar_council_state: 'India',
      bio: l.bio,
      languages: ['English', 'Hindi'],
      court_practice: ['District Court', 'High Court'],
      fee_per_hour: 1000,
      is_verified: true,
      is_profile_complete: true,
      profile_photo_url: '',
      terms_accepted: true,
      terms_accepted_at: null,
      created_at: new Date().toISOString(),
    }));
  }
  return data as LawyerProfile[];
}

/** Returns today's date as YYYY-MM-DD in the user's LOCAL timezone (avoids UTC off-by-one). */
function localDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ── Time-slot API ─────────────────────────────────────────────────
export async function createSlots(
  lawyerId: number,
  slots: { slot_date: string; start_time: string; end_time: string }[],
): Promise<void> {
  const rows = slots.map((s) => ({ lawyer_id: lawyerId, ...s, is_booked: false }));
  const { error } = await _supa.from('time_slots').insert(rows);
  if (error) throw new Error(error.message);
}

export async function deleteSlot(slotId: number): Promise<void> {
  const { error } = await _supa.from('time_slots').delete().eq('id', slotId).eq('is_booked', false);
  if (error) throw new Error(error.message);
}

export async function getLawyerSlots(lawyerId: number, fromDate?: string): Promise<TimeSlot[]> {
  const from = fromDate ?? localDateStr();
  const { data, error } = await _supa
    .from('time_slots')
    .select('*')
    .eq('lawyer_id', lawyerId)
    .gte('slot_date', from)
    .order('slot_date', { ascending: true })
    .order('start_time', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as TimeSlot[];
}

/**
 * Delete unbooked slots whose end_time has already passed.
 * Called by SlotManagerPage on load so stale empty slots are cleaned up automatically.
 */
export async function cleanExpiredSlots(lawyerId: number): Promise<void> {
  const today = localDateStr();
  const nowTime = new Date().toTimeString().slice(0, 8); // 'HH:MM:SS'
  // Delete slots on past dates (unbooked only)
  await _supa
    .from('time_slots')
    .delete()
    .eq('lawyer_id', lawyerId)
    .eq('is_booked', false)
    .lt('slot_date', today);
  // Delete slots that are today but whose end_time has already passed
  await _supa
    .from('time_slots')
    .delete()
    .eq('lawyer_id', lawyerId)
    .eq('is_booked', false)
    .eq('slot_date', today)
    .lt('end_time', nowTime);
}

/**
 * Auto-complete booked/active appointments whose slot window has ended.
 * This handles cases where the consultation happened but completeAppointment
 * was never explicitly called (e.g. browser closed mid-session).
 */
export async function expireStaleAppointments(lawyerProfileId: number): Promise<void> {
  const today = localDateStr();
  const nowTime = new Date().toTimeString().slice(0, 8);
  // Find booked/active appointments for this lawyer whose slot has ended
  const { data } = await _supa
    .from('appointments')
    .select('id, time_slots(slot_date, end_time)')
    .eq('lawyer_id', lawyerProfileId)
    .in('status', ['booked', 'active']);
  if (!data) return;
  type Row = { id: number; time_slots: { slot_date: string; end_time: string } | null };
  const expiredIds = (data as unknown as Row[])
    .filter(({ time_slots: ts }) => {
      if (!ts) return false;
      if (ts.slot_date < today) return true;
      if (ts.slot_date === today && ts.end_time <= nowTime) return true;
      return false;
    })
    .map(({ id }) => id);
  if (expiredIds.length === 0) return;
  await _supa
    .from('appointments')
    .update({ status: 'completed', transcript_summary: 'Session expired — auto-closed after slot end time.', updated_at: new Date().toISOString() })
    .in('id', expiredIds);
}

/**
 * Auto-complete a client's booked/active appointments whose slot window has ended.
 * Called from the client side on page load and periodically so the UI stays accurate
 * without waiting for the lawyer to open their dashboard.
 */
export async function expireClientAppointments(clientId: number): Promise<number> {
  const today = localDateStr();
  const nowTime = new Date().toTimeString().slice(0, 8);
  const { data } = await _supa
    .from('appointments')
    .select('id, time_slots(slot_date, end_time)')
    .eq('client_id', clientId)
    .in('status', ['booked', 'active']);
  if (!data) return 0;
  type Row = { id: number; time_slots: { slot_date: string; end_time: string } | null };
  const expiredIds = (data as unknown as Row[])
    .filter(({ time_slots: ts }) => {
      if (!ts) return false;
      if (ts.slot_date < today) return true;
      if (ts.slot_date === today && ts.end_time <= nowTime) return true;
      return false;
    })
    .map(({ id }) => id);
  if (expiredIds.length === 0) return 0;
  await _supa
    .from('appointments')
    .update({ status: 'completed', transcript_summary: 'Session expired — auto-closed after slot end time.', updated_at: new Date().toISOString() })
    .in('id', expiredIds);
  return expiredIds.length;
}

export async function getAvailableSlots(lawyerId: number): Promise<TimeSlot[]> {
  const today = localDateStr();
  const nowTime = new Date().toTimeString().slice(0, 8); // 'HH:MM:SS'
  const { data, error } = await _supa
    .from('time_slots')
    .select('*')
    .eq('lawyer_id', lawyerId)
    .eq('is_booked', false)
    .gte('slot_date', today)
    .order('slot_date', { ascending: true })
    .order('start_time', { ascending: true })
    .limit(60);
  if (error) throw new Error(error.message);
  // Also strip out today's slots whose end_time has already passed
  return (data ?? [] as TimeSlot[]).filter((s: TimeSlot) =>
    s.slot_date > today || s.end_time > nowTime,
  );
}

/**
 * Subscribe to real-time changes on a lawyer's available slots:
 * - INSERT → lawyer added a new slot (always unbooked)
 * - UPDATE → slot was booked or deleted-flag toggled
 * - DELETE → lawyer removed a slot
 * lawyerId here is lawyer_profiles.id (the profile PK used in time_slots.lawyer_id).
 */
export function subscribeToAvailableSlots(
  lawyerId: number,
  onAdd: (slot: TimeSlot) => void,
  onRemoveOrBook: (slotId: number) => void,
) {
  const today = localDateStr();
  const channel = _supa
    .channel(`slots:${lawyerId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'time_slots', filter: `lawyer_id=eq.${lawyerId}` },
      (payload) => {
        const slot = payload.new as TimeSlot;
        const nowTime = new Date().toTimeString().slice(0, 8);
        // Only surface future, unbooked slots that haven't already expired today
        const notExpired = slot.slot_date > today || slot.end_time > nowTime;
        if (!slot.is_booked && slot.slot_date >= today && notExpired) onAdd(slot);
      },
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'time_slots', filter: `lawyer_id=eq.${lawyerId}` },
      (payload) => {
        const slot = payload.new as TimeSlot;
        // Slot became booked or date passed → remove from picker
        if (slot.is_booked || slot.slot_date < today) onRemoveOrBook(slot.id);
      },
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'time_slots', filter: `lawyer_id=eq.${lawyerId}` },
      (payload) => {
        onRemoveOrBook((payload.old as TimeSlot).id);
      },
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

// ── Appointment API ───────────────────────────────────────────────
export async function bookAppointment(
  clientId: number,
  lawyerId: number,
  slotId: number,
  problemDescription: string,
  domain: string,
): Promise<Appointment> {
  // 1. Mark slot as booked (optimistic lock)
  const { error: slotErr } = await _supa
    .from('time_slots')
    .update({ is_booked: true })
    .eq('id', slotId)
    .eq('is_booked', false);
  if (slotErr) throw new Error('Slot is no longer available.');

  // 2. Create appointment
  const { data, error } = await _supa
    .from('appointments')
    .insert({
      client_id: clientId,
      lawyer_id: lawyerId,
      slot_id: slotId,
      problem_description: problemDescription,
      domain,
      status: 'booked',
    })
    .select('*, time_slots(*), lawyer_profiles(*)')
    .single();
  if (error) throw new Error(error.message);

  // 3. Notify lawyer — use lawyer_profiles.user_id so the notification query matches session.userId
  const apptData = data as Appointment;
  const lawyerUserIdRow = await _supa
    .from('lawyer_profiles')
    .select('user_id')
    .eq('id', lawyerId)
    .maybeSingle();
  const lawyerUserId = lawyerUserIdRow.data?.user_id ?? lawyerId;

  await _supa.from('notifications').insert({
    user_id: lawyerUserId,
    type: 'booking',
    title: '📅 New Appointment Booked',
    body: `A client has booked a consultation with you for ${apptData.time_slots?.slot_date ?? ''} at ${apptData.time_slots?.start_time ?? ''}. Domain: ${domain}.`,
    appointment_id: apptData.id,
  });

  return apptData;
}

export async function getAppointment(roomId: string): Promise<Appointment | null> {
  const { data } = await _supa
    .from('appointments')
    .select('*, time_slots(*), lawyer_profiles(*)')
    .eq('room_id', roomId)
    .maybeSingle();
  return (data as Appointment) ?? null;
}

/**
 * Lightweight query — returns the single active/booked appointment for a client
 * that is currently within its slot window (or status = 'active').
 * Used by the Navbar to show the "Return to Room" button.
 */
export async function getActiveAppointment(clientId: number): Promise<Appointment | null> {
  // Fetch recent booked/active appointments — no nested filter (not supported by PostgREST)
  const { data } = await _supa
    .from('appointments')
    .select('id, room_id, status, domain, slot_id, time_slots(slot_date, start_time, end_time)')
    .eq('client_id', clientId)
    .in('status', ['booked', 'active'])
    .order('created_at', { ascending: false })
    .limit(10);
  if (!data || data.length === 0) return null;
  type ActiveRow = {
    id: number; room_id: string; status: string;
    domain: string | null; slot_id: number;
    time_slots: { slot_date: string; start_time: string; end_time: string } | null;
  };
  const now = Date.now();
  const found = (data as unknown as ActiveRow[]).find((a) => {
    // Already active (lawyer started it)
    if (a.status === 'active') return true;
    // Booked + currently within slot window
    const ts = a.time_slots;
    if (!ts) return false;
    const start = new Date(`${ts.slot_date}T${ts.start_time}`).getTime();
    const end   = new Date(`${ts.slot_date}T${ts.end_time}`).getTime();
    return now >= start && now <= end;
  });
  return (found ?? null) as Appointment | null;
}

export async function getClientAppointments(clientId: number): Promise<Appointment[]> {
  const { data, error } = await _supa
    .from('appointments')
    .select('*, time_slots(*), lawyer_profiles(*)')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Appointment[];
}

export async function getLawyerAppointments(userId: number): Promise<Appointment[]> {
  // appointments.lawyer_id = lawyer_profiles.id (profile PK), but callers supply session.userId
  // so resolve profile.id first, then query appointments
  const { data: profileRow } = await _supa
    .from('lawyer_profiles')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();
  if (!profileRow) return [];
  const { data, error } = await _supa
    .from('appointments')
    .select('*, time_slots(*)')
    .eq('lawyer_id', profileRow.id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Appointment[];
}

export async function startAppointment(appointmentId: number): Promise<void> {
  await _supa
    .from('appointments')
    .update({ status: 'active', updated_at: new Date().toISOString() })
    .eq('id', appointmentId);
}

export async function completeAppointment(appointmentId: number, summary: string): Promise<void> {
  await _supa
    .from('appointments')
    .update({ status: 'completed', transcript_summary: summary, updated_at: new Date().toISOString() })
    .eq('id', appointmentId);
}

export async function cancelAppointment(appointmentId: number, reason: string): Promise<void> {
  // Free the slot
  const { data: appt } = await _supa
    .from('appointments')
    .select('slot_id')
    .eq('id', appointmentId)
    .maybeSingle();
  if (appt?.slot_id) {
    await _supa.from('time_slots').update({ is_booked: false }).eq('id', appt.slot_id);
  }
  await _supa
    .from('appointments')
    .update({ status: 'cancelled', violation_reason: reason, updated_at: new Date().toISOString() })
    .eq('id', appointmentId);
}

// ── Messaging API ─────────────────────────────────────────────────
export async function sendConsultationMessage(
  appointmentId: number,
  senderId: number,
  senderRole: 'client' | 'lawyer',
  content: string,
  lawyerProfileId: number,
  isVoice = false,
): Promise<ConsultationMessage> {
  const { data, error } = await _supa
    .from('consultation_messages')
    .insert({ appointment_id: appointmentId, sender_id: senderId, sender_role: senderRole, content, is_voice: isVoice })
    .select()
    .single();
  if (error) throw new Error(error.message);
  const msg = data as ConsultationMessage;

  // Run Guardian check asynchronously (fire-and-forget from client)
  if (senderRole === 'lawyer') {
    _supa.functions
      .invoke('lexaid-guardian', {
        body: {
          appointment_id: appointmentId,
          message_id:     msg.id,
          content,
          lawyer_id:      lawyerProfileId,
          sender_id:      senderId,
          sender_role:    senderRole,
        },
      })
      .catch(console.warn);
  }

  return msg;
}

export async function getConsultationMessages(appointmentId: number): Promise<ConsultationMessage[]> {
  const { data, error } = await _supa
    .from('consultation_messages')
    .select('*')
    .eq('appointment_id', appointmentId)
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ConsultationMessage[];
}

/** Subscribe to realtime messages for a consultation room */
export function subscribeToMessages(
  appointmentId: number,
  onMessage: (msg: ConsultationMessage) => void,
) {
  const channel = _supa
    .channel(`messages:${appointmentId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'consultation_messages', filter: `appointment_id=eq.${appointmentId}` },
      (payload) => onMessage(payload.new as ConsultationMessage),
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

/** Subscribe to realtime appointment status changes */
/**
 * Subscribe to real-time status updates for a client's appointments.
 * Fires on any UPDATE to an appointment owned by this client —
 * e.g. booked → active (lawyer joins), active → completed, cancelled, violated.
 * clientId = users.id (the client's user PK).
 */
export function subscribeToClientAppointments(
  clientId: number,
  onUpdate: (updated: Partial<Appointment>) => void,
): () => void {
  // Append timestamp so each call gets a brand-new channel — avoids "cannot add
  // postgres_changes callbacks after subscribe()" when React StrictMode double-invokes effects.
  const channel = _supa
    .channel(`client-appointments:${clientId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'appointments', filter: `client_id=eq.${clientId}` },
      (payload) => onUpdate(payload.new as Partial<Appointment>),
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

export function subscribeToAppointment(
  appointmentId: number,
  onUpdate: (appt: Partial<Appointment>) => void,
) {
  const channel = _supa
    .channel(`appointment:${appointmentId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'appointments', filter: `id=eq.${appointmentId}` },
      (payload) => onUpdate(payload.new as Partial<Appointment>),
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

/**
 * Subscribe to all appointment changes for a lawyer:
 * - INSERT fires when a client books a new appointment
 * - UPDATE fires when an appointment's status changes (active, completed, cancelled)
 * userId = session.userId (users table PK); internally resolved to lawyer_profiles.id for filtering.
 */
export async function subscribeToLawyerAppointments(
  userId: number,
  onInsert: (appt: Appointment) => void,
  onUpdate: (appt: Partial<Appointment>) => void,
): Promise<() => void> {
  // Resolve lawyer_profiles.id from user_id so the Realtime filter uses the correct PK
  const { data: profileRow } = await _supa
    .from('lawyer_profiles')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();
  const profileId = profileRow?.id;
  if (!profileId) return () => {};

  const channel = _supa
    .channel(`lawyer-appointments:${profileId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'appointments', filter: `lawyer_id=eq.${profileId}` },
      async (payload) => {
        const { data } = await _supa
          .from('appointments')
          .select('*, time_slots(*)')
          .eq('id', (payload.new as Appointment).id)
          .maybeSingle();
        if (data) onInsert(data as Appointment);
      },
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'appointments', filter: `lawyer_id=eq.${profileId}` },
      (payload) => onUpdate(payload.new as Partial<Appointment>),
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

// ── Notifications API ─────────────────────────────────────────────
export async function getNotifications(userId: number): Promise<AppNotification[]> {
  const { data } = await _supa
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(notifId: number): Promise<void> {
  await _supa.from('notifications').update({ is_read: true }).eq('id', notifId);
}

export async function markAllNotificationsRead(userId: number): Promise<void> {
  await _supa.from('notifications').update({ is_read: true }).eq('user_id', userId);
}

export function subscribeToNotifications(
  userId: number,
  onNotif: (n: AppNotification) => void,
) {
  const channel = _supa
    .channel(`notifs:${userId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
      (payload) => onNotif(payload.new as AppNotification),
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

// ── Supabase client export (for direct use in components) ─────────
export { _supa as supabase };

// ── Shared Documents ──────────────────────────────────────────────
export interface SharedDocument {
  id: number;
  appointment_id: number;
  uploader_role: 'client' | 'lawyer';
  file_name: string;
  file_url: string;
  file_type: string;
  uploaded_at: string;
}

export async function getSharedDocuments(appointmentId: number): Promise<SharedDocument[]> {
  const { data } = await _supa
    .from('shared_documents')
    .select('*')
    .eq('appointment_id', appointmentId)
    .order('uploaded_at', { ascending: true });
  return (data ?? []) as SharedDocument[];
}

export async function uploadSharedDocument(
  appointmentId: number,
  uploaderRole: 'client' | 'lawyer',
  file: File,
): Promise<SharedDocument> {
  const ext = file.name.split('.').pop() ?? 'bin';
  const path = `${appointmentId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { data: uploadData, error: uploadErr } = await _supa.storage
    .from('consultation-docs')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadErr) throw uploadErr;
  const { data: urlData } = _supa.storage.from('consultation-docs').getPublicUrl(uploadData.path);
  const { data: row, error: insertErr } = await _supa
    .from('shared_documents')
    .insert({
      appointment_id: appointmentId,
      uploader_role: uploaderRole,
      file_name: file.name,
      file_url: urlData.publicUrl,
      file_type: file.type,
    })
    .select()
    .maybeSingle();
  if (insertErr) throw insertErr;
  return row as SharedDocument;
}

export function subscribeToDocuments(
  appointmentId: number,
  onDoc: (doc: SharedDocument) => void,
): () => void {
  const channel = _supa
    .channel(`docs:${appointmentId}:${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'shared_documents', filter: `appointment_id=eq.${appointmentId}` },
      (payload) => onDoc(payload.new as SharedDocument),
    )
    .subscribe();
  return () => { _supa.removeChannel(channel); };
}

// ═══════════════════════════════════════════════════════════════════
// ── PAYMENT TYPES & API ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════

export interface Payment {
  id: string;
  user_id: number;
  appointment_id: number | null;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  amount_inr: number;
  fee_tier: string;
  status: 'pending' | 'held' | 'released' | 'refunded' | 'failed';
  payment_type: 'consultation' | 'subscription' | 'document_review';
  customer_email: string | null;
  customer_name: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: number;
  stripe_subscription_id: string | null;
  stripe_customer_id: string | null;
  plan: string;
  status: 'active' | 'cancelled' | 'expired' | 'incomplete';
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
}

export interface DocumentReview {
  id: string;
  client_id: number;
  lawyer_profile_id: number | null;
  document_name: string;
  document_url: string;
  review_fee_inr: number;
  review_fee_paid: boolean;
  review_status: 'pending' | 'in_review' | 'completed' | 'cancelled';
  feedback: string | null;
  stripe_session_id: string | null;
  payment_id: string | null;
  created_at: string;
}

// ── Helpers ──────────────────────────────────────────────────────

export function getOrigin(): string {
  return window.location.origin;
}

/** Create a Stripe Checkout session for one of the 3 payment modes */
export async function createStripeCheckout(payload: {
  type: 'consultation' | 'subscription' | 'document_review';
  user_id: number;
  // consultation
  appointment_id?: number;
  lawyer_name?: string;
  amount_inr?: number;
  // document_review
  document_review_id?: string;
  document_name?: string;
  review_fee_inr?: number;
}): Promise<{ url: string; session_id: string }> {
  const { data, error } = await _supa.functions.invoke('create-stripe-checkout', {
    body: { ...payload, origin: getOrigin() },
  });
  if (error) {
    const msg = await error?.context?.text?.() ?? error.message;
    throw new Error(msg);
  }
  if (data?.code !== 'SUCCESS') throw new Error(data?.message ?? 'Checkout creation failed');
  return data.data;
}

/** Verify a completed Stripe session and update DB records */
export async function verifyStripePayment(sessionId: string, type: string): Promise<{
  verified: boolean;
  type: string;
  appointment_id?: number;
  payment_id?: string;
  review_id?: string;
  stripe_subscription_id?: string;
}> {
  const { data, error } = await _supa.functions.invoke('verify-stripe-payment', {
    body: { session_id: sessionId, type },
  });
  if (error) {
    const msg = await error?.context?.text?.() ?? error.message;
    throw new Error(msg);
  }
  if (data?.code !== 'SUCCESS') throw new Error(data?.message ?? 'Verification failed');
  return data.data;
}

/** Release escrowed consultation payment to lawyer */
export async function releaseEscrow(appointmentId: number): Promise<void> {
  const { error } = await _supa.functions.invoke('release-escrow', {
    body: { appointment_id: appointmentId },
  });
  if (error) console.warn('release-escrow:', error.message);
}

/** Get current subscription status for a user */
export async function getUserSubscription(userId: number): Promise<Subscription | null> {
  const { data } = await _supa
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return data as Subscription | null;
}

/** Get payment history for a user */
export async function getUserPayments(userId: number): Promise<Payment[]> {
  const { data } = await _supa
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  return Array.isArray(data) ? (data as Payment[]) : [];
}

/** Create a document review record */
export async function createDocumentReview(payload: {
  client_id: number;
  lawyer_profile_id: number;
  document_name: string;
  document_url: string;
  review_fee_inr: number;
}): Promise<DocumentReview> {
  const { data, error } = await _supa
    .from('document_reviews')
    .insert(payload)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as DocumentReview;
}

/** Get document reviews for a client */
export async function getClientDocumentReviews(clientId: number): Promise<DocumentReview[]> {
  const { data } = await _supa
    .from('document_reviews')
    .select('*')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(20);
  return Array.isArray(data) ? (data as DocumentReview[]) : [];
}

// ═══════════════════════════════════════════════════════════════════
// ── RAZORPAY CLIENT HELPERS ──────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════

export interface RazorpayOrderPayload {
  type: 'consultation' | 'subscription' | 'document_review';
  user_id: number;
  // consultation
  appointment_id?: number;
  lawyer_name?: string;
  amount_inr?: number;
  // document_review
  document_review_id?: string;
  document_name?: string;
  review_fee_inr?: number;
}

export interface RazorpayOrderResult {
  type: string;
  key_id: string;
  // one-time orders
  razorpay_order_id?: string;
  amount?: number;
  currency?: string;
  payment_id?: string;
  appointment_id?: number;
  document_review_id?: string;
  name?: string;
  description?: string;
  // subscriptions
  razorpay_subscription_id?: string;
}

export interface RazorpayVerifyPayload {
  type: string;
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
  razorpay_subscription_id?: string;
  payment_id?: string;
  appointment_id?: number;
  document_review_id?: string;
  user_id?: number;
}

/** Dynamically load the Razorpay checkout.js script (idempotent). */
export function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as unknown as Record<string, unknown>).Razorpay) { resolve(); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay checkout.js'));
    document.body.appendChild(script);
  });
}

/** Create a Razorpay order/subscription via Edge Function. */
export async function createRazorpayOrder(
  payload: RazorpayOrderPayload,
): Promise<RazorpayOrderResult> {
  const { data, error } = await _supa.functions.invoke('create-razorpay-order', {
    body: payload,
  });
  if (error) {
    const msg = await error?.context?.text?.() ?? error.message;
    throw new Error(msg);
  }
  if (data?.code !== 'SUCCESS') throw new Error(data?.message ?? 'Order creation failed');
  return data.data as RazorpayOrderResult;
}

/** Verify a completed Razorpay payment via Edge Function. */
export async function verifyRazorpayPayment(
  payload: RazorpayVerifyPayload,
): Promise<{ verified: boolean; type: string; payment_id?: string; appointment_id?: number; document_review_id?: string }> {
  const { data, error } = await _supa.functions.invoke('verify-razorpay-payment', {
    body: payload,
  });
  if (error) {
    const msg = await error?.context?.text?.() ?? error.message;
    throw new Error(msg);
  }
  if (data?.code !== 'SUCCESS') throw new Error(data?.message ?? 'Verification failed');
  return data.data;
}

/**
 * Open the Razorpay checkout modal.
 * Resolves with payment identifiers on success; rejects if dismissed or failed.
 */
export function openRazorpayCheckout(options: {
  key: string;
  order_id?: string;
  subscription_id?: string;
  amount?: number;
  currency?: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<{ razorpay_payment_id: string; razorpay_order_id?: string; razorpay_signature?: string; razorpay_subscription_id?: string }> {
  return new Promise((resolve, reject) => {
    const RazorpayConstructor = (window as unknown as Record<string, new (opts: unknown) => { open(): void }>).Razorpay;
    const rzp = new RazorpayConstructor({
      ...options,
      currency: options.currency ?? 'INR',
      image: '/lexaid-logo.png',
      theme: { color: '#1E3A5F' },
      modal: {
        ondismiss: () => reject(new Error('Payment dismissed by user')),
      },
      handler: (response: { razorpay_payment_id: string; razorpay_order_id?: string; razorpay_signature?: string; razorpay_subscription_id?: string }) => {
        resolve(response);
      },
    });
    rzp.open();
  });
}
