
## Ranking (2026-12-17)
- Slide 26 "Ranking" reads embedded JSON in `<script type="application/json" id="rkdata">` inside index.html.
- The owner updates it in-app (manager box -> artifact capability publish), which rewrites index.html.
- BEFORE any future republish of index.html: read the live artifact and copy its current rkdata JSON into the new index.html, or the ranking is wiped.
- The rkdata in this repo is empty on purpose (staff names stay out of the public repo); the live ranking is only in the artifact.
- Quiz identity = full name only (localStorage key erdq3). Result code salt: er-dq-r5n.
- 2026-12-17: sign-up = full name + PH mobile (09XXXXXXXXX). Mobile is in the GC result and the code (code(name+' '+mobile,...)), never in rkdata. Legacy name-only results still verify.

## Login app (Netlify) — 2026-12-29
- Code: netlify-app/ in this repo (build: `python3 netlify-app/build_nf.py`; deploy folder = netlify-app with netlify.toml, package*.json, netlify/, public/).
- Function netlify/functions/api/api.mts: email+password (PBKDF2), HMAC tokens, Netlify Blobs stores users/prog/days/meta.
- Signing key: SESSION_SECRET env if set, else random key kept in Blobs meta "secret". First account to sign up = admin (Blobs meta "admins"), plus ADMIN_EMAILS env.
- Deploy 6b334f28217868c8411a3d82 (2026-12-29) skipped: "account credit usage exceeded". Env-var writes via MCP returned 403.
- Visitor access on easyride-playbook = team login on ALL deploys; must change to non-production before staff can open it.
