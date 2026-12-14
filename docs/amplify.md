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

## Automated releases to the manual branch

The publish job stays disabled until the Actions repository variable AMPLIFY_ROLE_ARN points to an AWS role for GitHub OIDC. Restrict trust to token.actions.githubusercontent.com with audience sts.amazonaws.com and exact subject repo:JeevaByte/before-the-rush:ref:refs/heads/main. Limit permissions to amplify:CreateDeployment and amplify:StartDeployment for the main branch of app d376y35e5ak2vx and amplify:GetJob for its jobs in us-east-1. No AWS keys go in GitHub.

After configuration, push to main and check the publish job and the public URL. Clear the variable to stop future automatic deployments. The workflow uploads only the tested index.html. It does not require connecting a new Amplify app.

The proposed workflow is staged in docs/amplify-workflow.yml. Install it as .github/workflows/test.yml before enabling the role variable.
