# Before the Rush — submission and recording checklist

## Evidence already recorded
See [Amplify build notes](amplify.md). The notes record installation of aws-amplify v3 for Codex on 13 December 2026, the installer output and the SHA-256 of SKILL.md. They describe the Amplify hosting build and first deployment. Preserve the original evidence. Capture the actual installed skill and deployment guidance used in the build if the judges need additional proof. Do not present a new installation as evidence of past usage.

Official guidance: https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html

## Before recording
- Open https://main.d376y35e5ak2vx.amplifyapp.com/ in a clean browser. Confirm results render and the worker completes.
- Check the public repository https://github.com/JeevaByte/before-the-rush and its README.
- Run node build.mjs, node --test test.mjs app.test.mjs, node benchmark.mjs and node audit.mjs with Node 22+.
- Verify that the deployed version matches the tested commit. The first deployment was manual according to the build notes.
- Check the published app at desktop and mobile widths. Confirm the demo works without credentials.

## Three-minute recording plan
- 0:00–0:20 — Introduce a food bank coordinator facing volunteer absences and a closing-time constraint.
- 0:20–0:50 — Show the baseline and compare two staffing plans. Explain waiting time and late finishes.
- 0:50–1:20 — Apply Two absent, inspect the registration and collection bottlenecks and compare the same-team allocation.
- 1:20–1:50 — Replay a synthetic day and explain that the headline metrics aggregate 4,000 simulated days.
- 1:50–2:15 — Change the admission cutoff and pin the baseline. Show the trade-off and note that access loss is not modelled.
- 2:15–2:40 — Show the Amplify deployment and worker architecture, tests and Toolkit evidence.
- 2:40–2:50 — Close with the prototype's limitations and request for coordinator feedback.

## Running costs
The simulation runs in the browser. Hosted operation uses Amplify Hosting; the optional local Bedrock preview is disabled by default and is outside the hosted deployment. Actual AWS charges have not been verified.

Before submission, record the hosting plan, region, build minutes, storage and data transfer for a dated period in AWS Billing and Cost Management. Separate usage charges from credits and free-tier allowances. Report the measured amount and period, then estimate monthly cost from the observed usage and applicable rates. Review any other AWS resources on the bill. Never publish account IDs or billing screenshots containing private data.

Pricing reference: https://aws.amazon.com/amplify/amplifyhosting/

## Submission
The Builder Center project is named Before the Rush. Keep one category tag consistent with the article. Add the repository, live app, demo video under three minutes and the 500+ word article. Verify the Toolkit proof and original-work requirement against the official rules before final publication.

Rules: https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules
