# CSE 3206 – Software Engineering Sessional (22 Series)
# Lab 6 Project Report & CO4 Reflection Essay

- **University:** Rajshahi University of Engineering & Technology (RUET) — Department of Computer Science & Engineering
- **Course:** CSE 3206 – Software Engineering Sessional (CO4, PO12)
- **Project Name:** **Khamari (খামারি)** — Direct-to-Buyer Agricultural Marketplace, Fair-Price Corridor Engine & Real-Time Deal Room
- **GitHub Repository:** https://github.com/susmoy07/Khamari
- **Live Frontend (Netlify PWA):** https://khamari-agro-terminal.netlify.app
- **Live Backend API (Railway):** https://khamari-server-production.up.railway.app
- **Live Swagger / OpenAPI 3.0 Docs:** https://khamari-server-production.up.railway.app/api/docs
- **Functional Modules Implemented (7 Modules > Minimum 5):**
  1. **JWT Authentication & Role-Based Access Control (RBAC):** Registration, login, and role-scoped authorization (`FARMER`, `BUYER`, `INSTITUTION`, `BAZAAR_COMMITTEE`, `ADMIN`).
  2. **Bazaar Committee Fair-Price Corridor Engine:** Verified regional daily wholesale benchmarks (`min_price`, `modal_price`, `max_price`).
  3. **Harvest Crop Marketplace & Inventory:** Listing creation with image upload, filtering, Strategy fair-price preview, and row-locked stock deduction.
  4. **Real-Time Bilateral Deal Room:** Socket.io + REST negotiation threads, counter-offers, clause chips, and status workflow (`OPEN`, `COUNTERED`, `ACCEPTED`, `REJECTED`).
  5. **Atomic Order Checkout & Digital Receipts:** MySQL `InnoDB` ACID transaction settlement (`SELECT ... FOR UPDATE`) and polymorphic `ReceiptFactory` output.
  6. **User Profile, Avatar Upload & 6-Digit Email OTP Verification:** NID/Trade-License submission, hashed 6-digit OTP expiry validation, password reset, and public trader profile viewer.
  7. **Interactive OpenAPI 3.0 Documentation & Monitoring:** `/api/docs` Swagger UI and `/api/health` MySQL readiness endpoint.

---

## 1. Requirements and Process Model

### 1.1 Functional & Non-Functional Requirements

#### Functional Requirements
- **FR-01 (Identity & RBAC):** Users register and authenticate using JWT tokens across Farmer, Buyer/Institution, and Bazaar Committee roles (`server/src/controllers/authController.js`, `server/src/middleware/authMiddleware.js`).
- **FR-02 (Verified Email & ID Badge):** Authenticated users submit NID/Krishi ID/Trade License details, receive a time-limited 6-digit email OTP, verify ownership, upload avatars, and update bios (`server/src/controllers/userController.js`).
- **FR-03 (Bazaar Corridor Governance):** Authorized `BAZAAR_COMMITTEE` verifiers publish daily regional commodity price corridors enforcing `0 < min_price <= modal_price <= max_price` (`server/src/controllers/bazaarPriceController.js`).
- **FR-04 (Crop Marketplace & Fair-Price Indicator):** Farmers post harvest lots with base prices and bulk discount tiers; every listing is automatically evaluated against regional Bazaar corridors (`BELOW_FLOOR`, `BAZAAR_VERIFIED`, `ABOVE_CEILING`, `UNBENCHMARKED`).
- **FR-05 (Live Deal Room Negotiation):** Buyers and farmers exchange real-time chat messages and counter-offers inside Socket.io rooms (`negotiation:<id>`).
- **FR-06 (ACID Checkout & Digital Receipts):** Accepting an offer or placing a direct order deducts crop inventory atomically inside a MySQL transaction and generates a gate-pass, tax invoice, or Bazaar-certified receipt.

