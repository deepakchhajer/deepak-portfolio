# Deepak Chhajer — Professional Portfolio

A static, responsive professional portfolio built with semantic HTML5, CSS3 and vanilla JavaScript. It presents YouTube channel operations, social media management, content publishing and audience engagement, with a selected Ranger Gaming case study and verified academic work.

## Preview locally

From the project root, run:

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://localhost:8000](http://localhost:8000). Python 3 is sufficient; there is no build step or package installation.

## GitHub Pages

The site is designed for a repository root deployment: `index.html` is at the root and all public assets use relative paths. In **Settings → Pages**, select the branch and `/(root)`. No server-side code or build process is required. After changing a stylesheet or script, raise the number after `?v=` in `index.html`, so that visitors do not keep the old file.

## Sky and weather

The scene follows the visitor’s own clock and time zone: morning (5:00–9:30), day (9:30–16:30), evening (16:30–19:00) and night, when the campsite appears. The weather (clear, cloudy, windy or rain) is **made up, not a forecast**: rain has fixed hours on the visitor’s clock, 6–7 in the morning and, in South Asia’s rainy season (June to September), also 5–6 in the evening. The rest of the day is clear, windy or cloudy, chosen from the time zone and the date, and changes every three hours. Nothing is looked up and no location is requested. The rules are in `js/boot.js`. “Show rain” in the footer (`js/modules/rain-switch.js`) starts or stops the rain until the tab is closed.

The header, page, buttons, branches and footer change colour with it: blush in the morning, fresh green by day, amber in the evening, moonlit lavender at night. All of these colours are in `css/theme/palette.css`. A tap on the cartoon portrait makes it shine like the buttons and say good morning, afternoon, evening or night by the visitor’s own clock; more taps bring the next line (`js/modules/greeting.js`).

## Work that changes on every refresh

Each refresh puts six other thumbnails in front, another academic piece in the large frame, and the rest in a new order; nothing repeats until everything has had its turn (`js/modules/mix.js`). What was shown is remembered in the browser tab only.

- **New thumbnail:** put the picture in `assets/thumbnails/selected/` and a 720 by 405 copy with the same name in `assets/thumbnails/small/`, then add one line to `js/modules/thumbnails.js`.
- **New academic piece:** copy one `<li data-piece=…>` in `index.html` and give it its own name; colours of the mat around it are in `css/theme/projects.css`.

Visitors can switch the time of day with the buttons in the footer; “Auto” goes back to their own clock, and a choice lasts until the tab is closed (`js/modules/sky-switch.js`).

