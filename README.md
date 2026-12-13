# Before the Rush

A browser-based comparison of volunteer staffing and admission cutoffs for a pre-packed food bank. No account, APIs or package installation required.

Run `node build.mjs` with Node 22 or newer and open `dist/index.html` directly in a modern browser. The file includes the simulation worker and artwork. For static deployment publish dist. No package installation required.

With Node 22 or newer, run `node --test test.mjs app.test.mjs`, `node benchmark.mjs` and `node audit.mjs`. The audit creates audit.json locally.

Each plan simulates 4,000 days with matched synthetic arrivals and service times, checking all positive fixed staffing splits within station caps. A family waits at registration and collection. Its total excludes service. Each day contributes an equal-weight fraction waiting strictly under 15 minutes. The minimum requires a simultaneous 95% lower bound of at least 90% with all smaller plans ruled out. Session success and late finish rates are separate empirical measures.

Earlier intake compresses the same number of arrivals. No access loss, breaks, role changes or real client data are modelled. The example is illustrative and has no field validation. This prototype has no live AI or cloud backend.

MIT licence. See LICENSE.
