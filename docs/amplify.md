# Amplify Hosting build notes

On 13 December 2026 the AWS CLI 2.43.3 installer ran in an isolated workspace home.

```sh
aws agent-toolkit add-skill --skill-name aws-amplify --agent codex --region us-east-1 --no-sign-request
```

Installer output

```text
  Installed aws-amplify (v3) to Codex — ~/.agents/skills/.
```

Installed SKILL.md SHA-256 was `14ff3d0279a0b3cd783ef6f13881cd97fbfe05a9ff7fe2bf0679a6974cfff551`.

We used the existing-project hosting guidance to retain the frontend build in amplify.yml. Select Node 22 for the build environment. The build bundles the worker and page, runs the test suite and mathematical benchmark, and verifies the output exists. Hosting publishes only dist, excluding the local Bedrock server and all local configuration.

## First public deployment

On 13 December 2026, Amplify Hosting in `us-east-1` reported `SUCCEED` for manual deployment job 1 on branch `main`. The [public planner](https://main.d376y35e5ak2vx.amplifyapp.com/) was built locally from commit `802c9d5` and uploaded as a ZIP containing only index.html. The downloaded HTML matched the local build byte for byte.

SHA-256 of index.html was `43b76baced4b0fd7098fb649eb88abb15cb473ff21a9e411dd2373097cb9f873`.

GitHub Actions checks the repository. This manual deployment did not run amplify.yml or enable automatic publishing. Future code changes need another deployment.

## Current release structure

The initial job above is historical. The current build produces **both** `dist/index.html` (shift planner) and `dist/lab.html` (simulation lab); the files link to each other. The public demo links are [planner](https://main.d376y35e5ak2vx.amplifyapp.com/) and [lab](https://main.d376y35e5ak2vx.amplifyapp.com/lab.html). Verify both after every authorized deployment.

## Manual release to the existing branch

Build and check the selected commit using Node 22+ before packaging:

```sh
node build.mjs
node --test test.mjs app.test.mjs
node benchmark.mjs
test -s dist/index.html && test -s dist/lab.html
(cd dist && zip -q ../release.zip index.html lab.html)
```

Only upload the ZIP to an existing authorized Amplify app/branch via a manual deployment. Confirm the deployment job succeeds, then check both pages in a clean browser and compare hashes with the tested files. Do not publish the repo root, the local server or credentials. No AWS resources or credentials are needed for the local build.

## Automated releases to the manual branch

The canonical workflow is [`.github/workflows/test.yml`](../.github/workflows/test.yml). It builds and tests on push and pull request, includes the desktop/mobile browser check, and saves both generated pages as the artifact. [`amplify.yml`](../amplify.yml) specifies the same static output folder and verifies both files before publishing if using Amplify's frontend build pipeline.

The optional publish job runs only on a push to `main` and when the repository variable `AMPLIFY_ROLE_ARN` is nonempty. Keep it disabled unless automatic production publishing is intentionally authorized. The job packages both tested HTML files, uploads them to the existing Amplify main branch and waits for the deployment outcome.

If enabling automation later, use GitHub OIDC, restrict trust to `token.actions.githubusercontent.com` with audience `sts.amazonaws.com` and exact subject `repo:JeevaByte/before-the-rush:ref:refs/heads/main`. Scope permissions to `amplify:CreateDeployment` and `amplify:StartDeployment` for the app's main branch and `amplify:GetJob` for its jobs in us-east-1. No AWS access keys in GitHub. Do not create a role or enable publishing merely to test documentation. Clear the variable to disable future automated publishes.

The copy in [docs/amplify-workflow.yml](amplify-workflow.yml) is for reference only; the installed workflow above is the source of truth.

## Optional localhost-only Bedrock preview

The hosted application does not call Bedrock. The optional integration is intended only for a local experiment. Build first, run `node planner.mjs` and open http://127.0.0.1:8047/; inference is disabled by default.

To enable **only after confirming cost, permissions and model access**, use AWS CLI v2 with a personal least-privilege profile scoped to a Converse-compatible text model. Set `AWS_PROFILE`, `AWS_REGION`, `RUSH_MODEL`, and `RUSH_BEDROCK=1` before starting the server. Stop the process to disable it. Never publish the server.

Opting in sends up to 800 characters to Bedrock on preview. Omit names and identifiers. The server issues one request at a time with an eight-second CLI timeout, 300 output tokens and ten attempts per UTC day per local home directory. These limits do not cap charges in currency. It uses a private temporary request file and keeps empty quota markers; avoid CLI history or request logging. Errors and incomplete responses fall back to local rules. Confirm counts before applying a draft. Simulated results and explanations come from the engine and templates, not the model. Model parsing and quota tests use synthetic responses; live inference remains unverified.
