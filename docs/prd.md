# Requirements Document

## 1. Application Overview

**Application Name**: LexAid

**Description**: LexAid is a production-grade AI legal aid platform designed for Indian citizens, providing free and paid legal services through AI-powered question answering, intelligent case triage, lawyer matching, secure consultation services, and integrated payment solutions. The platform aligns with SDG 16.3 (equal access to justice for all).

## 2. Users and Usage Scenarios

### 2.1 Target Users
- **Clients**: Indian citizens seeking legal information, guidance, or lawyer consultations
- **Lawyers**: Verified legal professionals offering consultation services across various legal domains

### 2.2 Core Usage Scenarios
- Citizens ask legal questions and receive AI-generated answers grounded in Indian law
- Citizens subscribe to monthly plans for unlimited AI chat and video consultations
- Citizens describe legal problems and receive AI-powered domain classification and lawyer recommendations
- Citizens book and pay for consultations with matched lawyers
- Citizens pay for document review services
- Lawyers manage consultation queues, review case briefs, and receive payments

## 3. Page Structure and Functional Description

### 3.1 Page Hierarchy

```
LexAid Platform
├── Landing Page (/)
├── Authentication Page (/login)
├── Subscription Page (/subscribe)
├── RAG Chat Page (/chat)
├── AI Triage Page (/consult)
├── Lawyer Marketplace (/consult/results)
├── Payment Checkout Page (/payment/checkout)
├── Consultation Room (/consult/room/[roomId])
├── Document Review Page (/documents/review)
└── Lawyer Dashboard (/dashboard)
```

### 3.2 Landing Page (/)

**Purpose**: Introduce platform capabilities and guide users to core features

**Key Elements**:
- Hero section with headline \"Equal Justice for Every Indian\" and animated gradient text
- Two primary CTAs: \"Start Free Consultation\" (navigates to /consult) and \"Ask Legal Question\" (navigates to /chat)
- Features grid showcasing four capabilities:
  - RAG-powered Q&A
  - AI Triage
  - Lawyer Marketplace
  - Private Consultations
- Statistics bar displaying: \"10,000+ Questions Answered\", \"500+ Lawyers\", \"4 Legal Domains\", \"Free Forever\"
- Pricing section displaying three payment options:
  - Pay-per-Consultation
  - Monthly Subscription (₹299/month)
  - Document Review Micro-Payments
- SDG 16.3 badge/banner
- Footer with legal disclaimer

### 3.3 Authentication Page (/login)

**Purpose**: User registration and login

**Registration Flow**:
- User provides email, password, and selects role (Client or Lawyer)
- Real-time password strength meter displays security level
- Minimum password requirement: 8 characters
- Upon successful registration, user receives authentication token and is redirected based on role

**Login Flow**:
- User provides email and password
- Upon successful login, user receives authentication token and is redirected to /chat (Client) or /dashboard (Lawyer)

**Session Management**:
- Authentication token and user role stored locally for session persistence

### 3.4 Subscription Page (/subscribe)

**Purpose**: Monthly subscription plan purchase and management

**Subscription Plan Details**:
- Plan name: LexAid Premium
- Price: ₹299/month
- Benefits:
  - Unlimited AI chat queries
  - One video consultation per month

**Functionality**:
- Display plan details and benefits
- \"Subscribe Now\" button initiates Stripe Checkout session
- User redirected to Stripe-hosted payment page
- Upon successful payment, user redirected back with subscription activated
- Subscription status displayed: Active, Expired, Cancelled
- Current billing period end date displayed
- \"Manage Subscription\" button to cancel or update payment method

**Data Storage**:
- Store subscription record with: user_id, stripe_subscription_id, status, current_period_end, plan

### 3.5 RAG Chat Page (/chat)

**Purpose**: AI-powered legal question answering grounded in Indian law

**Access Control**:
- Free users: Limited to 5 queries per day
- Subscribed users: Unlimited queries
- Display subscription gate message for free users exceeding limit: \"Upgrade to Premium for unlimited queries\"

