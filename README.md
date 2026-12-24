# Before the Rush

[Open the live planner on AWS Amplify](https://main.d376y35e5ak2vx.amplifyapp.com/)

A browser-based comparison of volunteer staffing and admission cutoffs for a pre-packed food bank. No account, APIs or package installation required.

Run `node build.mjs` with Node 22 or newer and open `dist/index.html` directly in a modern browser. Use the sample shift or import a rota with anonymous IDs, adjust availability and training, then print a briefing. Shifts are stored in this browser. Open the simulation lab to explore the selected split and detailed assumptions. For static deployment publish the entire `dist` directory, including `lab.html`. No package installation required.

With Node 22 or newer, run `node --test test.mjs app.test.mjs`, `node benchmark.mjs` and `node audit.mjs`. The audit creates audit.json locally. With Playwright and Chromium installed, run `node capacity-check.cjs` against the built pages to verify the 15-person planner/lab handoff and the full 500-family maximum scenario.

Shift limits: 1–500 families, 30–720 minutes, up to 5 registration and 10 collection desks (15 active volunteers), with up to 50 roster entries. Default desk limits remain 3 and 5. Larger simulations can take longer on slower devices; the worker keeps the interface responsive.

Each plan simulates 4,000 days with matched synthetic arrivals and service times, checking all positive fixed staffing splits within station caps. A family waits at registration and collection. Its total excludes service. Each day contributes an equal-weight fraction waiting strictly under 15 minutes. The minimum requires a simultaneous 95% lower bound of at least 90% with all smaller plans ruled out. Session success and late finish rates are separate empirical measures.

Earlier intake compresses the same number of arrivals. No access loss, breaks, role changes or real client data are modelled. The example is illustrative and has no field validation. This prototype has no live AI or cloud backend.

MIT licence. See LICENSE.

## Try a shift

1. Compare the example, choose **Two absent** and inspect both stations. Apply the highest-scoring split for the same team. Check whether it still misses the target.
2. Switch between admission policies. Select a bar to replay one synthetic day. The chart samples 24 moments and can miss peaks between them. The headline results use all trials.
3. Try early, middle, late or two-peak arrivals. For custom arrivals import a single CSV row such as `30,50,25,15`. The 2–24 counts describe equal portions of the intake window. The import sets the family total, then each family independently samples the resulting distribution. Use aggregate counts only.
4. Save locally, share the URL fragment on a hosted copy, export JSON or print to PDF. Anyone with the link can see the settings. Saved names stay in this browser.

Station utilisation counts only work during scheduled minutes. Best same-team results rank modelled averages and may reflect simulation noise. The adjustable late-finish limit defaults to 10% as an example. It checks the lowest observed late rate among qualifying minimum-size teams. It never silently increases staffing. Stress tests are editable assumptions, not forecasts.

## Optional local Bedrock preview

The hosted page uses local numeric rules. To try the separate loopback-only integration, build first and run `node planner.mjs`. Open http://127.0.0.1:8047/ and expand Planning assistant. Inference is disabled by default.

Only enable paid inference after confirming eligibility, costs and model access. Use AWS CLI v2 with a personal profile scoped to the chosen model. Set AWS_PROFILE, AWS_REGION, RUSH_MODEL (a Converse-compatible text model ID) and RUSH_BEDROCK=1 before starting the server. Stop the process to disable it. Never publish the local server.

Opting in sends up to 800 characters to Bedrock on preview. Omit names and identifiers. The server issues one request at a time with an eight-second CLI timeout, 300 output tokens and ten attempts per UTC day per local home directory. These limits do not cap charges in currency. The server uses a private temporary file for the request and keeps empty quota markers. Avoid enabling CLI history or request logging. Incomplete responses and errors fall back to local rules. Confirm counts and the proposed split before simulation. Results and explanations always come from the engine and templates.

Model parsing and quota tests use synthetic responses. Live inference remains unverified. See [Amplify build notes](docs/amplify.md).

## Comparing alternatives

Select **Pin current shift** to retain one result in the current tab. Change the intake cutoff, apply a stress test or load a saved shift. The comparison reports changes in staffing, wait, overrun and late finishes. Percentage changes are shown in percentage points. The pin clears on reload.

On small screens use **Edit shift & stress tests** for settings, saved shifts and stress tests. The planning assistant answers three questions from the selected simulation using local templates. These answers need no credentials. The text preview accepts example phrases such as “150 families, 6 volunteers, 3 hours, opening rush”. Review the proposed settings before applying them.

## Try a shift

Choose Quiet morning, Opening rush or After work. These are synthetic examples that replace the current settings. Pin the result in Compare, then try another shift. On narrower screens, open Sections in the top bar to jump directly to staffing, saved shifts or replay.

## Architecture

```mermaid
flowchart TD
  A[GitHub main] --> B[Build and test]
  B --> C[Single HTML artifact]
  C -->|When AWS role is configured| D[Amplify Hosting]
  D --> E[Browser planner]
  E -->|Shift settings| F[Simulation worker]
  F -->|Estimates| E
  E <-->|Saved shifts| G[Browser local storage]
```

See [publishing setup](docs/amplify.md) for the deployment switch.
