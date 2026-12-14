# Deck Restoration Plus (DRP) — Estimator & Platform Command Center

[![Node.js](https://img.shields.io/badge/Node.js-v20%2B-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.x-purple.svg)](https://vitejs.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen.svg)](https://www.mongodb.com/)
[![Railway](https://img.shields.io/badge/Railway-Production%20Live-blueviolet.svg)](https://deckestimator.up.railway.app)

An enterprise-grade, full-stack **Deck Restoration Estimator, Lead Dispatch, and Contractor Management Platform** built with a modular Node.js/Express + MongoDB backend and a React + Vite single-page frontend.

---

## 🌐 Live Production & Preferred Domain

- **Preferred Production Domain:** `https://deckestimatorplus.com`
- **Web Application (Railway):** [https://deckestimator.up.railway.app](https://deckestimator.up.railway.app)
- **REST API & Health Check (Backend):** [https://deckestimator-api.up.railway.app/api/v1/health](https://deckestimator-api.up.railway.app/api/v1/health)

---

## 📞 Contact & Support Details

- **Office Address:** 152 Indian Mills Road, Unit #B, Shamong, NJ 08088
- **Toll-Free:** `(866) 440-DECK` / `(866) 440-3325`
- **Office Phone:** `(609) 268-3436`
- **WhatsApp:** `(609) 351-6117`
- **Support Email:** `support@deckestimatorplus.com`
- **Operating Hours:** `Mon-Fri, 8:00 AM - 5:00 PM ET`

---

## 🌟 Core Portals & Capabilities

### 1. 🏡 Customer Portal
- **Continuous Deck Restoration Estimator**: Real-time calculation engine supporting deck shapes, linear railings (`4 sq ft/LF`), count-based stair steps (`12 sq ft/step`), fascia, posts, joists, pergola, privacy walls, wood species modifiers, elevation access tiers, and stacked-finish add-ons, with mandatory Project / Deck Name validation.
- **Deck Condition & Photo Assessment**: Upload daylight deck photos, report structural conditions (good, weathered, mold, peeling, cracked, loose, rotted, warped, water-damaged), and convert estimates directly into verified booking inquiries (`Estimation Service`) synced with Admin Leads and Projects.
- **Role-Isolated Estimate Output & Horizontal Excel Exports**: Customers receive a clean, transparent single-number total with a **checkbox-based $3,000 minimum job price (2027 standard)** toggle (showing the pure calculated price by default until checked), plus one-click **PDF** and **horizontal-column Excel/CSV** exports (single & batch).
- **Profile & Self-Service Account Deletion**: Manage contact details, address, avatar, password, or permanently delete account from MongoDB.

### 2. 🔨 Contractor Portal
- **Verification & Compliance Hub**: Upload Contractor License, General Liability Insurance, and Business Registration certificates for administrative review.
- **Wholesale Trade Discounts & Minimum Toggle**: Automatic **5% default wholesale contractor discount** (or custom admin-tuned individual percentage override) applied directly inside the estimator, plus the ability to toggle the **$3,000 minimum-price rule ON or OFF** for contractor quotes.
- **Full Technical Breakdown & Repair Engine**: View itemized base hours, wood/access labor adjustments (`$250/hr`), low–high pricing ranges, and overlap-prevented repair estimates.
- **Leads, Projects & Commissions**: Manage assigned customer leads, track 4-stage project progress, and monitor commissions/earnings.
- **Profile & Self-Service Account Deletion**: Manage personal/business credentials, compliance documents, or permanently delete account.

### 3. 🛡️ Administrator Command Center
- **Live Executive Dashboard**: Real-time KPIs, growth percentages, activity trends, and resilient database count fallbacks so metrics never drop to zero.
- **User Management & Dossier Profiles**: Multi-tab user directory (`Active`, `Blocked`, `Inactive`), bulk/individual permanent DB deletion (allowing clean email re-registration), block/unblock moderation, and full user dossier pages with real estimates, decks, enquiries, and direct PDF downloads.
- **Verification & Progress**: Review contractor applications, compliance documents, and wholesale discount requests with live sidebar alert bubbles.
- **Lead Management & 4-Stage Projects**: Differentiated `Reach Out` / `Support` vs. `Estimation Service` lead routing (every Reach Out, Support, and Contact Us submission creates a dedicated Lead record), uploaded photo inspection, horizontal-column PDF/CSV/Excel exports, and live stage updates synced to Customer/Contractor portals.
- **Pricing & Discounts Tuning Engine**: Live editing of Master Rates (`$250/hr`, `$3,000` minimum job floor, `$200` travel fee, `100 sq. ft./gal` cleaners & `150 sq. ft./gal` stain coverage), 12-cell Base Rate Card Matrix, Wood Species, Deck Components, Scope of Work production speeds, and Individual Contractor Trade Discount tuning.
- **Reports, Analytics & Audit Trail**: Real-time revenue analytics, leads & projects charts, contractor leaderboard, catalog/wood demand plots, and a **System Audit Trail** with concise summaries and **See More / See Less** expansion.
- **System Settings & Targeted Notifications**: Search and multi-select specific customers/contractors by name, email, phone, or company to dispatch in-app notifications, configure contact channels, and monitor database diagnostics.
- **Admin Guidelines & Manuals**: Interactive operational SOPs with direct one-click PDF downloads for both the **Admin Manual** and **Calculator Engine & Formulas Guide**.

---

## 🔐 Authentication, Security & UX Enhancements
- **Hardened Authentication & RBAC**: Bcrypt password hashing, 8-character minimum signup validation, per-module `requireAdminPermission` enforcement, protected private `/uploads` routes, and static support contact notice (`support@deckestimatorplus.com`, `(866) 440-DECK`) for password assistance.
- **User-Isolated Notifications**: Newly registered accounts start with 0 notifications; includes per-notification dismiss (`✕`), Mark All Read, and Clear All actions.
- **Resilient Route Loading**: `lazyWithRetry` + `RouteErrorBoundary` stale-chunk auto-recovery, top-bar route loading indicator, and global scroll-to-top on navigation.

---

## 🧮 Calculator Engine Internal Working

The complete mathematical model (`F1–F15`), rate cards, production speeds, wood/access modifiers, damage overlap-prevention rules, and verified worked examples are documented in:
- **[Calculator Engine Specification](docs/DECK_RESTORATION_PLUS_CALCULATOR_ENGINE_SPECIFICATION.md)**

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js**: v20+
- **npm**: v9+
- **MongoDB Atlas** or local MongoDB instance

### 1. Clone & Configure
```bash
git clone https://github.com/ashokkumarboya93/deckestimator.git
cd deckestimator
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env       # Configure MONGODB_URI, JWT_SECRET, FRONTEND_URL
npm install
npm run dev                # Runs Express API on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd ../frontend
cp .env.example .env       # Configure VITE_API_BASE_URL=http://localhost:5000/api/v1
npm install
npm run dev                # Runs Vite SPA on http://localhost:5173
```

---

## 🏗️ Repository Structure

```text
DeckEstimator/
├── README.md
├── backend/
│   ├── src/
│   │   ├── config/          # Database connection, env, CORS, seeders
│   │   ├── middleware/      # JWT auth, RBAC, validation, error handler
│   │   ├── modules/         # auth, users, decks, estimates, pricing,
│   │   │                    # discounts, leads, contractors, commissions, admin
│   │   ├── shared/          # Constants, custom errors, AuditLog model
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
├── docs/
│   ├── DECK_RESTORATION_PLUS_CALCULATOR_ENGINE_SPECIFICATION.md
│   ├── Admin_Complete_Desc.md
│   ├── API-Manual-Testing-Guide.md
│   └── COMPLETE_PAGE_BY_PAGE_TESTING_GUIDE.md
└── frontend/
    └── src/
        ├── app/             # Router & App root (with global scroll-to-top)
        ├── assets/styles/   # Global CSS & pure CSS V-Grade loader
        ├── components/      # Shared modals, skeletons, WelcomeGreetingModal
        ├── context/         # AuthContext & notification state
        ├── features/        # auth, landing, customer, contractor, admin
        └── utils/           # reportExport.js, adminGuidelinesPdf.js, imageOptimizer.js
```

---

## 🧪 Verification & Testing

- **Frontend Production Build:** `npm --prefix frontend run build`
- **Backend Automated Tests:** `npm --prefix backend test`
- **API Health Check:** `GET /api/v1/health`

---

## 📄 License
ISC License — Deck Restoration Plus (DRP).