**Layout**:
- Left sidebar: Quick-prompt chips for common legal topics
- Main area: Message thread with user messages (right-aligned) and AI responses (left-aligned)
- Citations panel: Collapsible source cards displaying legal act references after AI response
- Input area: Textarea with Send button (Shift+Enter for newline)

**Functionality**:
- User submits legal question
- AI generates streaming response token-by-token with blinking cursor animation during generation
- System retrieves relevant legal documents and displays citations with source information (act name, section number, metadata)
- Badge displays \"⚖️ Answers grounded in Indian law\"

**Knowledge Base Coverage**:
The system references the following Indian legal acts:
1. Consumer Protection Act, 2019
2. Indian Penal Code (IPC), 1860 (key sections: 302, 420, 498A, etc.)
3. Right to Information Act, 2005
4. Code of Criminal Procedure (CrPC)
5. Hindu Marriage Act, 1955
6. Transfer of Property Act, 1882

### 3.6 AI Triage Page (/consult)

**Purpose**: Intelligent case classification and lawyer recommendation preparation

**Functionality**:
- User describes legal problem in detail via large textarea
- Upon submission, system displays animated loading state (\"Analyzing your case...\")
- System classifies problem into one of five legal domains:
  - Criminal Law
  - Property Law
  - Family Law
  - Consumer Law
  - Right to Information (RTI)
- Results display:
  - Detected domain badge
  - Confidence level bar
  - AI-generated case summary
- \"Find Lawyers\" button navigates to /consult/results with domain parameter

### 3.7 Lawyer Marketplace (/consult/results)

**Purpose**: Display ranked lawyers matching the identified legal domain

**Functionality**:
- Header displays \"Top {domain} Specialists\"
- Grid layout of lawyer cards, each containing:
  - Lawyer name
  - Specialization badge
  - Years of experience
  - Verified status badge
  - Match score displayed as circular progress indicator
  - Bio snippet
  - Bar Council ID
  - Consultation fee amount
- Lawyers ranked by urgency queue score (descending)
- \"Book Consultation\" button on each card initiates booking and payment process

**Booking and Payment Process**:
- User clicks \"Book Consultation\"
- System creates consultation record with unique room ID (UUID format) and status set to pending
- User redirected to /payment/checkout with appointment details

### 3.8 Payment Checkout Page (/payment/checkout)

**Purpose**: Process consultation payment before appointment confirmation

**Payment Flow**:
- Display appointment details: lawyer name, domain, consultation fee
- \"Proceed to Payment\" button initiates Stripe Checkout session
- User redirected to Stripe-hosted payment page
- Upon successful payment, Stripe Payment Intent created and payment status set to held
- User redirected to /consult/room/[roomId]
- Consultation status updated to active

**Data Storage**:
- Store payment record with: appointment_id, stripe_payment_intent_id, amount_inr, status (pending → held → released), fee_tier

### 3.9 Consultation Room (/consult/room/[roomId])

**Purpose**: Secure, private consultation space between client and lawyer

**Layout**:
- Room ID displayed prominently (anonymized format)
- Split layout:
  - Left panel (60%): Chat/message area
  - Right panel (40%): Guardian Audit panel

**Chat Functionality**:
- Real-time message exchange between client and lawyer
- Messages stored in consultation transcript

**Guardian Audit Panel**:
- \"Run Compliance Audit\" button
- Audit results display:
  - Compliance status indicator
  - Flagged phrases (if any off-platform bypass attempts detected)
  - AI-generated case brief summarizing consultation
- Purpose: Ensure consultations remain on-platform and compliant

**Consultation Management**:
- \"End Consultation\" button to mark consultation as completed
- Upon completion, payment status updated from held to released
- Funds transferred to lawyer account
- Consultation status: pending → active → completed

### 3.10 Document Review Page (/documents/review)

**Purpose**: Citizens pay for lawyer document review services

**Functionality**:
- User uploads document file
- Display document details: filename, file size, upload timestamp
- Select lawyer from dropdown list filtered by relevant specialization
- Display document review fee amount
- \"Request Review\" button initiates payment process
- User redirected to Stripe Checkout for micro-payment
- Upon successful payment, review_fee_paid flag set to true
- Document shared with selected lawyer
- Lawyer receives notification in dashboard
- Lawyer reviews document and provides feedback

**Data Storage**:
- Store document review record with: document_id, lawyer_id, client_id, review_fee_paid, review_status

### 3.11 Lawyer Dashboard (/dashboard)

**Purpose**: Lawyer consultation queue management, case overview, and payment tracking

**Access Control**: Restricted to users with Lawyer role

**Dashboard Components**:
- Statistics row displaying:
  - Total Cases
  - Active Now
  - Completed
  - Average Match Score
  - Total Earnings
- \"Urgent Queue\" table:
  - Lists assigned consultations sorted by urgency score
  - Displays client information, case domain, status, payment status
  - Click on row to view detailed case brief
- \"Document Review Requests\" section:
  - Lists pending document review requests
  - Displays client name, document name, review fee
  - Click to view document and submit review feedback
- Case Brief viewer:
  - Displays AI-generated case summary
  - Shows consultation transcript
  - Provides consultation metadata
- Payment History:
  - Lists completed consultations with payment amounts and release dates
  - Lists completed document reviews with payment amounts

## 4. Business Rules and Logic

### 4.1 Authentication and Authorization
- All protected routes require valid authentication token
- Token validity period: 24 hours
- Lawyer-only routes verify user role from token claims
- Unauthorized access redirects to /login

### 4.2 Subscription Management
- Subscription status checked before allowing AI chat access
- Free users limited to 5 AI chat queries per day
- Subscribed users have unlimited AI chat access
- Subscription includes one video consultation per month
- Subscription auto-renews monthly via Stripe recurring billing
- Subscription data stored with: user_id, stripe_subscription_id, status, current_period_end, plan

### 4.3 Pay-per-Consultation Payment Flow
- Consultation fee displayed on lawyer card in marketplace
- Payment processed before consultation room access granted
- Payment status progression: pending → held → released
- Funds held in escrow during consultation
- Upon consultation completion, payment status updated to released and funds transferred to lawyer
- Lawyer cancellation triggers full refund to client
- Client no-show triggers partial penalty deduction before refund

### 4.4 Document Review Payment Flow
- Document review fee displayed before upload
- Payment processed via Stripe micro-payment
- Upon successful payment, review_fee_paid flag set to true
- Document shared with selected lawyer
- Lawyer provides review feedback
- Payment released to lawyer upon review completion

### 4.5 Payment Processing via Supabase Edge Functions
- create-checkout-session: Creates Stripe Checkout session for subscriptions, consultations, and document reviews
- verify-payment: Verifies payment completion and updates database records
- release-escrow: Releases held consultation payments to lawyer accounts
- handle-webhook: Processes Stripe webhook events for subscription renewals, payment confirmations, and cancellations

### 4.6 RAG Chat Logic
- System retrieves top 5 most relevant legal document chunks per query
- AI response generation uses retrieved context to ground answers
- Citations extracted from retrieved documents and displayed after response completion
- Each citation includes: legal act name, section number, relevant text snippet

### 4.7 AI Triage Classification
- System analyzes problem description and assigns to one of five legal domains
- Confidence score calculated and displayed
- AI generates summary highlighting key legal issues

### 4.8 Lawyer Ranking Algorithm
- Lawyers filtered by specialization matching detected domain
- Ranking based on urgency_queue_score (higher score = higher priority)
- Only verified lawyers displayed in marketplace

### 4.9 Consultation Lifecycle
- Status progression: pending (after booking) → active (during consultation) → completed (after ending)
- Room ID generated as UUID for anonymization and security
- Transcript stored throughout consultation lifecycle
- Payment status synchronized with consultation status

### 4.10 Guardian Audit Logic
- Scans consultation transcript for off-platform bypass attempts (e.g., phone numbers, external contact information)
- Flags non-compliant phrases
- Generates compliance status: compliant or non-compliant
- Produces AI case brief summarizing consultation content

### 4.11 Lawyer Queue Management
- Consultations assigned to lawyers based on specialization match
- Queue sorted by urgency_queue_score (descending)
- Lawyers can view all assigned consultations in dashboard
- Payment status displayed for each consultation

## 5. Exception and Boundary Conditions

| Scenario | Handling |
|----------|----------|
| User submits empty query in chat | Display error message: \"Please enter a legal question\" |
| Free user exceeds daily AI chat limit | Display subscription gate: \"Upgrade to Premium for unlimited queries\" |
| User attempts to book consultation without active subscription or payment | Redirect to /payment/checkout |
| Payment processing fails during checkout | Display error message and retry option |
| Stripe webhook delivery fails | Retry webhook processing with exponential backoff |
| Lawyer cancels confirmed consultation | Trigger full refund to client, update consultation status to cancelled |
| Client no-show for consultation | Apply partial penalty, refund remaining amount, update status |
| No lawyers available for detected domain | Display message: \"No specialists currently available. Please try again later.\" |
| Authentication token expired | Redirect to /login with message: \"Session expired. Please log in again.\" |
| Non-lawyer user attempts to access /dashboard | Redirect to /login with error: \"Access denied. Lawyer role required.\" |
| Invalid room ID in consultation URL | Display 404 error: \"Consultation room not found\" |
| Guardian Audit detects non-compliance | Flag consultation for review, display warning to both parties |
| User attempts to register with existing email | Display error: \"Email already registered. Please log in.\" |
| Password does not meet minimum requirements | Display error: \"Password must be at least 8 characters\" |
| Network error during streaming chat | Display error message and retry option |
| Consultation already marked as completed | Prevent further messages, display \"Consultation ended\" status |
| Document upload exceeds size limit | Display error: \"File size exceeds maximum allowed\" |
| Payment already processed for consultation | Prevent duplicate payment, display confirmation |
| Subscription already active | Display current subscription status, prevent duplicate subscription |

## 6. Acceptance Criteria

1. User registers as Client with email and password, receives authentication token, and is redirected to /chat
2. User subscribes to monthly plan on /subscribe, completes Stripe payment, and subscription status updates to Active
3. User submits legal question in chat, receives streaming AI response with blinking cursor animation, and views citations panel with legal act references
4. User navigates to /consult, describes legal problem, receives AI classification with domain badge and confidence score
5. User clicks \"Find Lawyers\", views ranked lawyer cards with consultation fees, clicks \"Book Consultation\", completes payment on /payment/checkout, and enters consultation room
6. User uploads document on /documents/review, selects lawyer, completes micro-payment, and document is shared with lawyer
7. Lawyer logs in, accesses /dashboard, views urgent queue with payment status, clicks on consultation to view case brief, ends consultation, and payment is released
8. Lawyer views document review request in dashboard, reviews document, submits feedback, and payment is released

## 7. Out of Scope for Current Release

- Multi-language support beyond English
- Video/audio call functionality within consultation rooms
- Mobile native applications (iOS/Android)
- Email notifications for consultation updates
- Admin panel for platform management
- Analytics dashboard for usage statistics
- Integration with external legal databases beyond the six seeded acts
- Automated case outcome tracking
- Client-lawyer messaging outside consultation rooms
- Multi-party consultations (more than one lawyer or client)
- Consultation scheduling and calendar integration
- Lawyer rating and review system
- Advanced search and filtering in lawyer marketplace
- Refund dispute resolution workflow
- Tax invoice generation for payments
- Multi-currency support beyond INR
- Promotional discount codes or coupons
- Lawyer payout schedule customization
- Client payment history export