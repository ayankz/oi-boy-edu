# Oi-Boy Academy — Web Application

Full-stack Next.js application for interactive learning, powered by Headless WordPress and Google Cloud.

## Prerequisites

- Node.js 24
- npm
- Google Cloud CLI
- Access to the configured Firebase and WordPress environments

## Getting Started

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Configuration

Configure `.env.local` using the registered Firebase web application settings.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase authentication domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Google Cloud project ID |
| `AUTH_TRUSTED_ORIGIN` | Trusted application origin |
| `WORDPRESS_API_URL` | WordPress site base URL (e.g. `https://cms.ayan-dev.online`, without `/wp-json/wp/v2`) |

For local Firebase Admin SDK access, configure Application Default Credentials:

```bash
gcloud auth application-default login
```

See [Firebase Admin SDK configuration](https://firebase.google.com/docs/admin/setup#testing_with_gcloud_end_user_credentials) for additional authentication requirements.

## Development Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Start production server |
| `npm run lint` | Check code quality and architecture |
| `npm run typecheck` | Validate TypeScript |
| `npm run test` | Run automated tests |
| `npm run test:visual` | Run Playwright tests |

## Architecture

The application follows Feature-Sliced Design principles with explicit frontend and server-side boundaries.

See [Application Architecture](../../docs/architecture.md).

## Deployment

The application is containerised with Docker and deployed to Google Cloud Run through GitHub Actions.

The deployment pipeline includes automated quality checks, keyless authentication, revision health checks and automatic rollback.

See the [Project README](../../README.md) for the system architecture and technology stack.

Interface localization (`en`, `ru`, `kk`), dictionary authoring, CLDR plural forms,
locale persistence and audit boundaries are documented in [docs/i18n.md](docs/i18n.md).
