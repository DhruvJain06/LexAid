# LexAid — AI-Powered Legal Assistance Platform

LexAid connects citizens with legal help through an AI triage chatbot, a searchable lawyer directory, real-time video consultations, and Razorpay-powered payments — all in one platform.

---

## Features

| Feature | Description |
|---|---|
| 🤖 **AI Legal Triage** | Conversational AI chatbot that analyses legal issues and suggests next steps |
| 👨‍⚖️ **Lawyer Directory** | Browse and search verified lawyers by specialisation, language, and location |
| 📅 **Appointment Booking** | Pick available time slots and book consultations directly |
| 🎥 **Consultation Room** | Real-time video call + live chat + document sharing in one room |
| 🎙️ **Voice Transcription** | In-call voice-to-text via Whisper for accessibility |
| 💳 **Payments** | Razorpay and Stripe checkout for sessions, subscriptions, and document review |
| 📄 **Document Review** | Upload legal documents for lawyer review with escrow-protected payment |
| 📊 **Dashboards** | Separate dashboards for clients (appointments, docs, subscriptions) and lawyers (earnings, reviews, stats) |
| 🔔 **Notifications** | Real-time in-app notifications for bookings, messages, and payments |
| 🌐 **Multi-language** | Language toggle with i18n support |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI | shadcn/ui, Radix UI, Tailwind CSS, Lucide Icons |
| Backend / DB | Supabase (PostgreSQL + Realtime + Storage + Auth) |
| Edge Functions | Supabase Edge Functions (Deno) |
| Payments | Razorpay and Stripe (orders + verification via Edge Functions) |
| AI Chat | Gemini 2.5 Flash via LexAid Guardian edge function |
| Voice | Whisper v3 (speech-to-text edge function) |
| Video | WebRTC (video-react) |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Routing | React Router v7 |

---

## Pages & Routes

### Public (no login required)

| Route | Page |
|---|---|
| `/` | Landing page with hero, features, and pricing |
| `/login` | Login / Register (email + OTP) |
| `/chat` | AI Legal Triage chatbot |
| `/consult` | Lawyer directory with filters |
| `/consult/results` | Lawyer search results |
| `/subscribe` | Monthly subscription plans |
| `/payment-success` | Payment confirmation screen |

### Protected — Client

| Route | Page |
|---|---|
| `/payment/checkout` | Razorpay checkout for consultations |
| `/documents/review` | Upload documents for lawyer review |
| `/book/:lawyerId` | Book an appointment with a specific lawyer |
| `/client/dashboard` | Client overview — appointments, docs, subscription |
| `/my-appointments` | Full appointment history |
| `/room/:roomId` | Live consultation room (video + chat + docs) |

### Protected — Lawyer

| Route | Page |
|---|---|
| `/lawyer/setup` | Complete lawyer profile and verification |
| `/lawyer/slots` | Manage weekly availability slots |
| `/dashboard` | Lawyer dashboard — earnings, ratings, upcoming sessions |

---

## Payment Modes

| Mode | Amount | Flow |
|---|---|---|
| Pay-per-Consultation | ₹499 / session | Create order → Razorpay checkout → verify & release escrow |
| Monthly Subscription | ₹299 / month | Create order → Razorpay checkout → activate subscription record |
| Document Review | ₹499 / document | Upload doc → create order → pay → lawyer reviews |
| Stripe Checkout | varies | Create Stripe session → redirect → verify payment |

All payment logic runs through Supabase Edge Functions — Razorpay keys are never exposed to the browser.

---

## Database Schema

| Table | Purpose |
|---|---|
| `lawyer_profiles` | Lawyer details, specialisation, verification status |
| `time_slots` | Lawyer availability slots |
| `appointments` | Booked sessions between clients and lawyers |
| `consultation_messages` | Chat messages within a consultation room |
| `shared_documents` | Files shared during consultations |
| `payments` | Payment records with Razorpay order/payment IDs |
| `subscriptions` | Client subscription records and status |
| `document_reviews` | Document review requests and status |
| `notifications` | In-app notifications |
| `violations` | Guardian AI safety flag log |

---

## Supabase Edge Functions

