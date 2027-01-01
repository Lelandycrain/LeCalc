# LeCalc · The all-in-one math workbench

**Languages / 语言：** [简体中文](README.md) | English

Use online (GitHub Pages): <https://lelandycrain.github.io/LeCalc/>. Source: <https://github.com/Lelandycrain/LeCalc> (public). Model weights are included in the repository, so no download script is needed after cloning.

LeCalc is a local-first math workbench: one React/TypeScript frontend runs both as an installable Web PWA and, through Capacitor, as an Android app. It combines natural-notation calculation, programmer bases and bit operations, symbolic solving, 2D graphing, statistics and regression, matrices and vectors, data tables, conversions and science tools, math notes, local scan/handwriting input, optional cloud AI, and Markdown/LaTeX export and sharing. The workspaces follow the same order throughout the UI. This README is available in Simplified Chinese and English (`README.md` / `README.en.md`), switchable at the top or bottom of either file.

> **v1.14 rename note**: the project, app name, repository, and artifacts are now **LeCalc**; the Android package is `app.lecalc.calculator`, APKs are named `LeCalc-<version>.apk`, and the site moved to `/LeCalc/`. Because the package ID changed, v1.14 is a new app identity on Android: it does not install over v1.13 or earlier, and the old app and its data remain but are not migrated automatically. On the Web, the first v1.14 launch moves notes, history, and settings from the old storage key and rebrands old records. Releases continue to use the original upload key; only the certificate display name is unchanged.

The visual direction is a paper-like math studio: warm paper light / ink-blue dark themes, persimmon-orange accents, Noto Sans SC for the UI, LXGW WenKai for note titles, and STIX for math. Everything is self-hosted with the app.

## Workspaces and navigation

The desktop sidebar and mobile menu use this fixed order: **Calculate → Programmer → Solve → Graph → Statistics → Matrix & Vector → Data table → Tools → Notes → Cloud AI**. The desktop workspace list scrolls independently, while Download Android / History / Settings / version stay pinned at the bottom. On phones, Calculate and Programmer remain the two primary tabs and the other workspaces live in the menu.

- **Tools**: the former Conversion and Science tools workspaces are merged into one Tools workspace with two tabs, **Conversions** (18 tools) and **Science & math** (7 tools). The old `/convert` URL redirects to `/tools`; the selected tab and each tab's input are kept on this device. RndFix, random integers, multi-statement / A–F registers, relation verification, and the duplicate base converter were removed; the Programmer workspace is the single place for base conversion.
- **History**: only workspaces with an explicit submit action that produces a result write entries: Calculate, Programmer, Solve, and Cloud AI. The filter order follows the sidebar (All, Calculate, Programmer, Solve, Cloud AI). Graph, Statistics, Matrix & Vector, Data table, Tools, and Notes evaluate live inside their own workspaces and keep their inputs/results there, so they do not fill the global history with every keystroke or temporary comparison; the Conversions tab says this too.

## Screenshots

The screenshots follow the sidebar workspace order (Calculate → Programmer → Solve → Graph → Statistics → Matrix & Vector → Data table → Tools → Notes → Cloud AI). All use the light theme; the final phone screenshot is light as well.

| Calculate | Programmer |
| --- | --- |
| ![Light desktop calculator](docs/screenshots/calc-light.png) | ![Programmer calculator](docs/screenshots/programmer.png) |
| Solve (with expandable local solution guide) | Graph |
| ![Solve page](docs/screenshots/solver.png) | ![Graph page](docs/screenshots/graph.png) |
| Statistics · Data & regression | Statistics · Probability distributions |
| ![Statistics data and regression](docs/screenshots/stats.png) | ![Statistics probability distributions](docs/screenshots/stats-distribution.png) |
| Matrix & Vector · Matrix | Matrix & Vector · Vector |
| ![Matrix operations](docs/screenshots/matrix.png) | ![Vector operations](docs/screenshots/matrix-vector.png) |
| Data table · Edit | Data table · Selected formula |
| ![Editing a formula in the data table](docs/screenshots/table.png) | ![Selected formula cell in the data table](docs/screenshots/table-selected.png) |
| Tools · Conversions | Tools · Science & math (DMS) |
| ![Tools conversions](docs/screenshots/convert.png) | ![Tools Science & math page](docs/screenshots/tools.png) |
| Tools · Polar coordinates | Tools · Complex numbers |
| ![Polar coordinates tool](docs/screenshots/tools-polar.png) | ![Complex numbers tool](docs/screenshots/tools-complex.png) |
| Notes | Cloud AI |
| ![Notes page](docs/screenshots/notes.png) | ![Cloud AI page](docs/screenshots/cloud-ai.png) |
| Phone (390×844, light) | |
| ![Mobile calculator](docs/screenshots/calc-mobile.png) | |

Share-card example: [share-sheet.png](docs/screenshots/share-sheet.png).

## Features