#### Non-Functional Requirements
- **NFR-01 (Concurrency & Data Integrity):** Zero overselling via MySQL `InnoDB` transactional row locking (`SELECT ... FOR UPDATE`) in `OrderRepository` and `CropRepository`.
- **NFR-02 (Real-Time Responsiveness):** Event-driven WebSocket broadcasts via `MarketEventBus` and `SocketBroadcastObserver` for instant ticker and chat updates.
- **NFR-03 (Security):** `bcryptjs` password and OTP hashing, parameterized SQL queries preventing SQL injection, and RBAC route middleware.
- **NFR-04 (Cross-Platform Usability & Reliability):** Mobile-first and desktop-terminal responsive React + Tailwind PWA UI with dark/light themes, automated cloud DB schema bootstrap, and CI verification.

### 1.2 User Stories & Use Case Diagram
1. **US-01:** As a **Bazaar Committee Verifier**, I want to publish daily verified minimum, modal, and maximum prices per crop and region so farmers and wholesale buyers share an objective price anchor.
2. **US-02:** As a **Farmer**, I want to publish harvest stock with bulk discount tiers and see an instant fair-price corridor badge before buyers bid.
3. **US-03:** As a **Wholesale / Institutional Buyer**, I want to launch a bilateral Deal Room negotiation, counter-offer unit price and tonnage, and preview calculated discounts in real time.
4. **US-04:** As a **Trader**, I want to verify my email and ID via a 6-digit OTP and maintain a public profile so counterparties trust my listings and offers.
5. **US-05:** As a **Buyer or Farmer**, I want settled deals to generate a verifiable digital receipt (`WholesaleStandardReceipt`, `InstitutionalTaxReceipt`, or `BazaarCertifiedReceipt`) backed by atomic stock deduction.

```mermaid
flowchart LR
    F(["Farmer"])
    B(["Wholesale / Institutional Buyer"])
    BC(["Bazaar Committee Verifier"])

    UC1(["Register / Login / OTP Verification"])
    UC2(["Publish Daily Regional Price Corridor"])
    UC3(["List & Manage Harvest Lots"])
    UC4(["Browse Listings & Strategy Price Preview"])
    UC5(["Negotiate in Live Socket.io Deal Room"])
    UC6(["Place ACID Order & Generate Receipt"])

    F --> UC1
    F --> UC3
    F --> UC5
    B --> UC1
    B --> UC4
    B --> UC5
    B --> UC6
    BC --> UC1
    BC --> UC2
```

### 1.3 UI Mock-up / Prototype
Khamari evolved from Stitch high-fidelity UI mock-ups (attached in project artifacts for the Institutional Login/Registration popup modal, Landing Page floating pill navbar & bento overview, and the Interactive Khamari Deal Room) into the live React + Tailwind CSS implementation deployed at https://khamari-agro-terminal.netlify.app (`client/src/pages/LandingPage.tsx`, `client/src/pages/Login.tsx`, `client/src/pages/desktop/Views.tsx`, `client/src/components/NegotiationThread.tsx`, `client/src/components/ProfileView.tsx`).

### 1.4 Chosen Process Model & Justification
**Chosen Model:** **Agile — Iterative and Incremental SDLC Model** (documented in [SDLC_PLAN.md](./SDLC_PLAN.md)).

- **Justification:** Khamari coordinates four distinct personas with evolving pricing corridors, bulk negotiation states, and responsive UI workflows spanning rural mobile browsers and desktop terminals. Delivering working vertical slices across four increments (Auth/DB -> Bazaar Engine & Crops -> Live Socket.io Deal Room -> Profile/OTP, Testing & Cloud Deployment) allowed continuous UI refinement and early integration testing, whereas **Waterfall** freezes requirements too early and **Spiral** introduces disproportionate formal risk-actuarial ceremony for a standard React/Node/MySQL stack.

---

## 2. Design Patterns

Khamari implements **4 Design Patterns across Creational, Behavioral, and Architectural categories** ([DESIGN_PATTERNS.md](./DESIGN_PATTERNS.md)):

### 2.1 Unified UML Class Diagram

