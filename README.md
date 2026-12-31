# Before the Rush

**A practical shift rehearsal and volunteer staffing planner for food banks.**

Two volunteers cancel just before opening. Do you move someone to registration, add collection cover or change how the shift is organised? Before the Rush lets a coordinator compare those choices before families arrive.

[**Open the live planner**](https://main.d376y35e5ak2vx.amplifyapp.com/) · [Simulation lab](https://main.d376y35e5ak2vx.amplifyapp.com/lab.html) · [AWS Builder Center project](https://builder.aws.com/project/3NQMiyPAg4FSg4cVN1uZTMb8fT9/before-the-rush)

[![Check simulator](https://github.com/JeevaByte/before-the-rush/actions/workflows/test.yml/badge.svg)](https://github.com/JeevaByte/before-the-rush/actions/workflows/test.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Prototype, not an operational food-bank system.** All examples use synthetic data. Results are model-based estimates, not measured improvements or a promise of real-world waiting times.

## What you can do

| Need | Feature |
| --- | --- |
| Know who can work today | Enter volunteers or import an anonymous rota (CSV). |
| Decide where volunteers go | Compare trained staffing splits within registration and collection desk limits. |
| Prepare for a busy shift | Test absence, demand and arrival patterns; compare admission cutoffs. |
| Understand the result | Replay one synthetic day, inspect station waits and compare alternatives. |
| Brief volunteers | Generate an assignment sheet and print or save it as a PDF. |

No account, credentials, package installation or AI subscription is required to use the hosted planner.

## Try it in two minutes

1. Open the [live planner](https://main.d376y35e5ak2vx.amplifyapp.com/) and choose **Take the 2-minute guided tour** or **Explore a sample shift**.
2. Review the example: **120 families in 3 hours**, six volunteers available and two absent.
3. In **Volunteers**, check availability and skills. Try marking one person unavailable.
4. In **Staffing options**, compare the split and waiting/closing-time checks. If no split passes, review the constraint rather than treating a failing plan as a recommendation.
5. Open **Briefing** to review registration, collection, reserve and absent groups. Print or save the briefing.
6. Follow **Test this split in the simulation lab** to replay the queue, try a stress test or pin and compare an alternative.

[Full walkthrough, CSV format and metric explanations →](docs/user-guide.md)

## A reproducible example

A separate lab example uses 120 families, a 180-minute shift, two registration volunteers and three collection volunteers, default desk caps/service times, even arrivals and seed `20261213`.

| Same five volunteers | Intake until closing | Intake ends 15 min earlier |
| --- | ---: | ---: |
| Families waiting under 15 min (modelled mean) | 95.33% | 81.53% |
| Shifts finishing more than 15 min late | 30.20% | 5.48% |

The key insight: ending intake earlier can reduce late finishes while increasing waits when the same number of arrivals must fit a shorter window. A good waiting-time result alone does not establish that a shift can close on time. These are synthetic calculations from `node audit.mjs`; the model does not account for people turned away by an earlier cutoff.

## How it works

```mermaid
flowchart LR
    GH["GitHub source"] --> CI["Build and test"]
    CI --> ART["Static index.html + lab.html"]
    ART --> AWS["AWS Amplify Hosting"]
    AWS --> UI["Browser: planner + lab"]
    UI -->|Scenario and desk limits| W["Web Worker: simulation"]
    W -->|Wait and closing estimates| UI
    UI <-->|Local saved shifts| LS["Browser storage"]
    UI --> OUT["Printable briefing / export"]
```

- A seeded, two-station queue model runs **4,000 synthetic days per staffing split and cutoff**.
- Waiting time is the combined time spent queuing at registration and collection; service time is excluded.
- The planner explicitly checks the waiting target and late-finish risk, and respects available, trained volunteers and desk caps.
- The public application uses static Amplify Hosting and browser-side JavaScript. No hosted compute, database, authentication or live AI is required.

[Architecture, algorithm, privacy and trade-offs →](docs/architecture.md)

## Run locally

Prerequisite: **Node.js 22 or newer** and a modern browser.

```sh
git clone https://github.com/JeevaByte/before-the-rush.git
cd before-the-rush
node build.mjs
```

Open `dist/index.html` in your browser; the simulation lab is `dist/lab.html`. If your browser blocks workers from local files, serve the built directory over HTTP (for example, with Python 3: `python3 -m http.server 8000 --directory dist`) and open http://localhost:8000/.

### Verify the build

```sh
node --test test.mjs app.test.mjs
node benchmark.mjs
node audit.mjs
```

The benchmark checks the queue engine against an analytical Erlang C result; the audit writes reproducible synthetic results to local `audit.json`. Browser tests also cover desktop/mobile navigation and the guided tour. See the [developer and validation guide](docs/architecture.md#build-and-validation) for browser setup and capacity checks.

## Repository map

| Path | Purpose |
| --- | --- |
| [src/](src/) | Planner and lab interfaces, advice, comparison, tutorial and visualization. |
| [site/engine.mjs](site/engine.mjs) | Pure JavaScript queue engine, independent of the UI. |
| [build.mjs](build.mjs) | Bundles both self-contained HTML pages into `dist/`. |
| [test.mjs](test.mjs), [app.test.mjs](app.test.mjs) | Engine and application tests. |
| [benchmark.mjs](benchmark.mjs), [audit.mjs](audit.mjs) | Mathematical benchmark and reproduced scenario evidence. |
| [navigation.cjs](navigation.cjs), [capacity-check.cjs](capacity-check.cjs) | Browser and expanded-capacity acceptance checks. |
| [planner.mjs](planner.mjs) | Optional localhost-only Bedrock preview, disabled by default. |
| [amplify.yml](amplify.yml), [.github/workflows/test.yml](.github/workflows/test.yml) | AWS hosting configuration and continuous integration. |

## Documentation

- [User guide](docs/user-guide.md): every page explained; sample rota; interpreting results.
- [Architecture and validation](docs/architecture.md): simulation logic, constraints, design decisions, developer setup and privacy.
- [Amplify deployment and Toolkit evidence](docs/amplify.md): build, release instructions and optional local Bedrock preview.
- [Competition evidence checklist](docs/submission-prep.md): submission requirements and cost-verification guidance.

## Limits and responsible use

The UI accepts 1–500 families, 30–720 minutes, up to 5 registration and 10 collection desks (15 active volunteers), and up to 50 rota entries. Larger cases may take longer. The model assumes fixed staffing, empty queues at opening and pre-packed parcels. It does not model breaks, service interruptions, access loss, role changes or all real-world variation. Use anonymous IDs and aggregate counts only. Saved shifts stay on the current browser; exported files and shared links may reveal settings.

This project was built for the AWS Amplify Your Ideas competition. Feedback from food-bank coordinators is welcome; open a [GitHub issue](https://github.com/JeevaByte/before-the-rush/issues) with an anonymous scenario or reproducible problem. Please do not include personal information.

MIT licensed · [License](LICENSE)