| Module | Implemented |
| --- | --- |
| Calculate | MathLive natural input. The math keyboard is always visible (there is no Basic/Scientific switch): scientific keys are grouped into trigonometry, logarithms, powers/roots, calculus, functions, variables, and symbols. π and e are on the six-column operation row; i, ∞, and ° are under Symbols; 2nd toggles inverse trig on the trigonometry page and Greek variables on the variables page, with no duplicate keys across groups, tool rows, or 2nd layers. Trig/hyperbolic functions, log/ln and arbitrary-base `log_b`, exponentials, powers and roots, factorial, π/e/i, EE, Rand, memory, angle mode, parentheses, and percent; user-defined functions `f(x)=…` (one or more parameters, functions may call each other, shared across Calculate/Solve/Graph/Notes, arity and cycle errors; several functions can be saved and composed as `f(x^2)`, `[f(x)]^2`, `g(f(x))`; the function panel has the math keyboard, touch input and saving, and returns focus to the page input); numeric/complex/free-variable evaluation (e is always Euler's e; the variables page excludes e/i, and function names/parameters do too); live results, exact/approximate switch, history and recall; the numeric display notation can be auto, scientific, or engineering (screen only; copy and history keep the original text); memory registers MS / M+ / M− / MR / MC (clickable popover, empty memory minus gives a negative, scientific notation); the decimal point key follows 0; the copy-format menu opens above the result panel; LaTeX function subscripts/superscripts such as `\log_8(8)` and `\sin^2(x)` parse correctly; multiple and iterated integrals (including an early differential after the integral sign) are supported. |
| Programmer | HEX / DEC / OCT / BIN shown together with input switching; QWORD / DWORD / WORD / BYTE (64 / 32 / 16 / 8 bits); two's-complement negative display; AND / OR / XOR / NOT / NAND / NOR; four shift modes (arithmetic, logical, rotate, rotate through carry, with a visible, manually toggleable carry); `<<` / `>>` plus instant single-step left/right shift buttons; + − × ÷ MOD with parentheses and precedence; signed division/remainder truncated toward zero; clickable bit view; copy in all four bases; multi-slot memory (MS, M+, M−, MR, MC; recall/delete individual slots) and calculation history; base, word size, shift mode, carry, memory, and history persist after reload; Ctrl+M/P/Q/R/L shortcuts and N/O for NAND/NOR; 64-bit integers use exact BigInt arithmetic. |
| Solve | Equations, inequalities, inequality systems, equation systems, derivatives, indefinite/definite integrals, limits, sums/products, and parametric expressions; exact forms plus an optional complex-solutions mode (on by default); real roots are simplified, deduplicated, and sorted; examples and variable selection; saved user functions are substituted automatically; scan (printed formula) input, with multi-line OCR equations filtered for headings/noise and normalized to `cases`; a three-equation system example; a one-click `cases` template in the input (two rows by default; add rows with “Add equation row” or Ctrl/⌘+Enter, empty placeholder rows are ignored, Tab moves between placeholders); multiple integrals are evaluated as nested integrals (early-differential notation is accepted too); a proportion tool in the sidebar (A:B = X:D or A:B = C:X, solve for X from three known terms); send a result to Graph; an expandable “solution guide” below the result (method, numbered steps, and cautions). **This guide is a local rule-based outline, not a cloud model.** The former standalone solution-guide page is now part of Solve. |
| Graph | Explicit y=f(x) and implicit F(x,y)=0; Canvas rendering; drag to pan, wheel/pinch to zoom, trace, reset, PNG export; user functions work; embedded note graphs share the sampling engine; an on-screen math keyboard (scientific functions, relations, and 2nd) lets you type into the active expression after clicking it, and the Keyboard tool button returns focus to that expression; the keyboard is in its own `.graph-keypad` block (it does not move with the curve list), and the expression list scrolls internally; tracing marks all visible curves at the current x and reports each value (interpolation for explicit functions, all intersections for implicit relations), updating as the pointer moves; a Graph / Function table toggle generates a numeric table from start x, end x, and step for up to two saved one-parameter functions (up to 45 rows for one function and 30 for two), and the function panel can be opened from the table view. |
| Statistics | A dedicated `/stats` workspace (in the mobile menu). “Data & regression” supports single- and two-variable data with optional frequencies (up to 160 x values, 80 frequency rows; 80 two-variable rows, 53 with frequencies) and reports count, sum, sum of squares, mean, population/sample variance and standard deviation, minimum, quartiles, median, and maximum; two-variable data also gets sample covariance and correlation. Regression covers seven models: linear, quadratic, logarithmic, exponential `a·e^(bx)`, exponential `a·b^x`, power, and inverse, with weighted fitting, equation, coefficients, and R². “Probability distributions” supports binomial (PMF/CDF), normal (density/interval probability/quantile), and Poisson (PMF/CDF), with up to 45 discrete x values. Data, regression type, distribution type, and parameters persist on this device. |
| Matrix & Vector | A dedicated `/matrix` workspace (in the mobile menu). “Matrix” supports A±B, A×B, kA, Aᵀ, det(A), A⁻¹, and the n×n identity matrix (orders 1–4; matrices up to 4×4; one matrix row per line, spaces or commas separate columns, newlines or semicolons separate rows; errors report the line). “Vector” supports A±B, kA, dot product, cross product (3D only), magnitude, unit vector, and angle (displayed in RAD/DEG according to the angle setting) in 2D/3D. Results are typeset as KaTeX matrices; inputs, tab, and operation persist on this device. |
| Data table | A dedicated `/table` workspace (in the mobile menu): starts at 45 rows × 5 columns (A–E) and Add 10 rows / Add 1 column expands it up to 200 rows × 26 columns (A–Z); Clear/sample still reset to 45×5; the grid shows computed results and the edit bar above it edits raw numbers or formulas. Supports `+ − * / ^`, parentheses, relative/absolute references (`$` locks a row or column), and `SUM`/`AVERAGE`/`MIN`/`MAX`/`COUNT`/`PRODUCT`/`MEDIAN`/`ABS`/`SQRT`/`ROUND`/`MOD`/`POWER`/`SIGN`/`FLOOR`/`CEIL`/`LN`/`LOG`/`EXP` (LOG is base 10); dependency evaluation, circular-reference detection, and error messages; pasting a copied formula into another cell adjusts relative references (out of range becomes `#REF!`). Bulk paste recognizes TSV/CSV, handles quoted fields and formulas, shifts relative formula references by the paste start, previews overwrite and truncation counts, and ignores data beyond the table bounds; Copy used range outputs TSV, and Export CSV downloads the used range with a UTF-8 BOM; range selection with copy/clear selection, 50-step session-only undo/redo, and CSV/TSV file import (up to 1 MB) are also supported. The selected cell, data, and internal clipboard persist on this device. |
| Tools | A dedicated `/tools` workspace (in the mobile menu) with two tabs. **Conversions** (18): currency (CNY→CNY by default), length, mass, area, volume, time, speed, temperature, angle, data size, pressure, energy, and power conversion; income tax (monthly estimate from annual comprehensive income, with social insurance/housing fund and special additional deductions); mortgage (equal installment/equal principal; monthly payment, total interest, and total repayment); kinship terms; uppercase Chinese numerals; and BMI. Base conversion is not here—the Programmer workspace provides it. **Science & math** (7): DMS ↔ decimal degrees; polar ↔ rectangular coordinates (DEG/RAD); recurring decimal ↔ fraction; prime factorization (1–1,000,000,000,000); engineering notation; integer quotient and remainder; and complex numbers (rectangular/polar forms, arithmetic, integer powers, conjugates, reciprocals, and unified polar-form output). Tool selection, inputs, and the active tab persist on this device; conversions can be copied and shared. |
| Notes | Text, math, graph, and ink blocks; variable assignments within a page are substituted in order into later formulas and graphs; user functions work; automatic recalculation; page management; undo/redo; Markdown/LaTeX export as a ZIP with image assets; ink can be recognized as a new math block while keeping the original strokes; the toolbar Keyboard button opens the in-app math keyboard directly below the active math block or graph expression, and it follows when another block is selected. |
| Cloud AI (optional · separate workspace) | Its own `/cloud-ai` entry (in the mobile menu). Bring your own API key; built-in presets for DeepSeek, OpenAI, Qwen, Kimi, Zhipu, Gemini, Anthropic, and any custom OpenAI-compatible service, with common-model suggestions that remain freely editable. The DeepSeek preset fills `https://api.deepseek.com` and `deepseek-flash`, so only an API key is needed (untouched legacy empty-model `/v1` presets migrate automatically). Type or paste long Chinese prompts. Add a question image through a scan-style panel (camera, library/files, desktop screen capture, or paste), optionally drag to crop or straighten with four-corner perspective, then send the prepared image directly to a vision-capable model without local formula OCR. Replies render as structured explanations with reasoning before the answer. Supports **streaming and stop**, plus a one-click connection test that sends only “reply OK”. **No network or upload by default**; every send requires confirmation that shows the target URL and content. The API key is stored only on this device. |
| Input tools | A custom math keyboard (with a fraction key; AC and Backspace are next to % and fraction; scientific keys are grouped into trigonometry, logarithms, powers/roots, calculus, functions, variables, and symbols; π and e are on the six-column tool row; i/∞/° are on Symbols; 2nd toggles inverse trig and Greek variables; Solve/Graph add a relations group; no duplicates across groups, tool rows, or 2nd layers; the function panel uses the same keyboard for touch entry and saving), paste LaTeX/Markdown, local printed-formula OCR (Pix2Text MFR: whole image, automatic multi-line/side-by-side split, manual drag box and crop, or four-corner perspective correction; suspicious truncated/incomplete results are automatically retried on grayscale/normalized-contrast images and the more complete result is chosen, with a warning and a Retry button if still suspicious), local handwriting (CoMER/ink-on; Android uses an in-app fullscreen canvas and the Web opens a modal with a larger canvas; both map strokes proportionally to the real canvas size with the same scale on both axes, so a tall fullscreen canvas no longer squashes glyphs), and a science-constant library (36 CODATA 2022 constants in fundamental, electromagnetic/atomic, and astronomical/earth groups; search by name, symbol, or unit and insert SI values; cards show exact values or absolute standard uncertainties and their source). Recognition always lands in editable LaTeX first. Desktop Chrome/Edge supports screenshot capture and image paste (Ctrl+V) in both the formula scan panel and the Cloud AI question-image panel; images are processed locally first, and Cloud AI sends them only after confirmation. On Android, the Cloud AI panel offers Take photo and Choose from library/files; a system screenshot can also be picked from the library. Native cross-app screenshot capture is still pending. Voice input was removed in v1.4. |
| History | The global History drawer (sidebar/top bar) records only submitted results from Calculate, Programmer, Solve, and Cloud AI. Source filters follow the sidebar order (All, Calculate, Programmer, Solve, Cloud AI). Filter by source, recall, delete, or clear; Programmer and Cloud AI entries can be copied, and those entries persist on this device. Graph, Statistics, Matrix & Vector, Data table, Tools, and Notes keep their inputs/results in their own workspaces and are intentionally not added to global history. |
| Export & sharing | Plain text, LaTeX, inline/block Markdown; switch between dollar signs, double dollars, and backslash-parenthesis delimiters; result-card PNG; history as Markdown/LaTeX; system sharing with a download fallback. |
| Share image | Result cards render a PNG with an on-screen preview. On Android, “Save image” writes to Documents (falling back to the system share cache file on failure); on the Web, file sharing via Web Share, download fallback, and long-press/right-click save are supported. The card uses system UI fonts and embeds only the KaTeX fonts needed by formulas; image generation dropped from about 8.5 s to about 1.2–2 s, with lower-scale/no-font-embedding retries retained. |
| Form factor | Offline PWA (app-shell precache, on-demand model download and management, update prompt); light/dark/system themes; the desktop sidebar keeps every workspace in the order above, with an independently scrolling workspace list and a pinned Download Android / History / Settings / version footer. On phones, Calculate and Programmer stay the two top-bar tabs while Solve, Graph, Statistics, Matrix & Vector, Data table, Tools, Notes, Cloud AI, Download, History, and Settings move into the menu. Headings and intros are compact; on phones Calculate and Programmer fill the available height so there is no large empty area (the keyboard grows with screen height; validated at 320×700–393×854). Tablets/large screens (≥768 px wide and ≥600 px tall) switch to the sidebar layout; landscape screens (≤599 px tall and ≤1023 px wide) use a compact top bar and allow scrolling, with Calculate/Programmer in two columns at 640–1023 px wide. Short tablets/laptops (≤860 px tall) use the compact Calculate keyboard so the whole keypad stays visible. To keep navigation/input bars from overflowing on very narrow screens, English hides the text brand at ≤420 px, every language keeps only the logo at ≤350 px, and the Programmer input-base hint is hidden on phones (the highlighted row still shows the current base). Android APK includes the scan and handwriting models and no voice model; handwriting is fullscreen with proportional stroke coordinates. |
| Interface languages | Chinese / English, switched in Settings → Language with an automatic reload. English covers navigation, Calculate, Programmer, Solve, Cloud AI, Graph, Notes, Tools, Statistics, Matrix & Vector, Data table, Settings, History, sharing, scan/handwriting/LaTeX/function panels, and common messages. User content such as notes, formulas, and AI answers is never translated automatically. |
| Automated verification | `pnpm verify:all` starts an isolated preview server and runs type checking, unit tests, a build, multiple Playwright rounds, Chinese/English layout matrices over 26 phone/tablet/landscape viewports, and real offline PWA/model checks. Supports `--rounds=N`, `--skip-offline`, and `PW_CHANNEL` for the browser channel; it can also be run as a DSH/CI subprocess. |
| Multi-device work | Share one GitHub `main` with branches/PRs across computers; signing keys are not distributed with the repo, CI reads them from GitHub Actions Secrets, and this machine also has an out-of-repo upload key (see docs/RELEASE.md). See [Multi-device collaboration](docs/COLLABORATION.md) (Chinese). |

## Quick start

Requires Node.js 22.12+ and pnpm 10/11. The project is developed and verified on Node 24.22.3 and pnpm 11.28.5; `.node-version` pins Node and `packageManager` pins pnpm.

Full build from a GitHub clone (the first clone is about 250 MB, mostly local models):

    git clone https://github.com/Lelandycrain/LeCalc.git
    cd LeCalc
    pnpm install --frozen-lockfile
    pnpm typecheck
    pnpm test           # 188 unit tests
    pnpm build          # dist/ + PWA service worker + model-manifest.json

Local development and preview:

    pnpm dev            # http://127.0.0.1:5173/#/calc
    pnpm test:e2e       # Playwright; uses system Chrome by default
    pnpm preview        # http://127.0.0.1:4173
    pnpm verify:all --rounds=1 --skip-offline  # quick automated check
    pnpm verify:all     # full: 2 browser rounds + layouts + real offline/model checks

Playwright is configured to use system Chrome (`channel: chrome`). Without Chrome, run `pnpm exec playwright install chromium` and set `PW_CHANNEL` to the installed browser channel.

For pulling, branching, releasing, and conflict handling across computers, see [Multi-device collaboration](docs/COLLABORATION.md) (Chinese).

## Automated verification (DSH subprocess / CLI)

`pnpm verify:all` finds a free port, launches an isolated preview server, and runs these steps as separate subprocesses:

1. `pnpm architecture:check`: ensures `src/core` does not depend on React, Capacitor, DOM APIs, browser storage, or Zustand
2. `pnpm typecheck`
3. `pnpm test` (currently 188 tests)
4. `pnpm build`, then asserts that `dist` contains exactly one shared ORT WASM and no duplicate Vite wasm output
5. Playwright functional tests, **2 rounds** by default (`--rounds=N` to change)
6. `scripts/check-layouts.mjs`: Chinese and English, 26 phone/tablet/landscape viewports × 10 workspaces × 2 languages = 520 layout checks
7. `scripts/check-offline.mjs`: registers the Service Worker for real, downloads both model packs, goes offline, reloads, and checks Calculate, OCR, handwriting, Programmer, Solve, Graph (canvas and trace), Notes, unit conversion, Statistics (regression and distribution), Matrix/Vector, Data table (formula, row expansion, CSV export), science tools, history, Settings model packs, and the Cloud AI page

Options: `--rounds=N`, `--skip-offline` (skips the roughly 128 MB model download), and `PW_CHANNEL` (default `chrome`). Any failed step exits non-zero and prints the failed step; nothing is published or installed. DSH can therefore run the whole suite in a subprocess without manual clicking. Triple integrals, the English switch, share images, layouts, and offline behavior are all covered.

## Offline capability (what is actually verified)

| Capability | Web PWA | Android APK |
| --- | --- | --- |
| Calculate / Programmer / Solve / Graph (with trace) / Statistics (regression & distribution) / Matrix & Vector / Data table (formula, expansion, CSV export) / Notes / Tools (Conversions & Science) | Works offline after the first online load caches the app shell; built-in exchange rates use cached or baseline values when offline | The APK bundles the app shell and models, so it works offline |
| Printed-formula OCR (Pix2Text) | Download the scan model pack from Settings → Offline models first (about 114 MB); then it works offline | Bundled in the APK |
| Handwriting recognition (CoMER) | Download the handwriting pack first (about 7.2 MB); then it works offline | Bundled in the APK |
| Cloud AI | **Not an offline feature**: the settings page opens offline, but sending a solution requires your configured third-party API | Same |
| Online exchange-rate updates | Requires the network; falls back to cached/built-in rates offline | Same |

Verification uses a real offline state (`context.setOffline(true)` and reload). The script downloads both packs and checks the Service Worker, Cache Storage, OCR, handwriting inference, and the local workspaces above (including Statistics, Matrix & Vector, Data table, Tools · Science & math, history, and Settings). The Android app's airplane mode has not been re-tested on a physical device since the latest changes; the APK's bundled models are verified by inspecting the build artifacts. See `scripts/check-offline.mjs` for the exact checks and logs.

## Use online (GitHub Pages)

Site: <https://lelandycrain.github.io/LeCalc/>

**Android download:** <https://github.com/Lelandycrain/LeCalc/releases/latest> (signed release APK; the desktop sidebar and mobile menu also link to “Download Android”).

- Pushing to `main` triggers [GitHub Actions](.github/workflows/deploy-pages.yml) to install from the lockfile, typecheck, run unit tests, build the Web app, and deploy to GitHub Pages; your computer does not need to stay online.
- Pushing a `v*` tag or manually running `.github/workflows/android-release.yml` builds a signed APK/AAB in the cloud; tag builds also publish the APK to GitHub Releases. Signing keys are not distributed with the repository: CI reads them from Actions Secrets, while this machine also has an out-of-repo upload key and an ignored android/keystore.properties (see docs/RELEASE.md).
- The site uses hash routes (`#/calc`, `#/solve`, `#/tools`, `#/cloud-ai`, and so on) under the `/LeCalc/` repository path. Workspace data stays in the visitor's browser storage and is not uploaded.
- On the first Web visit, the math engine loads before the Service Worker registers and precaches the app shell in the background, so the background precache does not slow the first calculation on a public network. The math engine is about 8 MB; on a slow connection the first calculation may wait tens of seconds (startup cap: 120 s). The first-visit offline download is large—mind load times and GitHub Pages traffic.
- Build and deployment history is on the Actions page.

## Repository contents and reproduction

- Included: all source and tests, `pnpm-lock.yaml` and `package.json`, icons/ONNX Runtime/two local model packs under `public/` (Pix2Text scanning and CoMER handwriting, about 121 MB), the Android project with Gradle Wrapper, docs, and screenshots.
- Not included: generated `node_modules`, `dist`, `android/app/build`, `android/.gradle`, `android/app/src/main/assets/public` (copied by `cap sync`), and debug APKs. The commands above and the Android steps below regenerate them.
- Model weights ship with the repository; `scripts/download-*.ps1` is normally unnecessary and only needed to fetch the models again.

## Offline and models

The Web build precaches the app shell, fonts, math engine, handwriting ONNX Runtime, and small runtime assets (about 56 MB; the current `dist/sw.js` manifest lists 188 files, while `verify:all` observed 184 in Cache Storage). The scan and handwriting weights are not in the first precache:

- Model packs live in the `lecalc-models-v1` cache. The corresponding input tool fetches and caches its pack the first time it is used; Settings → Offline models can also download or clear them ahead of time (about 114 MB for scanning and 7.2 MB for handwriting).
- Once downloaded, all calculation and recognition features work offline. Pix2Text scanning and CoMER handwriting share the same cache name and model manifest.
- To avoid a first-calculation timeout on public networks, the Web app waits for the math engine to start before registering the Service Worker; precaching then continues in the background and offline use still works once it finishes.
- When a new Service Worker is found, a “A new version of LeCalc is available” bar appears at the bottom; choosing “Update now” reloads without touching local data.
- The Android APK bundles Pix2Text and CoMER and does not use the Web Service Worker (the native side does not register one, to avoid duplicate caches); no online model download is needed. Voice input and Whisper were removed in v1.4.
- Closing the scan or handwriting panel releases the corresponding model memory so large models are not resident in Android WebView at the same time.

Models live under `public/models`; sources, license evidence, and risks are in [public/models/NOTICE.md](public/models/NOTICE.md). Download scripts are in `scripts/download-*.ps1`; hf-mirror and ghproxy were used when direct Hugging Face/GitHub access was unstable.

Current limitations:

- Voice input was fully removed in v1.4 (UI, microphone permission, Whisper model, and related code/tests are gone).
- Automatic scan splitting uses horizontal and vertical ink projections and supports multiple lines and side-by-side columns. Four-corner perspective correction handles skewed photos; complex backgrounds or handwritten photos should still use a manual box or the Handwriting input.
- Recognition runs single-threaded on WASM; first-load and inference time depend on the device. Performance and stability on target phones still need physical-device acceptance (see Verification status).
- The expandable solution guide on Solve is a local rule-based outline, not a cloud model. It does not understand Chinese word problems, and scanning only recognizes printed formulas; extract the math first. For whole-question image/text understanding, use the separate Cloud AI workspace—configure your own API key and confirm each send.
- Cloud AI's connection test, model suggestions, streaming, and stop generation are covered by local simulated tests; real services have been verified on a physical device. Some providers' browser CORS policies, image input support, regional networking, and billing remain provider-specific; a compatible proxy URL can be entered if needed.
- CoMER's redistribution license is still unclear, and the current release still bundles the handwriting model; replace it or obtain permission before a public release. **Keeping the repository and Releases public still counts as public distribution**; only making the repository private, removing public Releases/site copies containing the weights, and using it locally would normally avoid redistribution—personal-use exceptions depend on local law and are not the author's permission.

## Math conventions

- Percent in Calculate: a percentage to the right of +/− is relative to the left value (200+10% = 220). In Solve/Graph/Notes, % means /100.
- Angles: DEG/RAD affect numeric and symbolic trig; the default is RAD and can be changed in Settings or on a page. Hyperbolic functions are unaffected; explicit degrees are always interpreted as degrees.
- Precedence: functions/parentheses > factorial > exponentiation (right-associative) > unary minus > multiplication/division (implicit multiplication has the same precedence as explicit, left-associative) > addition/subtraction.
- Internal precision is 32 decimal digits and the default display is 14 significant digits (10/12/14 in Settings); complex solutions are included by default; very large/small values use scientific notation.
- Workspaces saved by old versions with DEG, 12 significant digits, and no complex solutions migrate once to the new defaults; customized settings, formulas, and notes are not affected.
- Exact vs approximate follows the result type: terminating decimals use =, others use ≈. Complex results are shown as a+bi and labeled real/complex.
- A single letter followed by parentheses is implicit multiplication (`x(y+1)`); only a saved user function with that name is called as a function. Undefined `f(3)` is treated as multiplication/symbolic, not as an unknown-function error.
- User function definitions (`f(x)=…`, `g(x,y)=…`) are stored on this device and shared across pages. Define one in Calculate and press equals, or manage them in the input toolbar's Functions panel. Parameters are substituted, functions can call each other, and they work in derivatives/equations. Function names cannot conflict with e, i, P, C, or D; parameters are single letters and cannot be e/i.
- Arbitrary-base logarithms use `\log_b(x)` (key name `log_b`), for example `\log_2(8)=3`.
- When symbolic solving fails, LeCalc says so instead of inventing an analytic result. Calculation and recognition run locally in a Worker or on the device.

## Technical architecture

- React 19 + TypeScript + Vite 8 + React Router (hash routes for static hosting and Android assets) + Zustand.
- MathLive handles natural input; Compute Engine parses/evaluates numerically and covers part of calculus; Nerdamer handles symbolic simplification and equation/system solving; KaTeX renders static formulas.
- Pure math lives in `src/core/math` (evaluate / format / graph / trace / userFunctions / solutionGuide and more); the Worker adapter is `src/math/math.worker.ts` and the client is `src/math/client.ts`. User functions are parsed, parameter-substituted, and cycle-checked in `src/core/math/userFunctions.ts` before entering the engine.
- Math keyboard data lives in `src/core/input/keypadLayout.ts`; React rendering is in `src/input/MathKeypad.tsx`. Groups: trigonometry (six trig + four hyperbolic, 2nd gives inverses), logarithms/exponentials, powers/roots, calculus, functions/other, variables/constants (2nd gives Greek letters and π/e/i/∞/°), and relations (Solve/Graph only; Solve includes equals, Graph uses the bottom equals key to avoid duplication). Groups use 3/4/5 columns by content, with a centered final row. `scienceKeyGroups` feeds a unit test for duplicate IDs/aria/LaTeX and control characters.
- Graphing uses a custom Canvas renderer and sampler; implicit relations use marching squares; tracing in `src/core/math/trace.ts` interpolates explicit curves or intersects implicit segments for every visible curve (an implicit relation may yield multiple y values). The Graph keyboard is its own `.graph-keypad` block; the expression list has a fixed height and scrolls internally.
- Printed-formula OCR uses Pix2Text-MFR (pix2text-mfr-web); handwriting uses ink-on's CoMER ONNX model. Scan cropping, side-by-side splitting, and four-corner perspective (homography + bilinear sampling) live in `src/core/input/scanCrop.ts`.
- Memory registers exist only where they make sense: Calculate (shared with the scientific keyboard) and Programmer (multiple slots by base/word size). Solve often returns several roots/interval/expression, Graph uses trace values, Notes use `x = …` assignments, and conversions are one-off results. None has a single accumulable “current value”, so there is no universal M register and no implicit cross-workspace/base/angle ambiguity.
- LaTeX preprocessing in `src/core/math/percent.ts` handles implicit multiplication around function subscripts/superscripts such as `\log_8(8)`, `\log_2\sin(30)`, and `\sin^2(x)` without inserting a wrong `\times`. Multiplication after a separate number (`2(3+4)`, `2^{2}(3)`, `6\div2(1+2)`) still follows the left-to-right convention. Parse failures show only a Chinese message, never the engine's raw MathJSON error.
- Voice input was removed in v1.4 (Worker, model, parser, and microphone permission are gone).
- State lives in IndexedDB: settings, global history (Programmer and Cloud AI entries included), drafts, pages, graphs, user functions, Programmer preferences/memory, and Cloud AI settings plus API key. The app shell works offline through Workbox.
- Cloud AI's pure protocol layer is in `src/core/ai` (provider presets, request bodies, response/SSE/JSON parsing, LaTeX repair). The network/streaming facade is `src/lib/aiSolver.ts` (OpenAI/Anthropic/Gemini protocols, connection test), with `src/lib/aiImage.ts` (image compression) and `src/pages/CloudAiPage.tsx` (confirmation, streaming preview, stop, result UI). Every send goes through a confirmation dialog first.
- Programmer logic is in `src/core/domain/programmer.ts` (BigInt word masks, two's complement, base parsing/formatting, bit operations, shift modes, expression precedence) with UI in `src/pages/ProgrammerPage.tsx`. Base, word size, shift mode, carry, and memory persist in the `programmer` slice; calculation history writes to global `history` (`workspace: 'programmer'`) and can be filtered/recalled in the History drawer. Successful Cloud AI answers also write to `history` (`workspace: 'ai'`).
- Layering: `src/core/{model,math,domain,input,ai}` contains pure TypeScript/data and must not depend on React, DOM, Capacitor, Zustand, IndexedDB, or the store (`scripts/check-architecture.mjs`, wired into `verify:all` and PR CI). `src/lib/platform.ts`, `src/lib/modelPacks.ts`, the OCR/handwriting engines, MathLive/KaTeX, and page components stay in the platform/UI layer. History sources are declared once in `HISTORY_WORKSPACES` (`calc`, `programmer`, `solve`, `ai`), with labels in `HISTORY_SOURCE_LABEL`; filters, exports, and the sidebar order stay aligned. Current coverage: 188 unit tests in 25 files and 57 end-to-end tests.
- Android asset audit: ORT is standardized on 1.31.1's JSEP runtime, and scan/handwriting share the single `public/ort` WASM. Vite no longer emits an extra hashed WASM. `scripts/audit-android-bundle.mjs` checks models/fonts/ORT in the APK and asserts exactly one shared ORT WASM.
- The PWA model manifest is generated from `public/models` by `vite.config.ts` at build time; on-demand downloads are in `src/lib/modelPacks.ts`, and the update prompt is in `src/app/pwaUpdate.ts`.

    src/
      core/         pure domain core (model/math/domain/input/ai): no React, DOM, Capacitor, or storage
      app/          routes, shell, theme, settings/history/share entry points, PWA update detection
      components/   result panel, copy menu, share, modals, offline model manager, update banner, solution guide
      input/        MathField, MathKeypad, function panel, scan/handwriting panels, OCR/handwriting runtime adapters
      math/         Web Worker and client (core math lives in core/math)
      notes/        variable substitution (core/notes), embedded graphs, ink canvas
      pages/        Calculate, Programmer, Solve, Graph, Statistics, Matrix & Vector, Data table, Tools, Notes, Cloud AI
      lib/          platform adapters, model pack download/cache, Cloud AI transport, image compression, shared format/programmer/conversion core
      store/        persisted Zustand state and toasts
    public/
      models/       local models and NOTICE
      ort/          ONNX Runtime WASM for the handwriting model
      icons/        PWA icons
    android/       Capacitor-generated Android project
    docs/          screenshots, release/privacy docs, multi-device guide
    tests/         Playwright end-to-end tests

## Android build

Requires JDK 21 (the Camera module in AGP 9.4 needs a Java 21 toolchain), Android SDK Platform 37, and Build-Tools 37.0.0 (Gradle also provisions Build-Tools 36.0.0). In PowerShell, set `JAVA_HOME` and `ANDROID_HOME`, then build from the repository root:

    pnpm build
    pnpm cap:sync        # copy the Web build and scan/handwriting models into Android assets
    $env:JAVA_HOME = "<JDK 21>"
    $env:ANDROID_HOME = "<Android SDK>"
    cd android
    .\gradlew.bat :app:assembleDebug

APKs are named by versionName: the locally built signed release APK is `android/app/build/outputs/apk/release/LeCalc-<versionName>.apk` (currently `LeCalc-1.43.apk` for v1.43); debug builds add a `-debug` suffix and live at `android/app/build/outputs/apk/debug/LeCalc-<versionName>-debug.apk` (currently `LeCalc-1.43-debug.apk`)—do not distribute them as the official build. AAB is the store-upload format (`app-release.aab`) and cannot be installed directly. The bundled Gradle Wrapper points to a Gradle 9.8.2 mirror (Tencent Cloud) because services.gradle.org redirects to GitHub, which was unreachable from the build network; outside this environment you can change it back to the official URL.

> `pnpm cap:sync` copies the scan and handwriting models from `dist` into Android assets (voice input and Whisper were removed in v1.4). `cap sync` does not delete stale assets: after upgrading, confirm `android/app/src/main/assets/public/models` contains only `pix2text-mfr-1.5` and `comer`; if old directories remain, delete the entire generated `android/app/src/main/assets/public` and sync again. On-demand Android model download, tried in v1.1, was withdrawn.

Build types:

- **debug**: debugging build without R8 optimization; only for development/testing. Files automatically get `-debug`; do not give them to regular users.
- **release**: R8-optimized and signed with the upload key; this is the APK users install (`LeCalc-<version>.apk`).
  - **AAB**: Android App Bundle for store upload; stores generate device-specific APKs from it. It cannot be installed on a phone directly, and regular users do not need it. Since v1.4 only the scan and handwriting models are bundled (voice input is gone): the release APK is about 140.8 MiB and the AAB about 141.3 MiB, roughly 71.5 MiB smaller than v1.3's 212.3 MiB. The project is for personal use and is not submitted to app stores.

Permissions: INTERNET (first Web load/on-demand models, online exchange rates, optional Cloud AI; Android core calculation and recognition work fully offline), CAMERA (WebView media request and scan entry), VIBRATE (haptic feedback). RECORD_AUDIO and MODIFY_AUDIO_SETTINGS were removed in v1.4; LeCalc does not request microphone, storage, contacts, or location permissions.

For release signing, AAB builds, store copy, privacy notes, and release checklists, see [docs/RELEASE.md](docs/RELEASE.md) and [docs/PRIVACY.md](docs/PRIVACY.md) (both Chinese). The repository does not contain the production signing key; `android/keystore.properties` is ignored, and an example is in `android/keystore.properties.example`.

## Verification status

- Current v1.43: 188 unit tests, 57 Playwright tests across multiple rounds, 520 Chinese/English layout checks (26 viewports × 10 workspaces), and expanded offline/model checks all pass; see “Automated verification” above for commands and scope.
- Historical test counts, APK/AAB sizes and hashes, GitHub Release/Pages runs, and live builds are in [docs/RELEASE_HISTORY.md](docs/RELEASE_HISTORY.md).
- Known gaps, device checks, and release blockers are in [docs/STATUS.md](docs/STATUS.md) (Chinese).

## Documentation

- [Changelog](CHANGELOG.md)
- [Current status and backlog](docs/STATUS.md)
- [Release process](docs/RELEASE.md)
- [Release and verification history](docs/RELEASE_HISTORY.md)
- [Multi-computer collaboration](docs/COLLABORATION.md)
- [Privacy](docs/PRIVACY.md)

## Not yet covered / next

Real-device regression, real Cloud AI vendor compatibility, scan accuracy on complex backgrounds/handwriting, CoMER redistribution licensing, and pending decisions are tracked in [docs/STATUS.md](docs/STATUS.md) (Chinese).