```mermaid
classDiagram
    class BaseRepository {
        #pool: MySQLPool
        #tableName: string
        +findById(id, conn)
        +deleteById(id, conn)
        +withTransaction(workFn)
    }
    class OrderRepository {
        -cropRepo: CropRepository
        +createOrderAtomic(payload)
    }
    class PricingStrategyContext {
        +resolveStrategy(role, crop, qty)$
        +evaluateTrade(params)$
    }
    class BasePricingStrategy {
        +validatePriceCorridor(price, benchmark)
    }
    class StandardWholesaleStrategy {
        +calculateOrderTotals(crop, qty, price)
    }
    class BulkTierDiscountStrategy {
        +calculateOrderTotals(crop, qty, price)
    }
    class InstitutionalContractStrategy {
        +calculateOrderTotals(crop, qty, price)
    }
    class MarketEventBus {
        +subscribe(event, fn)
        +publish(event, payload)
    }
    class SocketBroadcastObserver {
        -io: SocketIOServer
        +registerSubscriptions()
    }
    class CropBenchmarkObserver {
        -cropRepo: CropRepository
        +registerSubscriptions()
    }
    class ReceiptFactory {
        +resolveReceiptType(role, hasBenchmark)$
        +createReceipt(context)$
    }

    BaseRepository <|-- OrderRepository
    BasePricingStrategy <|-- StandardWholesaleStrategy
    BasePricingStrategy <|-- BulkTierDiscountStrategy
    BasePricingStrategy <|-- InstitutionalContractStrategy
    PricingStrategyContext ..> BasePricingStrategy : creates/uses
    SocketBroadcastObserver --> MarketEventBus : observes
    CropBenchmarkObserver --> MarketEventBus : observes
    ReceiptFactory ..> WholesaleStandardReceipt : creates
    ReceiptFactory ..> InstitutionalTaxReceipt : creates
    ReceiptFactory ..> BazaarCertifiedReceipt : creates
```

### 2.2 Pattern Catalog, Problem Solved & Rejected Alternatives

| Pattern | Category | Source Files | Problem Solved | Alternative Rejected |
| :--- | :--- | :--- | :--- | :--- |
| **1. Factory (`ReceiptFactory` & Role Workspace View Dispatch)** | Creational | `server/src/factories/receiptFactory.js`, `client/src/pages/workspace/WorkspaceApp.tsx` | Instantiates role-appropriate commercial/tax receipts (`WHOLESALE_STANDARD`, `INSTITUTIONAL_TAX`, `BAZAAR_CERTIFIED`) and role dashboards without scattering conditional object construction across callers. | **Inline client formatting / duplicated receipt templates in React**, rejected because legal invoice metadata (`gatePassCode`, `vatRatePct`, `bazaarCorridorSnapshot`) must stay authoritative on the server and decoupled from JSX markup. |
| **2. Strategy (`PricingStrategyContext`)** | Behavioral | `server/src/strategies/pricingStrategy.js` | Encapsulates interchangeable pricing and discount rules (`StandardWholesaleStrategy`, `BulkTierDiscountStrategy`, `InstitutionalContractStrategy`) plus Bazaar corridor validation so new tiers can be added cleanly. | **Monolithic `if / else if` pricing function inside `orderController.js`**, rejected because every new discount rule would violate the Open/Closed Principle and mix corridor compliance with billing math. |
| **3. Observer / Pub-Sub (`MarketEventBus`)** | Behavioral | `server/src/events/MarketEventBus.js`, `SocketBroadcastObserver.js`, `CropBenchmarkObserver.js` | Decouples state-mutating HTTP controllers from real-time Socket.io room broadcasts and automatic regional benchmark re-linking when a price is published or order confirmed. | **Direct `io.emit()` inside controllers paired with client HTTP polling**, rejected because it tightly couples Express controllers to WebSocket state, complicates mocking in unit tests, and blocks multi-listener fan-out. |
| **4. Repository (`BaseRepository`)** | Architectural / Data-Access | `server/src/repositories/*.js` | Abstracts parameterized `mysql2/promise` SQL queries, joins, and `InnoDB` ACID transaction management (`withTransaction`, `SELECT ... FOR UPDATE`) behind clean domain repositories. | **Direct inline SQL inside Express controllers**, rejected because it duplicates SQL connection management, spreads locking logic across handlers, and prevents fast mock-isolated unit tests. |

