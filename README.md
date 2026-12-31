# CloudWise — A Cloud Service-Model and Cost Advisor

> **ABES Engineering College** · **Fundamental Cloud Computing (25VA302)** · **Cloud Hackathon 2026** · **Problem Statement 2**

--- 
 
## 1. Project Overview

**CloudWise** is a full-stack cloud advisory web application designed to help startups and student teams  analyse their application workloads, select the right cloud **service model** (`IaaS`, `PaaS`, `SaaS`) and **deploymen t model** (`P ublic`, `Private`, `Hybrid`, `Community`), compare infrastructure costs across five hosting options using the **ABES Cloud Rate Card**, and simulate **24-hour elastic scaling** with a realistic 1-hour scale-up delay.

### Key Features Implemented  
- **Main Dashboard (`/`)** — Live MongoDB scenario count, recent saved scenarios, service -m odel overview, and quick navigation.
- **Workload Input Form (`/workload`)** — Complete validation (client + server),  two illustrative 24-hour templates (*College ERP*, *Food Delivery*), fully editable 24-value custom traffic curve, live preview chart.  
- **Deterministic Recommendation Engine (`/recommendations`)** — Rule-based recommendations with full audit tra il of triggered rules and alternatives considered.
- **Five-Option Monthly Cost Calculator (`/cost-analysis`)** — Compares **On-Demand IaaS**, **Reserved IaaS **, **PaaS**, **SaaS**, and **On-Premise** with compute/storage/transfer breakdown, stacked bar chart, VM tier selection matrix, feasibility checks, and cheapest feasible option highlight.
- **Elasticity Simulator (`/elasticity`)** — Models required vs available instance s under 70% target utilisation and 1-hour boot delay, highlights **Target SLA Breach** and **Hard Overload (>100%)** hours, computes over-provisioning waste % and monthly  savings.
- **MongoDB Scenario Persistence (`/scenarios`, `/scenario/[id]`)** — Full CRUD persistence via Mongoose on MongoDB Atlas M0 with unique shareable URLs.
- **Scenario Comparison (`/compare`)** — Side-by-side comparison of any two saved scenarios directly from MongoDB.
- **How We Decide (`/how-we-decide`)** — Educational documentation of every model, rule, rate card price, formula, and worked  example.
- **All Three Bonus Features**:
  - **Bonus A:** 36-month Break-Even Analysis (cumulative cash outflow o f On-Premise vs Cloud). 
  - **Bonus B:** Mixed Cloud Plan optimiser (Reserved base + On-Demand burst). 
  - **Bonus C:** Downloadable PDF Report (`jsPDF` + `jspdf-autotable`).

---
  
## 2. System Parameters 

All fixed hackathon parameters live in **one central file**: [`src/config/cloudConfig.ts`](. /src/config/cloudConfig.ts). Nothing is duplicated in calculation services or UI components.

| Parameter | Value |
|---|---|
| Target Utilisation | `70%` (`0.70`) |
| Minimum Instances | `1` |
| Scale-Up Delay | `1 hour` |
| Billing Period | `30 days` (`720 hours`) |
| Traffic Curve Length | `24 hourly RPS values` |

### ABES Cloud Rate Card

| Option | Specs / Capacity | Rate |
|---|---|---|
| **IaaS VM Small** | 2 vCPU, 4 GB RAM, 100 RPS (70 RPS @ 70%) | `₹4/hour` |
| **IaaS VM Medium** | 4 vCPU, 8 GB RAM, 200 RPS (140 RPS @ 70%) | `₹8/hour` |
| **IaaS VM Large** | 8 vCPU, 16 GB RAM, 400 RPS (280 RPS @ 70%) | `₹16/hour` |
| **Reserved IaaS** | Same capacity as selected VM, billed 720 hrs | `40% discount (× 0.60)` |
| **PaaS** | 150 RPS/instance (105 RPS @ 70%), scales by 1 | `₹6/hour/instance` |
| **SaaS** | Unlimited request capacity | `₹150/user/month` |
| **On-Premise** | 400 RPS/server (280 RPS @ 70%), 36-mo amortisation | `₹2,40,000` CapEx + `₹3,000/mo` upkeep |
| **Storage** | Shared across all 5 options | `₹2/GB-month` |
| **Data Transfer Out** | Shared across all 5 options | `₹5/GB` |

### Key Calculation Formulas
- `Storage Cost = Storage_GB × ₹2`
- `Transfer Cost = Transfer_GB × ₹5`
- `Required Instances(h) = MAX(1, CEIL(RPS(h) / (Capacity × 0.70)))`
- `On-Demand IaaS = Σ(Instances(h) × 30) × VM_Hourly_Rate + Storage + Transfer`
- `Reserved IaaS = Peak_Instances × VM_Hourly_Rate × 720 × 0.60 + Storage + Transfer`
- `PaaS = Σ(Instances(h) × 30) × ₹6 + Storage + Transfer`
- `SaaS = Users × ₹150 + Storage + Transfer`
- `On-Premise = Server_Count × (₹2,40,000 / 36 + ₹3,000) + Storage + Transfer`
- `Over-Provisioning Waste % = ((Fixed_Instance_Hours − Required_Instance_Hours) / Fixed_Instance_Hours) × 100`
- `Dynamic Scaling Savings = (Fixed_Instance_Hours − Dynamic_Instance_Hours) × 30 × Hourly_Rate`

