This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Local Firebase configuration

From `apps/web`, copy `.env.example` to `.env.local`. In the Firebase console for `oi-boy-dev`, open **Project settings → General → Your apps** and copy the registered web app's `apiKey` into `NEXT_PUBLIC_FIREBASE_API_KEY`. The template already sets the auth domain and project ID. Next.js embeds public Firebase settings at build time. Restart the development server after editing `.env.local`.

Set the server variable `AUTH_TRUSTED_ORIGIN` to the exact browser origin, including the scheme and any port, without a trailing slash. The template uses `http://localhost:3000`. Production session cookies require HTTPS.

For local calls to the Admin SDK, sign in with an account that has access to `oi-boy-dev` using `gcloud auth application-default login`. The Admin SDK uses Application Default Credentials and takes its project ID from `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. Firebase Authentication operations with local user credentials have [additional OAuth requirements](https://firebase.google.com/docs/admin/setup#testing_with_gcloud_end_user_credentials).

Browser Firebase initialization belongs to `src/features/authentication/api/firebase-client.ts`; other frontend slices use the authentication feature's public API. Backend services import `getFirebaseAdminApp()` from `@/server/firebase/admin`. The getters initialize their respective default apps on first use, so the existing app and checks can run without Firebase configuration.

See [architecture and dependency rules](../../docs/architecture.md) for frontend slice ownership, server boundaries and examples for adding a capability.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