---

## 3. Software Testing

### 3.1 Test-Driven Development (TDD) & Mocking Strategy
Following the **Red → Green → Refactor** loop with Node.js's built-in test runner (`node:test`) and `node:assert/strict`, unit test suites were written in `server/src/tests/unit/` on feature branch `feat/tdd-unit-tests-mocks`.

All external dependencies are strictly isolated using mocks (`node:test`'s `mock.fn()` and `mock.method()`):
- **Database Isolation:** `repositories.mock.test.js` injects a mocked `mysql2/promise` connection pool (`getConnection`, `beginTransaction`, `commit`, `rollback`, `release`, `execute`) to verify commit and rollback paths in `BaseRepository.withTransaction` and `OrderRepository.createOrderAtomic` with zero live DB required.
- **Network / WebSocket Isolation:** `observers.test.js` passes mocked `io.to()` / `io.emit()` functions and a mocked `CropRepository.linkCropsToBazaarBenchmark` into `SocketBroadcastObserver` and `CropBenchmarkObserver`.
- **Controller & OTP Isolation:** `controllers.mock.test.js` stubs repository methods and `marketEventBus.publish` to verify HTTP status codes (`200`, `201`, `400`, `403`, `404`), `ReceiptFactory` integration, and 6-digit OTP hash verification in `userController.js` without SMTP/Resend network calls.

### 3.2 Unit Test & Coverage Summary (`npm --prefix server run test:coverage`)
Running `node --test --experimental-test-coverage src/tests/unit/*.test.js` produced **25/25 passing tests across 6 suites (0 failures)**:

| Module | Line % | Branch % | Funcs % | Pattern / Role Tested |
| :--- | :---: | :---: | :---: | :--- |
| `src/strategies/pricingStrategy.js` | **100.00%** | 86.67% | **100.00%** | Strategy Pattern (`Standard`, `BulkTier`, `Institutional`, Corridor) |
| `src/factories/receiptFactory.js` | **100.00%** | 78.95% | **100.00%** | Factory Pattern (`WholesaleStandard`, `InstitutionalTax`, `BazaarCertified`) |
| `src/events/MarketEventBus.js` | **100.00%** | 100.00% | **100.00%** | Observer Event Bus (`subscribe`, `publish`, unsubscribe) |
| `src/events/CropBenchmarkObserver.js` | **91.67%** | 80.00% | **100.00%** | Observer reacting to `BAZAAR_PRICE_VERIFIED` |
| `src/events/SocketBroadcastObserver.js` | 68.00% | 100.00% | 50.00% | Socket.io room broadcaster with mocked `io` |
| `src/repositories/BaseRepository.js` | **100.00%** | 80.00% | **100.00%** | Repository transaction commit/rollback & CRUD |
| `src/repositories/OrderRepository.js` | **72.51%** | 80.00% | 71.43% | Atomic `createOrderAtomic` stock lock & rollback |
| `src/docs/openapi.js` | **100.00%** | 100.00% | **100.00%** | OpenAPI 3.0.3 spec completeness check |
| `src/controllers/bazaarPriceController.js` | **76.09%** | 90.91% | 33.33% | Price corridor validation + Pub-Sub publish |
| **Overall Audited Coverage** | **49.86%** | **71.17%** | **47.22%** | **25 / 25 Unit Tests Passed (6 Suites)** |

*(Note: Uncovered lines in repository/controller files correspond to SQL query strings and Express route handlers validated separately by `npm run test:verify` and Selenium E2E.)*

### 3.3 Automated Browser E2E Tests (`selenium-webdriver`)
Headless Chrome E2E tests in `server/src/tests/e2e/selenium.test.mjs` (`npm --prefix server run test:selenium`) ran directly against the live production site `https://khamari-agro-terminal.netlify.app` backed by `https://khamari-server-production.up.railway.app`:

```text
[Selenium E2E] Launching headless Chrome against https://khamari-agro-terminal.netlify.app ...
  [PASS] 1. Landing page loaded (title: "Khamari - Farm to Wholesale Marketplace")
  [PASS] 2. Landing page Bazaar features & live orderbook sections rendered
  [PASS] 3. Authenticated via Login modal as rahim@khamari.local into Farmer Workspace
  [PASS] 4. Navigated Deal Room and My Profile & ID Verification views cleanly
[Selenium E2E] All 4 end-to-end browser tests PASSED.
```

---

## 4. Configuration Management (Git/GitHub) & CI/CD

### 4.1 Branching Convention & Git History
Khamari enforces semantic prefixes (`docs/`, `feat/`, `fix/`, `ci/`, `chore/`) and non-fast-forward merges (`--no-ff`) so feature work remains traceable:
- `feat/tdd-unit-tests-mocks` — Added 5 TDD unit/mock test suites, coverage npm scripts, and QA section in `README.md`.
- `feat/swagger-openapi-docs` — Self-directed OpenAPI 3.0.3 specification, `swagger-ui-express` mount at `/api/docs`, and Swagger docs section in `README.md`.
- `ci/github-actions-selenium` — Added `selenium-webdriver` E2E suite and `.github/workflows/ci.yml` (Node unit tests + Vite production build + headless Chrome E2E).
- `docs/ci-status-badge` — Pull Request branch prepared for **Accepted & Merged PR** review.
- `feat/flat-pricing-bypass` — Pull Request branch intentionally bypassing Strategy Bazaar corridor compliance for **Reviewed & Rejected/Closed PR** evidence.

### 4.2 Recorded Merge Conflict & Resolution Note
When merging `feat/swagger-openapi-docs` (branched from `75f7dde`) into `main` (which already merged `feat/tdd-unit-tests-mocks`), Git detected a content conflict in `README.md`:

```diff
<<<<<<< HEAD
## Testing & Quality Assurance

Khamari follows a **Test-Driven Development (TDD)** unit testing suite with isolated repository/socket mocks, API integration verification, and headless Selenium E2E checks:

- **Run unit tests with mocks**: `npm --prefix server test`
- **Run unit tests + code coverage report**: `npm --prefix server run test:coverage`
- **Run live API integration check**: `npm --prefix server run test:verify`
- **Run Selenium browser E2E suite**: `npm --prefix server run test:selenium`
=======
## API Documentation (Swagger / OpenAPI 3.0)

Interactive REST API documentation is built using **Swagger UI (`swagger-ui-express`)** and OpenAPI 3.0.3 (`server/src/docs/openapi.js`):

- **Interactive Swagger UI**: `/api/docs` (Live: `https://khamari-server-production.up.railway.app/api/docs`)
- **Raw OpenAPI 3.0.3 JSON Spec**: `/api/docs.json`
>>>>>>> feat/swagger-openapi-docs
```

**Resolution:** Both sections represent complementary engineering documentation, so conflict markers were removed, both `## Testing & Quality Assurance` and `## API Documentation (Swagger / OpenAPI 3.0)` were retained sequentially separated by `---`, `npm --prefix server run test:coverage` was re-run (25/25 passing), and the merge was finalized in commit `daff6b9`.

### 4.3 Continuous Integration (GitHub Actions)
[`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs automatically on every `push` and `pull_request` to `main` with three gated jobs:
1. `server-unit-tests`: Executes `npm run test:coverage` on Node 22.
2. `client-build`: Runs `tsc --noEmit && vite build` with production `VITE_API_URL`.
3. `selenium-e2e`: Installs Chrome via `browser-actions/setup-chrome@v1` and runs `npm run test:selenium` after unit tests and build succeed.

---

## 5. New Tool / Technique Beyond the Syllabus: Swagger / OpenAPI 3.0

- **Selected Tool:** **Swagger UI (`swagger-ui-express`) + OpenAPI 3.0.3 Specification** (`server/src/docs/openapi.js`, mounted at `/api/docs` and `/api/docs.json` in `server/src/app.js`).
- **Why Chosen & Real Use in Khamari:** Khamari exposes 23 REST endpoints spanning JWT auth, Bazaar verification, crop pricing preview, live negotiations, ACID escrow orders, and OTP verification. Encoding the machine-readable schema once lets frontend developers, evaluators, and viva examiners inspect request payloads, roles, and Bearer auth flows live at `/api/docs` without reading controller files.
- **Comparison with Rejected Alternative:**

| Dimension | **Swagger / OpenAPI 3.0 (Selected)** | **Manual Postman Collection / Markdown Tables (Rejected)** |
| :--- | :--- | :--- |
| **Server Integration** | Served directly from Express (`/api/docs`) and validated in unit tests (`openapi.test.js`). | Stored externally; drifts quickly whenever routes or DTO fields change. |
| **Interactive Testing** | Built-in **Try it out** browser console with JWT `bearerAuth` header support. | Requires importing external JSON collections into a desktop client. |
| **Standardization** | Industry-standard OpenAPI 3.0.3 JSON (`/api/docs.json`) reusable for client SDK generation. | Tool-specific proprietary format or non-executable prose. |

---

## 6. Self-Directed Learning Log

| Date | Activity & Learning Topic | Resource Consulted | Concrete Project Outcome |
| :--- | :--- | :--- | :--- |
| Nov 16, 2026 | Designed multi-role RBAC + cloud MySQL bootstrap (`MYSQL*` vs `DB_*`) | Railway Docs & Express ESM Guides | Built zero-config cloud schema & demo seeding in `server/src/db/bootstrap.js`. |
| Nov 19, 2026 | Diagnosed Linux vs. Windows ESM path case-sensitivity on Railway | Node.js ESM Resolution Docs | Fixed `UserRepository.js` import in `authController.js` and deployed backend to Railway. |
| Nov 20, 2026 | Debugged Netlify build failure (exit code 2) in monorepo subdirectory | `@netlify/mcp` source & Netlify TOML Docs | Configured `client/netlify.toml` + SPA `_redirects` and published frontend PWA. |
| Dec 07, 2026 | Learned Node.js `node:test` mocking & `--experimental-test-coverage` | Node.js v24 Test Runner Docs | Built 25 TDD unit/mock tests across Strategy, Factory, Observer, Repository, Controllers. |
| Dec 07, 2026 | Learned OpenAPI 3.0.3 specification & `swagger-ui-express` | Swagger/OpenAPI 3.0 Specification | Authored `server/src/docs/openapi.js`, mounted `/api/docs`, and added `openapi.test.js`. |
| Dec 07, 2026 | Learned headless Chrome automation with `selenium-webdriver` & GitHub Actions | Selenium WebDriver JS & GitHub Actions Docs | Created `selenium.test.mjs` (4/4 passing) and `.github/workflows/ci.yml`. |

---

## 7. CO4 Reflection Essay

Designing and verifying **Khamari** as a full-stack agricultural marketplace changed how I think about software engineering: moving from writing code that merely works on a local laptop to engineering a maintainable, testable, and continuously verifiable system. Early in development, my primary architectural decision was structuring the backend around clean separations of concern—specifically combining the **Repository Pattern** for transactional MySQL persistence, the **Strategy Pattern** for regional Bazaar price corridors and bulk discounts, the **Factory Pattern** for polymorphic digital receipts, and an **Observer Event Bus** bridging REST controllers to Socket.io rooms. Choosing Node's built-in `node:test` runner with `--experimental-test-coverage` alongside **Swagger/OpenAPI 3.0** as my self-directed tool extended those patterns from theory into daily engineering workflow.

The hardest challenges came from gaps between local assumptions and real production or isolated test environments. First, deploying our ES-module backend from Windows to a Linux container on Railway initially crashed during healthcheck with `ERR_MODULE_NOT_FOUND` because `authController.js` imported `../repositories/userRepository.js` in lowercase while Git tracked `UserRepository.js`. Auditing import casing across the repository taught me why Linux CI pipelines catch platform assumptions early. Second, configuring Netlify deployment from the monorepo root initially failed with build exit code 2 because Windows `node_modules` binaries were bundled into the build archive until I isolated deployment configuration inside `client/netlify.toml`. Third, writing true TDD unit tests for `OrderRepository.createOrderAtomic` required carefully mocking `mysql2/promise` connection lifecycles (`getConnection`, `beginTransaction`, `SELECT ... FOR UPDATE`, `commit`, `rollback`, and `release`) so transaction rollback invariants could be proven without a database server. Finally, keeping the OpenAPI 3.0.3 specification synchronized across 23 routes—and resolving an intentional content merge conflict in `README.md` between the TDD and Swagger feature branches—showed me in practice why Git workflows and automated checks exist.

Evaluating my learning resources honestly, official platform and runtime documentation proved far stronger than short blog tutorials. The Node.js official `node:test` documentation provided exact mock signatures (`mock.fn` and `mock.method`) without third-party framework bloat, and the official OpenAPI 3.0.3 specification clarified reusable component schemas and Bearer JWT security schemes cleanly. By contrast, generic deployment blog posts often glossed over monorepo root-directory behavior and headless Chrome arguments (`--headless=new`, `--no-sandbox`), which required reading tool documentation directly and iterating against real error logs. Similarly, automating end-to-end flows with `selenium-webdriver` forced me to write deterministic element waits across React modal transitions, verify authenticated routing across the Farmer workspace, Deal Room, and Profile verification views, and understand why testing against the real deployed frontend reveals integration issues that mocked backend tests alone cannot detect.

Looking ahead, the next skill I plan to learn is **containerized integration testing using Docker and Testcontainers** paired with **Playwright contract testing**. While our unit mocks prove transaction logic quickly and Selenium verifies our live Netlify and Railway deployments end-to-end, spinning up an ephemeral MySQL 8.0 container inside GitHub Actions will let us run full SQL transaction deadlock, concurrent stock deduction, and constraint violation tests automatically on every Pull Request before code ever reaches production. Alongside container testing, learning structured API schema diffing in CI will ensure OpenAPI specifications never drift from route controllers as Khamari expands to new agricultural regions.

---

## 8. AI Tool Usage Disclosure (Per Lab 6 Policy)

In accordance with CSE 3206 course rules, **AI coding assistance** (Google Antigravity / Gemini) was used during development as a productivity pair-programmer for scaffolding UI components, drafting initial boilerplate for test cases, configuring cloud deployment manifests (`netlify.toml`, GitHub Actions YAML), and checking OpenAPI schema completeness. Every architectural decision, database schema constraint, design pattern implementation, merge conflict resolution, live Railway/Netlify deployment verification, and Selenium E2E test run was reviewed, executed, and validated directly, and the author can explain every module, SQL lock, test mock, and Git commit in the live viva.

---

## 9. Live Demo & 5-Minute Viva Checklist

1. **Architecture & Process Model (1 min):** Walk through `docs/SDLC_PLAN.md` and `docs/DESIGN_PATTERNS.md` explaining the 4 patterns and why alternatives were rejected.
2. **TDD, Mocks & Coverage (1 min):** Run `npm --prefix server run test:coverage` live in terminal showing 25/25 unit tests passing with mocked MySQL & Socket.io.
3. **Self-Directed Tool — Swagger UI (1 min):** Open `https://khamari-server-production.up.railway.app/api/docs`, authorize with JWT from `/api/auth/login`, and execute `/api/crops` live.
4. **Live App & Selenium E2E (1 min):** Open `https://khamari-agro-terminal.netlify.app`, log in as `rahim@khamari.local` (`Khamari@123`), inspect Deal Room + Profile OTP, or run `npm --prefix server run test:selenium`.
5. **GitHub Evidence (1 min):** Show feature branches, resolved merge commit `daff6b9`, Accepted PR, Rejected PR review feedback, and `.github/workflows/ci.yml` status.
