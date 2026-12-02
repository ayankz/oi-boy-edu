# Google Cloud Identity Platform

## Overview

Oi-Boy uses Google Cloud Identity Platform as a managed authentication service with Google Sign-In.

- Project: `oi-boy-dev`
- Application runtime: Cloud Run
- Runtime service account: `oi-boy-frontend-sa`
- Client SDK: Firebase Authentication SDK
- Server SDK: Firebase Admin SDK

## Terraform-managed resources

- Identity Toolkit API
- Cloud Resource Manager API
- IAM API
- Identity Platform configuration
- Authorized domains
- Custom IAM role: `oiBoyAuthSession`
- IAM role assignment to the runtime service account

## Manual configuration

### 1. Identity Platform

Enable Identity Platform in the Google Cloud Console if required.

### 2. OAuth consent screen

Configure Google Auth Platform:

- Application name: Oi-Boy
- Audience: External
- Support and developer contact email

### 3. OAuth client

Create an OAuth client:

- Application type: Web application
- Name: Oi-Boy Web Dev

Authorized JavaScript origins:

- `http://localhost:3000`
- `https://oi-boy-dev.firebaseapp.com`
- Cloud Run application URL

Authorized redirect URI:

`https://oi-boy-dev.firebaseapp.com/__/auth/handler`

### 4. Google Identity Provider

Open Identity Platform → Providers.

Enable Google and configure the OAuth Client ID and Client Secret.

### 5. API key restrictions

Restrict the browser API key to:

- Identity Toolkit API
- Token Service API

Application restrictions are temporarily disabled until authentication testing is complete.

## Security

- Follow the principle of least privilege.
- Use Application Default Credentials in Cloud Run.
- Do not create service account keys.
- Never commit OAuth client secrets or Terraform state to Git.

## Verification

Run `make tf-plan` and confirm that no infrastructure changes are required.

Verify the Google provider is enabled and the custom IAM role is assigned to the runtime service account.

End-to-end authentication testing is covered by AYA-88.