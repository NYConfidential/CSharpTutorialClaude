# AVJN Tutorials

AVJN Tutorials is a web app with interactive tutorials on C#, Claude and React TypeScript. The app lives in this folder (`avjn-tutorials/`).

## Tooling notes: React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
    globalIgnores(["dist"]),
    {
        files: ["**/*.{ts,tsx}"],
        extends: [
            // Other configs...

            // Remove tseslint.configs.recommended and replace with this
            tseslint.configs.recommendedTypeChecked,
            // Alternatively, use this for stricter rules
            tseslint.configs.strictTypeChecked,
            // Optionally, add this for stylistic rules
            tseslint.configs.stylisticTypeChecked,

            // Other configs...
        ],
        languageOptions: {
            parserOptions: {
                project: ["./tsconfig.node.json", "./tsconfig.app.json"],
                tsconfigRootDir: import.meta.dirname,
            },
            // other options...
        },
    },
]);
```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from "eslint-plugin-react-x";
import reactDom from "eslint-plugin-react-dom";

export default defineConfig([
    globalIgnores(["dist"]),
    {
        files: ["**/*.{ts,tsx}"],
        extends: [
            // Other configs...
            // Enable lint rules for React
            reactX.configs["recommended-typescript"],
            // Enable lint rules for React DOM
            reactDom.configs.recommended,
        ],
        languageOptions: {
            parserOptions: {
                project: ["./tsconfig.node.json", "./tsconfig.app.json"],
                tsconfigRootDir: import.meta.dirname,
            },
            // other options...
        },
    },
]);
```

## Tests

- `npm test`: unit tests (Vitest, React Testing Library, jsdom) in `tests/unit/`. `npm run test:watch` reruns on save.
- `npm run test:e2e`: end-to-end tests (Playwright) in `tests/e2e/`, on phones 290 and 360 px wide, a tablet and a desktop. It builds the app and serves it on port 4179.
- `npm run test:e2e:install`: once on each computer, downloads the browser for the end-to-end tests.
- `npm run typecheck:tests`: type check of the tests.

### After each dev deploy

The deploy workflow's **Test the live site** job runs the unit tests and every end-to-end test against the live dev
site, after the site is already deployed. Nothing waits for it. A failure turns the run red on GitHub (and GitHub emails
whoever pushed, if their notifications are on); the site stays deployed. A newer push cancels the tests of an older one.

A failure also shows **Bug found, approve fix?** at the top of the site. **OK** copies "Approve fix" and opens the
project chat to paste it in; **Cancel** closes the bar. A later passing run clears it. An open page is told by the
workflow's message; a page opened later asks GitHub's API, which needs the repository to stay public.

To check a run: **GitHub > Actions > Azure Static Web Apps CI/CD**, or from a terminal:

```
gh run list --branch dev --workflow deploy.yml --limit 5
gh run watch <run-id> --exit-status
gh run view <run-id> --log-failed
gh run download <run-id> -n failed-tests
```

The last command fetches the screenshots and traces of failed tests (kept 7 days). To run the same tests against a
deployed site from your computer, set `E2E_BASE_URL` to its address, then `npm run test:e2e`.

## Phone speed budget

`npm run check:budget` (part of `git:check`) fails when the script or styles a phone loads for the first screen grow
past the limits in `scripts/check-budget.mjs`. Run it after a build. It checks download size only, not layout shift or
frozen time; measure those with Lighthouse's mobile run.

## Update history

The Options window's "Update history" window is built from the git log: every commit that changes what a reader sees gets
an entry, on each deploy. Give a commit a plain-language entry with these lines at the end of its message:

```
History-Title: Discuss button on subsections
History-Detail: One or two lines, only when the title isn't enough.
```

`History-Title: none` leaves a commit out. Without these lines the entry uses the commit's subject. The titles of
commits made before this are in `scripts/update-history.json`, which also overrides a message that came out wrong.
