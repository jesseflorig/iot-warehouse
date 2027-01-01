# IOT Warehouse development guidelines

A hardware catalog and build planner that runs locally: React 19, TypeScript, Vite and Tailwind CSS
in the browser, with Node's built-in HTTP and SQLite modules on the server.

## Planning and documentation

- When the shared Vault is available, read `Projects/IOT Warehouse/` there first: `Spec.md` for scope
  and `Decision Log.md` for accepted choices. The repository must stay usable without it.
- Agree requirements and acceptance checks in the Vault for a substantial change. Routine fixes need
  only a pull request and tests.
- After a merge, update the Vault with what changed and what was checked.
- Keep private notes, credentials and workspace data out of commits.

## Commands

```sh
npm ci --ignore-scripts   # Install the locked dependencies
npm run dev               # HMR and React Fast Refresh at http://127.0.0.1:4318
npm start                 # Build and serve at http://127.0.0.1:4317
npm run check             # Type check, build and run the tests
```

Use `npm run dev` for UI development. Reuse the running HMR server when possible. Restart it after
server changes. See [Live development](README.md#live-development) for workspace settings.
For production previews with `npm start`, set `WAREHOUSE_HOME` to a temporary directory to protect
the usual catalog.

## Git workflow

GitHub is authoritative and public. Treat every commit that reaches it as public.

1. Branch from current `main` with a short descriptive name. Commit only on feature branches.
2. Run `npm run check` and review every outgoing commit for secrets and private data.
3. With approval, push the branch and open a pull request with `gh pr create`.
4. With merge approval, merge the pull request on GitHub, then fast-forward local `main`.
5. After confirming the merge, delete the branch locally with `git branch -d` and on GitHub.

Never push directly to `main`, force-push or bypass hooks.

## Code

- Follow the [source layout](README.md#source-layout). Keep the repository root for files that tools
  expect there.
- Code in `src/shared/` runs in both the browser and the server, so it cannot use server-only modules.
- Add or update tests in `tests/` when behavior changes. Test against temporary workspaces.
- Startup upgrades must preserve specifications that the user edited or cleared.
- Follow the [illustration guide](docs/component-art.md) for new component art.
- Justify any new dependency.
