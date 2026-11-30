# Oi-Boy Edu

[![Next.js CI](https://github.com/ayankz/oi-boy-edu/actions/workflows/nextjs-ci.yml/badge.svg?branch=main&event=push)](https://github.com/ayankz/oi-boy-edu/actions/workflows/nextjs-ci.yml)
[![Cloud Run CD](https://github.com/ayankz/oi-boy-edu/actions/workflows/cloud-run-cd.yml/badge.svg?branch=main)](https://github.com/ayankz/oi-boy-edu/actions/workflows/cloud-run-cd.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-0F172A?logo=tailwindcss)

Oi-Boy Edu is a learning platform. The Next.js application lives in [apps/web](apps/web).

## Run locally

```bash
cd apps/web
npm ci
npm run dev
```

## CI

GitHub Actions runs lint, type checking, a production build, and the `test` script when defined. Checks run on pull requests and pushes to `main`. The badge tracks push runs on `main`.

## Cloud Run deployment

The **Cloud Run CD** workflow deploys `oi-boy-web` in `oi-boy-dev` from `main` via GitHub OIDC. Each run pushes an immutable commit-and-run tag to Artifact Registry and deploys its digest. Cloud Run checks the candidate's `/api/health` startup probe with traffic held on the previous revisions. The workflow then promotes the candidate and checks `/api/health` through the public load balancer. If promotion or that check fails, it restores the previous revision percentages and marks the run failed.

### One-time setup

1. In GitHub, create the `cloud-run-dev` environment. Restrict deployments to `main` and configure required reviewers with self-review disabled. Keep the environment variables unset until the approval rules are in place.
2. Confirm that Cloud Run, Artifact Registry, IAM, IAM Service Account Credentials, and Security Token Service APIs are enabled in `oi-boy-dev`. The Terraform stack expects the existing Artifact Registry repository, Cloud Run service, and load balancer. Ensure the bootstrap image `web:v3` is available and serves `/api/health`.
3. Set the numeric GitHub repository ID in the Terraform input `github_repository_id`. Get it with `gh api repos/ayankz/oi-boy-edu --jq .id`. Keep the input available for future plans of the dev stack.
4. Review the Terraform plan for `infrastructure/environments/dev` and obtain approval before applying it. Terraform manages the infrastructure, startup probe, and scoped deployment identity. GitHub Actions manages the service image and traffic after provisioning.
5. Read the Terraform output with `terraform -chdir=infrastructure/environments/dev output -json github_cloud_run_cd_variables`. Set the three values as GitHub **environment variables** in `cloud-run-dev`. The health URL must reach the app through the load balancer. The existing dev load balancer serves HTTP.

After the workflow is merged and a deployment is approved, select **Actions → Cloud Run CD → Run workflow** on `main` and approve the deployment in GitHub. Wait for Next.js CI to pass for the selected commit before dispatching.

### Manual rollback

If a run was interrupted during promotion or automatic rollback failed, take the previous revision split from the workflow log. After approval, restore it with an account authorized to update traffic.

```bash
gcloud run services update-traffic oi-boy-web \
  --project oi-boy-dev --region australia-southeast1 \
  --to-revisions 'REVISION_A=80,REVISION_B=20'
```

Use the logged revision names and percentages, then verify the load balancer's `/api/health` responds with `status: ok` and `service: oi-boy-web`.
