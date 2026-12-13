# Application Architecture

Oi-Boy Academy uses Next.js as a full-stack framework, following Feature-Sliced Design (FSD) principles with an explicit server-side boundary.

## Project Structure

```text
apps/web/src/
├── app/          # Routing, layouts and composition
├── _pages/       # Page-level components
├── widgets/      # Composite UI blocks
├── features/     # User interactions and use cases
├── entities/     # Domain models and business rules
├── shared/       # Reusable UI and utilities
└── server/       # Backend services and integrations
```

## Frontend Architecture

Frontend dependencies follow a unidirectional hierarchy:

```text
app → _pages → widgets → features → entities → shared
```

- Layers can depend on lower layers, but not higher ones.
- Slices within the same layer remain independent.
- Cross-slice imports use explicit public APIs.
- Client components cannot access server-only modules.

Architecture boundaries are enforced through custom ESLint rules.

## Backend Architecture

The backend is implemented within Next.js using Server Components, Server Actions and Route Handlers.

| Module | Responsibility |
|---|---|
| `auth` | Authentication and session management |
| `firebase` | Firebase Admin SDK |
| `wordpress` | CMS integration and content validation |
| `learning` | Learning workflows, grading and progress |
| `health` | Application health checks |

External service integrations and database access remain on the server.

## Data and Authentication

- **WordPress + MySQL** — educational content management.
- **Cloud Firestore** — persistent user learning progress.
- **Firebase Authentication** — Google Sign-In.
- **HTTP-only cookies** — server-side session management.
- **Zod** — content validation.
- **Server-side grading** — validated against canonical lesson content.

## Quality Assurance

| Tool | Purpose |
|---|---|
| ESLint | Code quality and architecture boundaries |
| TypeScript | Static type safety |
| Vitest | Unit and integration tests |
| Playwright | Browser testing and responsive verification |

## Design Principles

- Separation of concerns
- Unidirectional dependencies
- Explicit public APIs
- Server and client isolation
- Reusable domain logic
- Minimal architectural complexity

## References

- [Feature-Sliced Design](https://feature-sliced.design/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Project README](../README.md)
