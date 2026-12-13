# Oi-Boy Academy

A cloud-native educational platform for interactive, self-paced learning.

Built with Next.js, Headless WordPress and Google Cloud, combining full-stack development, cloud infrastructure and automated content delivery.

**[Live Demo](https://oi-boy.ayan-dev.online)** · [Architecture](docs/architecture.md)

[![CI/CD](https://github.com/ayankz/oi-boy-edu/actions/workflows/cloud-run-cd.yml/badge.svg?branch=main&event=push)](https://github.com/ayankz/oi-boy-edu/actions/workflows/cloud-run-cd.yml)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Google Cloud](https://img.shields.io/badge/Google_Cloud-4285F4?logo=googlecloud&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-844FBA?logo=terraform&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

## Product Preview

![Auth page](docs/screenshots/login.png)

| Course Catalog | Lesson |
|---|---|
| ![Catalog](docs/screenshots/catalog.png) | ![Lesson](docs/screenshots/lesson.png) |

| Practice | Quiz |
|---|---|
| ![Practice](docs/screenshots/practice.png) | ![Quiz](docs/screenshots/quiz.png) |

## Features

- Google Sign-In and personal learning dashboard
- Structured courses, modules and video lessons
- Interactive exercises and quizzes
- Server-side grading and persistent learning progress
- Responsive desktop and mobile experience
- Automated lesson content import

## System Architecture

![Google Cloud Architecture](docs/architecture.png)

The platform combines serverless application hosting with self-managed CMS, database and automation services.

## Technology Stack

| Layer | Technologies |
|---|---|
| Application | Next.js, React, TypeScript, Tailwind CSS |
| Content | Headless WordPress, REST API |
| Data | MySQL, Firestore |
| Authentication | Firebase, Identity Platform |
| Cloud | Cloud Run, Compute Engine, VPC, Load Balancer |
| Infrastructure | Terraform, Ansible, Docker |
| CI/CD | GitHub Actions, Artifact Registry |
| Automation | n8n |
| Testing | Vitest, Playwright |

## Engineering Highlights

- **Cloud Architecture** — custom VPC, private VMs and network segmentation.
- **Infrastructure as Code** — reusable Terraform modules and Ansible playbooks.
- **Secure CI/CD** — keyless authentication through Workload Identity Federation.
- **Automated Deployment** — immutable container images, health checks and automatic rollback.
- **Application Architecture** — Feature-Sliced Design with enforced dependency boundaries.
- **Cost Optimisation** — scale-to-zero and right-sized cloud resources.
- **Content Automation** — structured lesson imports through n8n and WordPress.

## Getting Started

```bash
git clone https://github.com/ayankz/oi-boy-edu.git
cd oi-boy-edu/apps/web
npm ci
cp .env.example .env.local
npm run dev
```

See the [application documentation](apps/web/README.md) for environment configuration.

## Documentation

- [Application Architecture](docs/architecture.md)
- [Identity and Authentication](docs/infrastructure/identity-platform.md)
- [Design System](DESIGN.md)
- [Technical Debt](docs/technical-debt.md)

---

Designed and developed by **[Ayan Ryskozhayev](https://github.com/ayankz)**.

Full-Stack Development · Cloud Engineering · DevOps · Automation