---

## 3. Technical Architecture

![CloudWise System Architecture](./docs/architecture.svg)

```text
User Browser
    │  (HTTPS)
    ▼
Next.js App Router Frontend (Vercel Hobby)
    │
    ▼
Next.js REST Route Handlers (Stateless Node.js Runtime)
    │
    ▼
Business Logic / Calculation Engine (src/services/* + src/config/cloudConfig.ts)
    │
    ▼
Mongoose ODM (Global Connection Reuse, maxPoolSize: 10)
    │
    ▼
MongoDB Atlas M0 Free Tier (scenarios collection)
```

### Technology Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React, jsPDF
- **Backend:** Next.js Route Handlers (Node.js runtime, stateless REST APIs)
- **Database:** MongoDB Atlas M0 + Mongoose ODM (no PostgreSQL, Neon, Supabase, or Prisma)
- **Testing:** Vitest (unit, validator, and API handler contract tests)
- **Hosting:** Vercel (app) + MongoDB Atlas M0 (DB) + GitHub (source control)

### Project Structure
```text
src/
  app/
    page.tsx                 # Dashboard
    workload/page.tsx        # Workload Input Form
    recommendations/page.tsx # Recommendation Results
    cost-analysis/page.tsx   # Cost Calculator + Bonus A/B/C
    elasticity/page.tsx      # Elasticity Simulator
    scenarios/page.tsx       # Saved Scenarios list
    scenario/[id]/page.tsx   # Shareable Scenario detail
    compare/page.tsx         # Side-by-side Scenario comparison
    how-we-decide/page.tsx   # Educational & formula reference
    health/route.ts          # Mandatory GET /health
    api/
      health/route.ts        # Extended DB connectivity check
      estimate/route.ts      # Stateless POST /api/estimate
      scenarios/route.ts     # GET / POST scenarios
      scenarios/[id]/route.ts# GET / DELETE single scenario
      scenarios/compare/route.ts # GET comparison of 2 scenarios
  components/                # Reusable layout, charts, forms, UI views
  config/cloudConfig.ts      # Single source of truth for all hackathon params
  lib/                       # mongodb.ts, rateLimit.ts, pdfExport.ts, utils.ts
  models/Scenario.ts         # Mongoose schema & indexes
  services/                  # Pure calculation engine + scenario DB service
  validators/workloadValidator.ts # Shared client/server validation
  types/index.ts             # Shared TypeScript interfaces
  tests/                     # Vitest automated test suites
```

---

## 4. Proof of Zero Cost

CloudWise runs exclusively on approved free tiers with **no credit card required** and **no paid upgrades**:

| Service | Tier | Free Allowance | Monthly Cost |
|---|---|---|---|
| **GitHub** | Free (Public Repo) | Unlimited public repos & source hosting | **₹0** |
| **Vercel** | Hobby | Serverless functions, HTTPS, global CDN, CI/CD | **₹0** |
| **MongoDB Atlas** | M0 Shared Cluster | 512 MB storage, shared RAM/vCPU, TLS, backups disabled | **₹0** |
| **PDF Generation** | Client-side `jsPDF` | Runs inside user's browser, zero server cost | **₹0** |
| **Total** | — | — | **₹0 / month** |

> Add screenshots of your Vercel Hobby billing page (`$0.00`) and MongoDB Atlas M0 cluster (`FREE`) here before final hackathon submission.

---

## 5. Scaling to 800 Simultaneous Users

Below is an honest engineering assessment of how CloudWise behaves under **800 concurrent users**:

- **Stateless Backend & Serverless Functions:** `POST /api/estimate` stores no session state in memory or on disk. Vercel automatically scales out serverless function instances horizontally to handle concurrent estimation requests independently.
- **MongoDB Connection Pooling (`maxPoolSize: 10`):** Each warm serverless container caches its Mongoose connection in `global.__cloudwiseMongooseCache` (`src/lib/mongodb.ts`) to prevent opening a new TCP/TLS socket per request.
- **Likely First Bottleneck (Honest Limit):** **MongoDB Atlas M0 connection limit (~500 concurrent connections across the shared cluster)** and shared CPU/IOPS. If 800 users simultaneously trigger DB-backed endpoints across 60+ cold Vercel instances (`60 × 10 = 600`), Atlas M0 would hit connection saturation or slow reads *before* pure CPU calculations fail.
- **In-Memory Rate Limiting Limitation:** `src/lib/rateLimit.ts` uses an in-memory `Map`, which protects a single warm container from bursts but is **not shared** across horizontally scaled serverless instances.
- **Recommended Improvements Beyond Free Tier:**
  1. Add **edge caching / CDN headers** for read-heavy routes and shared scenario pages.
  2. Put **MongoDB Atlas Serverless / M10+** or lower `maxPoolSize` to `2–5` per serverless container.
  3. Replace in-memory rate limiting with **Upstash Redis** or **Vercel Firewall/WAF**.
  4. Use **pagination & projection** on `GET /api/scenarios` so large documents (`hourlyData`) are omitted from list views.
  5. Cache identical `POST /api/estimate` payloads with a short TTL using request hashing.