One small blue bird sits on a branch of the opening tree (`js/modules/bird.js`). It is a real mountain bluebird, cut out of the public domain photograph [Mountain bluebird (15138538662)](https://commons.wikimedia.org/wiki/File:Mountain_bluebird_(15138538662).jpg) by Yellowstone National Park (`assets/images/nature/bluebird-poses.webp`: the same bird with its own head turned to different angles). It blinks and looks about. Each click or tap brings something else: it is shy and hides its beak in its feathers, sings (`assets/audio/bird-song.mp3`, a short phrase of `birds.mp3`), combs its feathers, or shakes them and hops round. On phones the tree starts below the first screen, so the bird sits on a small branch above the headline (`perch.webp`).

To see any scene, add it to the address: `http://localhost:8000/?time=night&weather=rain`. `time` is `morning`, `day`, `evening` or `night`; `weather` is `clear`, `cloudy`, `windy` or `rain`.

## Project structure

- `index.html` — accessible homepage, navigation, portfolio sections, project gallery and links.
- `js/config.js` — **edit this** for booking days, times, length, email, or a Cal.com/Calendly link.
- `js/boot.js` — runs before first paint (switches animation on for everyone, and plays the intro once). `js/app.js` — starts each feature independently, and loads the moving scenery separately.
- `js/modules/` — one file per feature: navigation, contact (the “Contact me” panel: Gmail, email app or copy the address), gallery (thumbnails, filters and “show more”; the list is in thumbnails), projects (academic designs), mix (a new order on every refresh), viewer (full-size images), reveal, section-cuts, pointer-effects, sky (which time of day and weather it is), garden (the opening scene, drawn from back to front on one canvas, with its parts in tree, petals, camp, rest and bird), fire (the flames of the campsite), stars (the ones that twinkle), rain, wind (one wind for the whole page), boughs (branches at the page edges, and the leaves that fall from them), meadow (grass by the contact section), character (small cartoon head beside “Let’s connect” that looks at the pointer, drawn by character-head), greeting (what it says when it is clicked), cursor, music, ambience (sounds of wind and fire, made in the browser), recordings (real rain and birdsong; their on/off buttons are in the footer, and a rain button appears beside the music button while it rains: sound-switch), booking, footer (clock, large name), plus shared `dom.js` and the pure `booking-links.js`.
- `css/styles.css` — base structure. `css/motion.css` — animation. `css/theme/` — the look, loaded in order: foundation, hero, sections, contact, components, booking, nature (sakura artwork and cursor), sky (time of day and weather), meadow (portrait, greeting and grass), footer, projects (academic designs), palette (colours for each time of day).
- `assets/images/scene/` — original rendered hills and clouds made for this site. `assets/fonts/` — Mona Sans (SIL Open Font License, included).
- `assets/images/nature/` — original sakura tree, petals and page-edge branches made for this site: cherry blossom (morning), green leaves (day), maple (evening) and wisteria (night). `assets/images/cursor/` — the comment and like pointers, and the click reactions. `assets/audio/` — original music made for this site: for each time of day one tune for fair weather and one for clouds or rain (`TUNES` in `js/modules/music.js`; set `START_ON_FIRST_CLICK` to `false` there to keep music off until asked). `rain.mp3` and `birds.mp3` are real recordings, credit: **National Park Service** (public domain): [rain, Devils Postpile](https://www.nps.gov/subjects/sound/sounds-rain.htm) and [dawn chorus, Yellowstone](https://www.nps.gov/yell/learn/photosmultimedia/sounds-dawnchorus.htm), blended into loops for this site.
- `assets/images/sky/` — the hills at sunrise, sunset and night, the stars, the moon and the storm clouds. `assets/images/camp/` — the campsite at night: the van and the guitar player (24 frames), each once in moonlight and once in firelight. `assets/images/rest/` — by day, when it is dry, somebody sleeps in tall grass with daisies (`js/modules/rest.js`). All original, made for this site.
- `assets/images/character/` — the cartoon head by the contact section, made from Deepak’s own cartoon portrait: `still.webp` (shown first, and where WebGL is missing), `head.webp` (the head without its pupils, which are in the corner of the picture) and `eyes.webp` (the curves of the eyelids, and the skin of a closed lid).
- `assets/images/profile.webp` — optimized profile portrait used by the homepage.
- `assets/projects/previews/` — optimized WebP previews generated from supplied academic project artwork; `*-large.webp` files open in the viewer.
- `assets/certificates/previews/` — web copies of the four public certificates.
- `assets/images/social-preview.jpg` — the picture shown when the site link is shared. If the site address changes, update the canonical and `og:` links in `index.html`.
- `assets/thumbnails/selected/` — 62 selected Ranger Gaming thumbnails as optimized WebP images, with a manifest of the first 20. These open in the viewer; the grid loads the 720px copies in `assets/thumbnails/small/`.
- `assets/research/` — research paper and MediaCon 2026 presentation deck downloads.
- `assets/resume/public/Deepak Chhajer_Amity Resume Latest with pfp.pdf` - current public resume file supplied by the user. The download buttons use this exact file; `deepak-chhajer-resume.pdf` remains as a compatibility URL for previously cached pages.
- `assets/resume/` and `assets/certificates/` — supplied source documents. Keep private source files excluded from public deployment.
- `.gitignore` — excludes the original unredacted résumé and private account recovery-code file.

The toolkit cards use recognizable product marks stored in `assets/logos/` (sourced from Simple Icons, the vidIQ brand assets and, for Claude, the logo in Anthropic's own VS Code extension), so they do not depend on an outside host. YouTube Analytics uses the YouTube mark because the analytics area is part of YouTube Studio; a small chart detail distinguishes the card without presenting it as a separate official logo. The panel under the cards (`css/theme/claude.css`) shows three real jobs done with Claude: daily Discord posts, YouTube upload details and this website.

## Security

The page sets a strict Content Security Policy: only files from this site can run or load, inline scripts and inline styles are blocked, and Trusted Types blocks HTML injection. So put scripts in `js/`, styles in `css/`, and images in `assets/`; anything pasted inline or linked from another site will not load. The site has no third-party code, cookies, tracking or server, and booking details go only to the app the visitor chooses. For local preview use `python -m http.server 8000 --bind 127.0.0.1` so other devices on the network cannot read the folder.

## Content and attribution notes

Ranger Gaming is identified as a friend's channel/client project. The owner led major decisions; Deepak's described role is execution and channel operations. The channel lifetime metrics are explicitly labeled as lifetime figures and are not attributed solely to the 2023–2025 work period.

Research results are described as self-reported perceptions from a non-probability sample; the page does not claim sales impact or causal brand growth. The MA batch is shown as 2025–2027 per the user's confirmation.

The local `assets/certificates/` folder includes a private account-recovery document, which is excluded from the page and Git tracking. Never remove its ignore rule or publish that file. The source résumé is retained locally and ignored; only the public resume file is linked.