| Function | Purpose |
|---|---|
| `lexaid-chat` | AI triage chat (Gemini 2.5 Flash, streaming SSE) |
| `lexaid-guardian` | Content moderation / safety filter |
| `create-razorpay-order` | Creates a Razorpay order server-side |
| `verify-razorpay-payment` | Verifies Razorpay payment signature |
| `create-stripe-checkout` | Creates a Stripe Checkout session |
| `verify-stripe-payment` | Verifies a Stripe payment session and updates records |
| `release-escrow` | Releases held consultation payment to lawyer |
| `speech-to-text` | Whisper v3 voice transcription |
| `ocr-parse-image` | OCR text extraction from uploaded documents |
| `google-text-translation` | Translate text between languages |

---

## Project Structure

```
├── public/
│   ├── favicon.png
│   └── images/
├── src/
│   ├── components/
│   │   ├── common/          # RouteGuard, PageMeta, IntersectObserver
│   │   ├── lexaid/          # Domain components (Navbar, LawyerCard, ChatMessage,
│   │   │                    #   VideoCallPanel, DocumentSharePanel, VoiceMicButton …)
│   │   └── ui/              # shadcn/ui primitives (Button, Dialog, Card …)
│   ├── contexts/
│   │   ├── AuthContext.tsx  # Supabase Auth session + user state
│   │   └── LanguageContext.tsx  # i18n / language switching
│   ├── db/
│   │   └── supabase.ts      # Supabase client initialisation
│   ├── hooks/               # use-mobile, use-debounce, use-supabase-upload …
│   ├── lib/
│   │   ├── lexaid-api.ts    # All Supabase + Edge Function API helpers
│   │   └── utils.ts         # Shared utility functions
│   ├── pages/               # One file per route (see Pages & Routes above)
│   ├── services/            # Database query helpers
│   ├── types/               # TypeScript type definitions
│   ├── routes.tsx           # Centralised route config with auth guards
│   ├── App.tsx              # Root component + router setup
│   ├── main.tsx             # Entry point
│   └── index.css            # Global styles + Tailwind layers
├── supabase/
│   ├── functions/           # Edge Function source (one folder per function)
│   └── migrations/          # SQL migration files (applied in order)
├── .env.example             # Environment variable template — copy to .env
├── .gitignore
├── components.json          # shadcn/ui config
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## Local Development Setup

### Prerequisites

- Node.js ≥ 20 and npm ≥ 10
- A [Supabase](https://supabase.com) project (free tier works)
- A [Razorpay](https://razorpay.com) account (test mode keys are fine)

### 1. Clone & Install

```bash
git clone https://github.com/yourname/lexaid.git
cd lexaid
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_ID=your-app-id
```

### 3. Apply Database Migrations

In your Supabase dashboard → **SQL Editor**, run each file in `supabase/migrations/` in numbered order, or use the Supabase CLI:

```bash
supabase db push
```

### 4. Deploy Edge Functions

```bash
supabase functions deploy create-razorpay-order
supabase functions deploy verify-razorpay-payment
supabase functions deploy create-stripe-checkout
supabase functions deploy verify-stripe-payment
supabase functions deploy release-escrow
supabase functions deploy lexaid-chat
supabase functions deploy lexaid-guardian
supabase functions deploy speech-to-text
supabase functions deploy ocr-parse-image
supabase functions deploy google-text-translation
```

### 5. Set Edge Function Secrets

In the Supabase dashboard → **Edge Functions → Secrets**, add:

```
RAZORPAY_KEY_ID        = rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET    = your-razorpay-secret
STRIPE_SECRET_KEY      = sk_test_xxxxxxxxxxxxxxxxx
```

### 6. Start the Dev Server

```bash
npx vite --host 127.0.0.1
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) in your browser.

---

## Build for Production

```bash
npm run build
# Output is placed in ./dist/
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `VITE_SUPABASE_URL` | ✅ | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Supabase anonymous (public) key |
| `VITE_APP_ID` | ✅ | Platform app identifier |
| `RAZORPAY_KEY_ID` | ✅ (server) | Set in Supabase Edge Function secrets |
| `RAZORPAY_KEY_SECRET` | ✅ (server) | Set in Supabase Edge Function secrets |

> ⚠️ Never put `RAZORPAY_KEY_SECRET` or any service-role key in the frontend `.env`.

---

## Installing Node.js

**Windows** — Download the installer from [nodejs.org](https://nodejs.org) and follow the wizard.

**macOS** — Use Homebrew:
```bash
brew install node
```

Verify installation:
```bash
node -v   # should print v20.x.x or higher
npm -v    # should print 10.x.x or higher
```

---

## Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m "Add my feature"`
4. Push: `git push origin feature/my-feature`
5. Open a Pull Request

---

## License

MIT