---

## 6. Setup and API

### Local Installation
```bash
git clone <YOUR_GITHUB_REPO_URL>
cd cloudwise
npm install
```

### Environment Variables
Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/cloudwise?retryWrites=true&w=majority
ROLL_NUMBER=<YOUR_ROLL_NUMBER>
GIT_COMMIT_SHA=<OPTIONAL_LOCAL_COMMIT_SHA>
```

> **Note:** On Vercel, `VERCEL_GIT_COMMIT_SHA` is injected automatically and used by `GET /health` when `GIT_COMMIT_SHA` is unset.

### MongoDB Atlas M0 Setup
1. Create a free **M0 Shared Cluster** on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with Read/Write permissions.
3. Under **Network Access**, allow access from `0.0.0.0/0` (required for dynamic Vercel serverless IPs).
4. Copy the Node.js connection string (`mongodb+srv://...`) into `MONGODB_URI`.

### Commands
```bash
npm run dev        # Start local development server on http://localhost:3000
npm test           # Run Vitest unit, validator & API tests
npm run build      # Build production bundle
npm start          # Run production server locally
```

### REST API Reference

| Method | Endpoint | Description | DB Required? |
|---|---|---|---|
| `GET` | `/health` | Returns `{ roll_no, problem: 2, commit }` | No |
| `GET` | `/api/health` | Extended status including MongoDB connectivity | No (reports status) |
| `POST` | `/api/estimate` | Validates workload, returns recommendation, 5 costs, bonus plans & elasticity sim | No |
| `GET` | `/api/scenarios` | Lists saved scenarios sorted newest-first (`?limit=50`) | Yes (503 if unset) |
| `POST` | `/api/scenarios` | Validates, calculates on server, saves to MongoDB Atlas | Yes (503 if unset) |
| `GET` | `/api/scenarios/[id]` | Fetches one scenario (400 malformed ID, 404 missing) | Yes (503 if unset) |
| `DELETE` | `/api/scenarios/[id]` | Deletes one scenario by ObjectId | Yes (503 if unset) |
| `GET` | `/api/scenarios/compare?a=<id1>&b=<id2>` | Compares two saved scenarios side-by-side | Yes (503 if unset) |

#### Example `POST /api/estimate` Body
```json
{
  "applicationName": "College ERP",
  "users": 500,
  "storageGb": 250,
  "transferOutGb": 400,
  "osControlRequired": false,
  "dataOnCampus": true,
  "applicationType": "deploy",
  "sharedConsortium": false,
  "trafficCurve": [10,8,6,5,6,12,25,60,140,260,220,180,110,150,210,190,130,80,55,45,35,25,18,12]
}
```

### Vercel Deployment Checklist
1. Push repository to a **public GitHub repository**.
2. Import the repo into **Vercel (Hobby / Free Tier)**.
3. Add Environment Variables: `MONGODB_URI`, `ROLL_NUMBER`.
4. Deploy and verify:
   - `GET /health` returns valid JSON with your roll number, `problem: 2`, and real commit hash.
   - `GET /api/health` shows `database.connected: true`.
   - Create and open `/scenario/<id>` after a page reload to confirm MongoDB persistence.

---

## 7. Important Links

| Resource | Link |
|---|---|
| Live Application (Vercel) | `<REPLACE_WITH_VERCEL_URL>` |
| Health Endpoint | `<REPLACE_WITH_VERCEL_URL>/health` |
| GitHub Repository | `<REPLACE_WITH_GITHUB_REPO_URL>` |
| Demo Video | `<REPLACE_WITH_DEMO_VIDEO_URL>` |
| Student Name | `<REPLACE_WITH_STUDENT_NAME>` |
| University Roll Number | `<REPLACE_WITH_ROLL_NUMBER>` |

---

## 8. Declaration

I declare that this **CloudWise** project has been developed for **ABES Engineering College — Fundamental Cloud Computing (25VA302), Cloud Hackathon 2026 (Problem Statement 2)**. All infrastructure uses strictly free-tier services, no secrets or credentials are committed to source control, and all assumptions and calculation formulas are transparently documented inside the application and this README.

- **Name:** `<REPLACE_WITH_STUDENT_NAME>`
- **Roll No:** `<REPLACE_WITH_ROLL_NUMBER>`
- **Section / Branch:** `<REPLACE_WITH_SECTION_BRANCH>`
- **Date:** `<REPLACE_WITH_DATE>`
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
.
