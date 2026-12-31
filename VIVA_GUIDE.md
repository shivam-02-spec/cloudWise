# CloudWise — Viva Preparation Guide

Short, clear, B.Tech 2nd-year friendly answers for every concept used in CloudWise.

---
 
### Cloud Computing Fundamentals
1. **What are IaaS, PaaS, and SaaS?**
   - **IaaS** (*Infrastructure as a Service*): Rents virtual machines, storage, and networking (e.g., AWS EC2). You manage OS, patches, runtime, and code. Used in CloudWise when `osControlRequired = true`. 
   - **PaaS** (*Platform as a Service*): Provider manages servers, OS, and scaling; you deploy your code (e.g., Vercel, Heroku). Used when deploying custom apps without OS control.
   - **SaaS** (*Software as a Service*): Ready-to-use software billed per u ser (e.g.,  Gmail, Google Workspace). Used when consuming an existing application.

2. **What are the 4 cloud deployment models?**   
   - **Public Cloud:** Shared provider-owned infrastructure, pay-as-you-go, zero upfront hardware. 
   - **Private Cloud:** Dedicated to one organisation (e.g., on campus) for  strict residency and control.
   - **Hybrid Cloud:** Sensitive data stays on campus (Private) while bursty traffic overflows to Public Cloud.
   - **Community Cloud:** Shared by organisations with common compliance goals (e.g., partner colleges) .

3. **Elasticity vs Scalability?**  
   - **Scalability** is the *capability* to grow capacity to handle more load.
   - **Elasticity** is *automatically* adding AND removing instances as traffic rises and falls (measured in CloudWise across 24 hours).
 
4. **Measured Service & Pay-As-You-Go?**
   - Providers meter exact resource usage — instance-hours, GB-months of storage, GB of outbound transfer — so startups pay only for what they consume rather than buying fixed servers upfront.

--- 

### Cost Calculations & Scaling Algorithms
5. **Why is 70% target utilisation used?**
   - Running servers at 100% leaves zero headroom for sudden spikes or background tasks, hurting latency. Effective capacity per instance = `Capacity × 0.70` (e.g., PaaS `150 × 0.70 = 105 RPS`).

6. **How do you calculate required instances?**
   - `MAX(1, CEIL(RPS / (Capacity × 0.70)))`. Always at least 1 instance so the app stays reachable even at 0 RPS.

7. **How does the 1-hour scale-up delay cause SLA breaches?**
   - Hour 0 starts at steady state (`available[0] = required[0]`). For every hour `h ≥ 1`, `available[h] = required[h - 1]`. When traffic suddenly spikes, the newly launched instances aren't ready until the next hour.
   - **Target SLA Breach:** `demandRps > available × capacity × 0.70` (exceeds target headroom).
   - **Hard Overload:** `demandRps > available × capacity` (exceeds 100% raw capacity).

8. **Why do Small, Medium, and Large IaaS VMs all cost ₹0.04 per raw RPS-hour?**
   - Small (`₹4 / 100`), Medium (`₹8 / 200`), Large (`₹16 / 400`). The winner depends on ceiling-rounding waste across the 24-hour curve! Our `costService.ts` evaluates all three and selects the cheapest feasible tier (ties broken by fewest peak instances).

9. **How is On-Premise compared fairly to Cloud?**
   - One-time hardware CapEx (`₹2,40,000/server`) is straight-line amortised over 36 months (`₹6,666.67/month`) + `₹3,000/month` upkeep + identical storage (`₹2/GB`) and transfer (`₹5/GB`). The **Break-Even chart** plots actual Month-0 cash outflow (`₹2,40,000`) to show the month where cumulative On-Premise spend becomes cheaper than cloud (if ever).

10. **What is the Mixed Cloud Plan (Bonus B)?**
    - It tests every possible count `r` of Reserved instances (`0` to `peak`) for steady base traffic (40% off, 720 hrs) plus On-Demand instances only for peak hours above `r`, returning the mathematically optimal mix.

---

### Full-Stack, API & Database Concepts
11. **What is a REST API & which HTTP methods did you use?**
    - Stateless HTTP endpoints operating on resources: `GET` (read/list/compare), `POST` (compute estimate / create scenario), `DELETE` (remove scenario), returning proper status codes (`200`, `201`, `400`, `404`, `429`, `500`, `503`).

12. **Why Next.js + React + Node.js?**
    - Next.js App Router lets us colocate React UI pages and Node.js backend Route Handlers in one TypeScript codebase, deploy seamlessly on Vercel, and avoid maintaining a separate backend server.

13. **Why MongoDB & Mongoose? What are collections, documents, schemas, and indexes?**
    - MongoDB stores flexible JSON-like **documents** inside **collections** (no rigid SQL joins needed for nested 24-hour curves and analysis snapshots).
    - **Mongoose** adds **schema validation**, TypeScript typing, and **indexes** (`createdAt: -1` for fast recent-scenario sorting and `applicationName` for lookups).

14. **Why do you cache the Mongoose connection in `src/lib/mongodb.ts`?**
    - In serverless environments (Vercel) and dev hot reload, creating a fresh connection on every request would quickly exhaust MongoDB Atlas M0's connection limit. Storing the cached promise on `global` reuses existing sockets safely.

15. **How are secrets protected?**
    - `MONGODB_URI`, `ROLL_NUMBER`, and `GIT_COMMIT_SHA` live only in `.env.local` (git-ignored) and Vercel Environment Variables — never prefixed with `NEXT_PUBLIC_` and never sent to the browser.

16. **How do you test without a live database?**
    - Calculation engine and validators are pure TypeScript functions tested directly with **Vitest**. API contract tests mock `scenarioService` to test `400`/`404`/`200` behaviour without requiring Atlas credentials.
