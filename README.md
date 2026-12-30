# Deepak Chhajer — Professional Portfolio

A static, responsive professional portfolio built with semantic HTML5, CSS3 and vanilla JavaScript. It presents YouTube channel operations, social media management, content publishing and audience engagement, with a selected Ranger Gaming case study and verified academic work.

## Preview locally

From the project root, run:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://localhost:8000](http://localhost:8000). Python 3 is sufficient; there is no build step or package installation.

## GitHub Pages

The site is designed for a repository root deployment: `index.html` is at the root and all public assets use relative paths. In **Settings → Pages**, select the branch and `/(root)`. No server-side code or build process is required.

## Project structure

- `index.html` — accessible homepage, navigation, portfolio sections, project gallery and links.
- `js/config.js` — **edit this** for booking days, times, length, email, or a Cal.com/Calendly link.
- `js/boot.js` — runs before first paint (switches animation on for everyone, and plays the intro once). `js/app.js` — starts each feature independently.
- `js/modules/` — one file per feature: navigation, gallery (filters), viewer (full-size images), reveal, section-cuts, pointer-effects, petals (opening scene), meadow (waving grass and the shared `wind`), character (cartoon portrait that wipes away to the real photo, with character-head for its turning head), cursor, music, booking, footer (clock, large name), plus shared `dom.js` and the pure `booking-links.js`.
- `css/styles.css` — base structure. `css/motion.css` — animation. `css/theme/` — the look, loaded in order: foundation, hero, sections, contact, components, booking, nature (sakura artwork and cursor), meadow (portrait and grass), footer.
- `assets/images/scene/` — original rendered hills and clouds made for this site. `assets/fonts/` — Mona Sans (SIL Open Font License, included).
- `assets/images/nature/` — original sakura tree, branches and petals made for this site. `assets/images/cursor/` — the comment and like pointers, and the click reactions. `assets/audio/calm-hills.mp3` — original ambient music made for this site (`js/modules/music.js`; set `START_ON_FIRST_CLICK` to `false` there to keep it off until asked).
- `assets/images/character/` — the portrait by the contact section: `still.webp` (shown first), `photo.webp` (cut out of the portrait photo), `body.webp` and `head.webp` (Deepak’s cartoon portrait, separated into parts; the pupils are in the corner of the head picture) and `eyes.webp` (where the eyelids open and close). `js/modules/character-head.js` turns the head with WebGL and `js/modules/character.js` puts them together.
- `assets/images/profile.webp` — optimized profile portrait used by the homepage.
- `assets/projects/previews/` — optimized WebP previews generated from supplied academic project artwork; `*-large.webp` files open in the viewer.
- `assets/certificates/previews/` — web copies of the four public certificates.
- `assets/images/social-preview.jpg` — the picture shown when the site link is shared. If the site address changes, update the canonical and `og:` links in `index.html`.
- `assets/thumbnails/selected/` — 20 selected Ranger Gaming thumbnail copies, optimized WebP gallery images and selection manifest. These open in the viewer; the grid loads the 720px copies in `assets/thumbnails/small/`, so add both sizes (same file name) for a new thumbnail.
- `assets/research/` — research paper and MediaCon 2026 presentation deck downloads.
- `assets/resume/public/Deepak Chhajer_Amity Resume Latest with pfp.pdf` - current public resume file supplied by the user. The download buttons use this exact file; `deepak-chhajer-resume.pdf` remains as a compatibility URL for previously cached pages.
- `assets/resume/` and `assets/certificates/` — supplied source documents. Keep private source files excluded from public deployment.
- `.gitignore` — excludes the original unredacted résumé and private account recovery-code file.

The toolkit cards use recognizable product marks stored in `assets/logos/` (sourced from Simple Icons and the vidIQ brand assets), so they do not depend on an outside host. YouTube Analytics uses the YouTube mark because the analytics area is part of YouTube Studio; a small chart detail distinguishes the card without presenting it as a separate official logo.

## Security

The page sets a strict Content Security Policy: only files from this site can run or load, inline scripts and inline styles are blocked, and Trusted Types blocks HTML injection. So put scripts in `js/`, styles in `css/`, and images in `assets/`; anything pasted inline or linked from another site will not load. The site has no third-party code, cookies, tracking or server, and booking details go only to the app the visitor chooses. For local preview use `python -m http.server 8000 --bind 127.0.0.1` so other devices on the network cannot read the folder.

## Content and attribution notes

Ranger Gaming is identified as a friend's channel/client project. The owner led major decisions; Deepak's described role is execution and channel operations. The channel lifetime metrics are explicitly labeled as lifetime figures and are not attributed solely to the 2023–2025 work period.

Research results are described as self-reported perceptions from a non-probability sample; the page does not claim sales impact or causal brand growth. The MA batch is shown as 2025–2027 per the user's confirmation.

The local `assets/certificates/` folder includes a private account-recovery document, which is excluded from the page and Git tracking. Never remove its ignore rule or publish that file. The source résumé is retained locally and ignored; only the public resume file is linked.

