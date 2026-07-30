<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# Foam Guru Pro — Preview-First Development Rules

These rules apply to every requested app change.

## Production boundary

- `main` is production and must not be edited directly.
- Every change must be made on a new branch named `agent/<short-description>`.
- Every non-production branch must receive a Vercel Preview deployment.
- Do not merge or deploy to production until Jordan explicitly says: **Approved — deploy it.**
- Keep a rollback path by retaining the prior production deployment.

## Before changing code

Translate Jordan's request into a written Change Contract containing:

1. **Requested outcome** — one sentence describing what should be different.
2. **In scope** — exact pages, components, calculations, roles, or files allowed to change.
3. **Out of scope** — nearby features that must remain untouched.
4. **Acceptance criteria** — observable conditions that prove the request is complete.
5. **Risk check** — data, permissions, calculations, mobile layout, and production impact.

Do not broaden the request. If the request is clear, state the interpretation before implementation and proceed only on the preview branch.

## While editing

- Make the smallest practical change.
- Do not redesign, rename, reorganize, refactor, or upgrade unrelated code.
- Do not modify another module merely because it is nearby or could be improved.
- Keep existing behavior unless changing it is explicitly included in scope.
- For estimate math, permissions, database writes, authentication, or pricing, add focused validation or tests.
- Never expose company profit, margins, internal pricing, or owner-only information to field technicians.

## Preview handoff

Before asking for approval, provide:

- Branch name.
- Files changed.
- Plain-language summary of exactly what changed.
- Plain-language summary of what was deliberately not changed.
- Vercel Preview URL.
- Test checklist and results.
- Screenshots or a clear walkthrough when the change is visual.
- Known limitations or anything not yet verified.

## Approval gate

Only merge into `main` after Jordan explicitly says **Approved — deploy it.**

After merging:

1. Confirm the production deployment completed successfully.
2. Recheck the affected feature on production.
3. Report the production URL and deployment status.
4. Preserve the previous working deployment as the rollback target.

## Emergency exception

A direct production change is allowed only when Jordan clearly says to skip preview and deploy immediately. Even then, state the exact scope and rollback plan first.
