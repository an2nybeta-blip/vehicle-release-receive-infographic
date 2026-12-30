# EasyRide Unit Handler: Release & Receiving Operation

Phone-friendly training playbook for the EasyRide Car & Motor Rental staff who release and receive rental units ("ka-EasyRide").
Swipe-up slides with Taglish narration (edge-tts `fil-PH-AngeloNeural`, +20%), photo guides, a 360 unit check,
Sheet Check and Inspector challenges, a 20-item Daily Quiz with prizes, and a Ranking slide.

- Live (claude.ai artifact, sign-up with name + mobile, ranking updated by the manager): https://claude.ai/artifact/3f3nmYkttxiXBdNmzbX1Zy
- Login version (email + password, automatic ranking): `netlify-app/`, for the Netlify site `easyride-playbook`. Not deployed yet (Netlify account credits).

## Layout

| Path | What |
|---|---|
| `playbook/index.html` | Master page (all slides, quiz, ranking). Edit this. |
| `playbook/img/`, `playbook/icons/` | Photos (faces, renter names, signatures and other plates already blurred) and icons |
| `playbook/a/`, `playbook/dur.json` | Narration audio, one mp3 per sentence (`{slide}_{sentence}.mp3`), and their durations |
| `playbook/site-head.html` | `<title>`/meta tags used for the standalone site |
| `tools/gen.py` | Makes narration audio for new or changed sentences (needs `pip install edge-tts` and ffprobe) |
| `tools/build_site.py` | Builds `build/site/` (standalone page, no Claude branding) |
| `tools/image-privacy/` | Blur/crop scripts used on the raw photos (raw photos are not in this repo) |
| `tools/icon/` | Icon and thumbnail sources |
| `netlify-app/` | Login version: `build_nf.py`, client `dq_nf.js`, server function `netlify/functions/api/api.mts` (Netlify Blobs), `extract.mjs` (question metadata) |
| `netlify-app/a-login/` | Narration audio for the login version's slides 23-25 |
| `tests/` | Playwright end-to-end test for the login app and a small local proxy |
| `docs/NOTES.md` | Ranking and deploy notes |

## Build

```sh
python3 tools/gen.py              # only if narration text changed
python3 tools/build_site.py       # -> build/site
python3 netlify-app/build_nf.py   # -> netlify-app/public (login version)
node netlify-app/extract.mjs netlify-app/public/index.html netlify-app/netlify/functions/api/qmeta.mjs  # if quiz questions changed
```

Before republishing the artifact, copy the live ranking (`rkdata`) into `playbook/index.html` first (see `docs/NOTES.md`).

## Test the login app locally

```sh
cd netlify-app && npm ci
NODE_OPTIONS= npx netlify functions:serve --offline --port 9999 &
node ../tests/static_proxy.js &   # serves public/ on :8890 and forwards /api to :9999
node ../tests/e2e_login.js
```

Secrets are never committed. The login app's `SESSION_SECRET` and `ADMIN_EMAILS` are optional Netlify environment variables.
