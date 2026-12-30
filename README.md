# Deepak Chhajer — Professional Portfolio

A static, responsive professional portfolio built with semantic HTML5, CSS3 and vanilla JavaScript. It presents YouTube channel operations, social media management, content publishing and audience engagement, with a selected Ranger Gaming case study and verified academic work.

## Preview locally

From the project root, run:

```bash
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000). Python 3 is sufficient; there is no build step or package installation.

## GitHub Pages

The site is designed for a repository root deployment: `index.html` is at the root and all public assets use relative paths. In **Settings → Pages**, select the branch and `/(root)`. No server-side code or build process is required.

## Project structure

- `index.html` — accessible homepage, navigation, portfolio sections, project gallery and links.
- `css/styles.css` — responsive editorial layout, CSS 3D hero artwork, animations, pointer glow, progress indicator, 3D skill tiles using brand logos (Simple Icons CDN and vidIQ brand assets), gallery, lightbox, and reduced-motion support. The skill tiles keep a text fallback if a logo host is unavailable.
- `js/main.js` — mobile navigation, reveal transitions, pointer-responsive hero and tool-card tilt, scroll progress, active navigation, filters and keyboard-operable lightbox.
- `assets/images/profile.webp` — optimized profile portrait used by the homepage.
- `assets/projects/previews/` — optimized WebP previews generated from supplied academic project artwork.
- `assets/thumbnails/selected/` — 20 selected Ranger Gaming thumbnail copies, optimized WebP gallery images and selection manifest.
- `assets/research/` — research paper and MediaCon 2026 presentation deck downloads.
- `assets/resume/public/Deepak Chhajer_Amity Resume Latest with pfp.pdf` - current public resume file supplied by the user. The download buttons use this exact file; `deepak-chhajer-resume.pdf` remains as a compatibility URL for previously cached pages.
- `assets/resume/` and `assets/certificates/` — supplied source documents. Keep private source files excluded from public deployment.
- `.gitignore` — excludes the original unredacted résumé and private account recovery-code file.

The toolkit cards use recognizable product marks from the Simple Icons CDN and the vidIQ brand asset host. YouTube Analytics uses the YouTube mark because the analytics area is part of YouTube Studio; a small chart detail distinguishes the card without presenting it as a separate official logo.

## Content and attribution notes

Ranger Gaming is identified as a friend's channel/client project. The owner led major decisions; Deepak's described role is execution and channel operations. The channel lifetime metrics are explicitly labeled as lifetime figures and are not attributed solely to the 2023–2025 work period.

Research results are described as self-reported perceptions from a non-probability sample; the page does not claim sales impact or causal brand growth. The MA batch year is shown as 2025 per the user's confirmation.

The local `assets/certificates/` folder includes a private account-recovery document, which is excluded from the page and Git tracking. Never remove its ignore rule or publish that file. The source résumé is retained locally and ignored; only the public resume file is linked.

