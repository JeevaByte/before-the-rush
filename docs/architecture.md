# Architecture and validation

[← Project overview](../README.md) · [User guide](user-guide.md) · [Deployment notes](amplify.md)

## System design

The release has two standalone HTML pages. They share the same deterministic, seeded simulation code, bundled into a browser Web Worker. AWS Amplify serves the static files; browser-side computation keeps volunteer rota data local and avoids operating an application backend.

```mermaid
flowchart TD
    subgraph Delivery
        A["GitHub: source + tests"] --> B["Node build.mjs"]
        B --> C["dist/index.html"]
        B --> D["dist/lab.html"]
        C --> H["Amplify static hosting"]
        D --> H
    end
    subgraph Client["User's browser"]
        P["Coordinator: rota + staffing"]
        L["Lab: replay + comparisons"]
        W["Web Worker"]
        E["Seeded two-station engine"]
        S["Local storage"]
        O["Briefing / exports"]
        P -->|Inputs| W
        L -->|Inputs| W
        W --> E
        E -->|Results| W
        W --> P
        W --> L
        P -->|Numeric scenario link| L
        P <--> S
        L <--> S
        P --> O
        L --> O
    end
    H --> P
    H --> L
```

No public backend is deployed. The optional Bedrock preview is a separate localhost-only Node server and is not part of this diagram or the hosted build.

## Model and data flow

```mermaid
flowchart TD
    Start["Demand, shift duration, arrival pattern, service times"] --> Validate["Validate input and station caps"]
    Validate --> Sample["Generate a synthetic day with seeded randomness"]
    Sample --> Reg["Registration queue: available servers"]
    Reg --> Col["Collection queue: available servers"]
    Col --> Metrics["Wait at each station + final completion"]
    Metrics --> Repeat["Repeat for 4,000 days per staffing split"]
    Repeat --> Report["Compare matched results; estimate uncertainty"]
    Rota["Available trained volunteers"] --> Filter["Only feasible assignments"]
    Report --> Filter
    Filter --> Checks["Waiting target + observed late-finish limit"]
    Checks -->|Passing options| Brief["Staffing plan and printable briefing"]
    Checks -->|No pass or uncertainty| Warning["Review capacity or assumptions"]
```

### What the engine calculates

- Every synthetic family follows two sequential first-in, first-out queues: registration followed by collection. Each volunteer processes one family at a time.
- Arrival times follow the selected distribution within the intake window. Service durations use triangular distributions (fastest, typical and slowest values). Default registration times are 1/2/4 minutes; default collection times are 2/4/7 minutes.
- The default seed is `20261213`. All fixed positive staffing splits within the desk caps use the same generated days. This makes comparisons reproducible and paired across splits. The lab compares an intake-until-closing plan with an earlier-cutoff plan.
- A day contributes its fraction of families waiting **strictly under 15 minutes** to the equal-weight mean. The simultaneous 95% Hoeffding bounds use a union bound across tested allocations. A minimum for the waiting target is established only when its lower bound is at least 90% and all smaller options are ruled out.
- The separate empirical late-finish measure is the fraction of shifts finishing over 15 minutes late. Session success (share of days meeting the waiting target), mean overrun and any overrun rate are separate measures.
- The coordinator recommends the smallest tested, trained split that passes the waiting and observed late-finish checks. If none passes, or smaller candidates remain uncertain, the briefing reports the issue. The lab's waiting-only minimum and closing-limit check are distinct. Same-team rankings use point estimates and may reflect Monte Carlo noise.

### Design trade-offs

| Decision | Benefit | Limit |
| --- | --- | --- |
| Static Amplify hosting, browser compute | No account needed; no hosted queue processing or personal rota storage. | Computation speed depends on the device. |
| Web Worker | Keeps UI interaction separate from simulations. | Large cases can still take longer. |
| Seeded simulation and matched samples | Repeatable comparisons and explicit uncertainty. | Confidence bounds reflect the model, not real-world validity. |
| Local storage and export instead of database | Low infrastructure needs and no server-side personal rota. | No cross-device sync or central records; browser data can be cleared. |
| Rules/templates for public advice | Numeric answers come from the tested engine. | No generative model in the hosted app. |

## Build and validation

Use Node.js 22+ from the repo root:

```sh
node build.mjs
node --test test.mjs app.test.mjs
node benchmark.mjs
node audit.mjs
```

`build.mjs` bundles the styles, scripts, illustration and worker into `dist/index.html` and `dist/lab.html`. Both must be present for a complete deployment. `audit.mjs` writes `audit.json` locally.

The unit tests include hand-calculated queue cases, strict target boundaries, reproducible randomness, invalid inputs and waiting/closing distinctions. Application tests verify the bundled worker, both pages' shared engine, advice, input parsing and expanded capacity. `benchmark.mjs` compares a predefined M/M/2 queue against the analytical Erlang C value (9/7 minutes, 5% tolerance), then checks a fresh-seed allocation.

### Browser checks

To install the browser test dependency without adding it to the project, use a temporary directory on macOS/Linux:

```sh
BROWSER_DIR="$(mktemp -d)"
npm install --prefix "$BROWSER_DIR" playwright@1.56.1
"$BROWSER_DIR/node_modules/.bin/playwright" install chromium
NODE_PATH="$BROWSER_DIR/node_modules" node navigation.cjs
NODE_PATH="$BROWSER_DIR/node_modules" node capacity-check.cjs
```

Browser dependencies may require OS packages; CI installs them using the pinned Playwright version. `navigation.cjs` checks desktop/mobile navigation, scenario selection, tutorial, comparisons and playback. `capacity-check.cjs` checks a 15-volunteer roster and the 500-family, 720-minute maximum case; it can take considerably longer. `replay-check.cjs` provides an additional focused browser check.

### Reproduce the illustrative case

Run `node audit.mjs`. The full output records each input, staffing split and reported metrics with seed 20261213. The application test asserts the following results for two registration and three collection volunteers, 120 families, 180 minutes, default service times and desk caps:

| Measure | Until closing | 15-minute earlier cutoff |
| --- | ---: | ---: |
| Under-15-minute share | 95.334% | 81.533% |
| Over-15-minute late-finish share | 30.20% | 5.475% |
| Minimum staffing for waiting target only | 5 | 6 |

The earlier cutoff compresses the same number of arrivals. It is **not** a model of turning families away, reducing demand or actual operational savings.

## Security, privacy and costs

The hosted app uses no login, database or model API. Volunteer information is stored locally in the user's browser, with anonymous IDs recommended. Browser storage and downloaded or printed documents are not an encrypted vault. A share link includes numeric scenario settings, not the volunteer roster; review links and exports before sharing. Use only synthetic or aggregate data. Do not include real identities in GitHub issues or test data.

Standard Amplify hosting usage can incur charges depending on the account and applicable allowances. The public app does no paid model inference. Actual charges and free-tier eligibility must be verified in the account; see [submission checklist](submission-prep.md).

Potential future work: validate arrival and service assumptions with a consenting food bank, evaluate accessibility with real users and refine real-world decision rules. No real-world impact claim is made today.

[Deploy or explore the optional local preview →](amplify.md)
