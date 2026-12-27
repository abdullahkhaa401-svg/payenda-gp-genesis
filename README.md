# PAYENDA GP — GENESIS 2027

Node 24. Run `npm ci`, then `npm run dev`. Visit http://localhost:5173 with WebGL 2. Spin and pause the tyre to check the fixed clock, Three.js scene and DOM controls. No race is implemented yet.

Run `npm test` for the session contract. Run `npm run build` for strict type checking and production output. Stop dev before `npm run preview` since both bind 0.0.0.0 on strict port 5173. To run both, use `npm run preview -- --port 4173`.

Read AGENTS.md and prompts/ for parallel work. Use separate branches from foundation in independent checkouts. In a shared checkout keep the same branch and stage by path.

## Local integration

Clone the supplied bundle with `git clone -b main payenda.bundle payenda-local`. Inside that clone run `git merge --ff-only origin/foundation`. This targets the included main history. For a separately initialized project, review the files and import the foundation commit with git cherry-pick after fetching the bundle.
