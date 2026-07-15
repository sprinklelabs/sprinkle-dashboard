# Contributing to sprinkle-dashboard

Thank you for your interest in contributing.

## Setup

```bash
git clone https://github.com/sprinklelabs/sprinkle-dashboard
cd sprinkle-dashboard
pnpm install
cp .env.example .env
pnpm dev
```

## Workflow

1. Fork the repository.
2. Create a branch: `git checkout -b feat/your-feature`.
3. Make your changes and run `pnpm typecheck`.
4. Commit with a clear message: `git commit -m "feat: add X"`.
5. Push and open a pull request against `main`.

## Guidelines

- Components go in `src/components/`, pages in `src/pages/`.
- Use TanStack Query hooks from `@sprinkle/client` for all API calls.
- Stick to Tailwind CSS utility classes; avoid inline styles where possible.
- Do not commit `.env` files.

## Reporting issues

Open a GitHub Issue with steps to reproduce, expected behavior, and actual behavior.
