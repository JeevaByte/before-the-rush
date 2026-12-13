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

This records local setup and use. AWS authentication expired before a deployment could be verified. Record the Amplify build ID and public URL after the first successful deployment.
