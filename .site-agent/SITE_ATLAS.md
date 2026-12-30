# Tokyo in Film Site Atlas

The complete map of the site: every section, where each element of film is taught, practiced, and assessed, and how the site is built. Compiled from the repository on October 7, 2026. When a page and this file disagree, the page is the fact; update this file.

## 1. Site at a Glance

- **Live site:** https://tokyoinfilm.com/ (GitHub Pages from `origin/main`, `.nojekyll` at the root; `CNAME` holds `tokyoinfilm.com`, and https://chauesprinciple.github.io/Tokyo-in-Film/ redirects there).
- **What is live is `origin/main`, not this folder.** Several sessions work in this folder, and its working copy can be behind or ahead of what ships. An audit, review or map reads the site from `origin/main` after `git fetch` (`git show origin/main:<path>`, or a clean worktree), never from uncommitted files here. Recorded 2026-12-18, after a map was nearly built from a checkout 25 commits behind live.
- **Navigation (from `tools/partials/nav.html`):** Home, Documentary Project, Pre-Production, Production, Post-Production, Glossary, and a Filmmaking Tools dropdown (Shot List, Storyboard, Film Simulator at shotlist.tokyoinfilm.com). It replaced the Free Guides link on December 30, 2026; The Free Guides page is archived; the guide pages stay live. The logo dropdown also links to the Ancient Literature site.
- **Footer:** CC BY-SA 4.0, Tokyo in Film by Robert Ladd, originally adapted from *Moving Pictures: An Introduction to Cinema* by Russell Sharman.
- **Pages checked by `tools/check.py`:** 62.

### Page Types

| Type | Rule |
|---|---|
| Home and canon-list pages | `index.html`, `textbook.html`. Carry the 2026 film list. |
| Phase landings | `*/index.html`. Cards to the chapters. No prose claims. |
| Textbook chapters | Sharman-adapted teaching prose. May cite any film. |
| Phase guides | `*/guide.html`. In-class roles and Add Ons. Assignment rules apply (canon films only). |
| Journals | The three take-home journal assignments. Canon films only. |
| Scaffolds | Older single-assignment pages in `pre-production/`. Not live unless asked. |
| Capstone | `documentary-project.html`. |
| Utility | Glossary, Free Guides, maps. |
| Retired / redirect | Kept on disk, unlinked. Do not edit. |

## 2. Phase 1: Pre-Production (`pre-production/`, chapters 1.x)

| Ch. | Page | Type | Sections | Assessment |
|---|---|---|---|---|
| | `index.html` | Landing | Cards 1.1 to 1.6 | |
| 1.1 | `guide.html` | Phase guide | In-Class Assignments (Choose Your Role); Choose Your Add On | Roles + Add Ons |
| 1.2 | `how-to-watch.html` | Textbook | 1.2.1 What is Cinema?; 1.2.2 Cinematic Language; 1.2.3 Form, Content, and the Power of Cinema; 1.2.4 Explicit and Implicit Meaning | |
| 1.3 | `narrative.html` | Textbook | 1.3.1 The Screenplay (The Logline); 1.3.2 Narrative Structure (Structural Beats); 1.3.3 Compelling Characters (Protagonist vs Goal, The Anti-Hero); 1.3.4 Narration and Point of View (The Unreliable Narrator); 1.3.5 Theme and Narrative Intent; 1.3.6 Time: Story vs. Plot; 1.3.7 Genre (Japanese Genre Spotlights) | **Quiz 1** |
| 1.4 | `mise-en-scene.html` | Textbook | 1.4.1 Setting; 1.4.2 Character; 1.4.3 Lighting; 1.4.4 Composition | |
| 1.5 | `cinematography.html` | Textbook | The Director of Photography; Types of Shots; Going Deeper: The Lighting Ratio as an Emotional Dial; Going Deeper: How Much Room, And Where Not To Cut | **Quiz 2** |
| 1.6 | `juxtaposition.html` | Journal | Juxtaposition in Mise-en-Scène | **Journal 1** |

**In-class roles (1.1):** Script (Role: Writer, "Writing the Cinematic Beat"); Storyboard (Role: Storyboard Artist, "Visualizing a Movement-Driven Scene"); Shot List (Role: Script Supervisor, "Structuring a Scene Through Visual Logic"); Animatic (Role: Animator, "Timing the Visual Beat", advanced option).

**Add Ons (1.1):** Location Mini-Doc (12 sections; deliverable: a 1 to 3 minute location documentary). Pilgrimage Shots Location Plan (11 sections; deliverable: recreated film frame(s) at the real Tokyo location, with a Google Maps pin and a 300 to 400 word location analysis). Both are Google Forms.

**Scaffolds (not live):** `script.html` (1.1.1), `storyboard.html` (1.1.2), `animatic.html` (1.1.3), `shot-list.html` (1.1.4), `pilgrimage-shots.html` (1.1.5; Nikko and Kawagoe, still citing Kubi and Seven Samurai).

**Retired:** `catharsis.html` (old 1.6).

## 3. Phase 2: Production (`production/`, chapters 2.x)

| Ch. | Page | Type | Sections | Assessment |
|---|---|---|---|---|
| | `index.html` | Landing | Cards 2.1 to 2.5 | |
| 2.1 | `guide.html` | Phase guide | In-Class Assignments (Choose Your Role); Choose Your Add On | Roles + Add Ons |
| 2.2 | `mise-en-scene.html` | Textbook | 2.2.1 Setting; 2.2.2 Character (From the Stage to the Screen; Classical, Naturalistic, and Method Acting; The Art of Voice Acting in Japanese Animation; Acting for the Camera; Movie Stars and "Character" Actors; I am Ready for My Close-Up; A Collaborative Medium); 2.2.3 Lighting; 2.2.4 Composition; 2.2.5 Cinematic Style | |
| 2.3 | `cinematography.html` | Textbook | 2.3.1 Camera Angles and Their Meanings; 2.3.2 Lenses and Perspective (Going Deeper: focal length); 2.3.3 Depth of Field and Focus (Tripod and Handheld; Steadicams); 2.3.4 Shutter Speed and Motion Blur (Two Different 180-Degree Rules; Going Deeper: The Exposure Triangle); 2.3.5 Speed of Motion (Overcranking) | **Quiz 3** |
| 2.4 | `sound-design.html` | Textbook | 2.4.1 Production Sound | **Quiz 4** |
| 2.5 | `composition.html` | Journal | Cinematic Composition and Visual Grammar | **Journal 2** |

**In-class roles (2.1):** Stock Footage (Role: Cinematographer; recreate movement-based or atmospheric scenes at real Tokyo locations for the stock library); Railways (Role: Camera Operator; railway B-roll from one designated vantage point); Choreography (Role: Director; Option A Slice-of-Life Visual Poetry, Option B Action-Based Movement); Miniatures (Role: Production Designer; "Miniatures in Motion", Option A Monumental Stillness, Option B Action in Miniature).

**Add Ons (2.1):** Geometry Worksheet (9 sections; deliverable: a blocked dialogue scene using geometric staging). Location Sound Log (8 sections; deliverable: 2 to 3 catalogued audio clips for the Infinite Game archive). Both are Google Forms.

**Retired:** `visual-foreshadowing.html` (old 2.5).

## 4. Phase 3: Post-Production (`post-production/`, chapters 3.x)

| Ch. | Page | Type | Sections | Assessment |
|---|---|---|---|---|
| | `index.html` | Landing | Cards 3.1 to 3.5 | |
| 3.1 | `guide.html` | Phase guide | In-Class Assignments (Choose Your Role); Choose Your Add On | Roles + Add Ons |
| 3.2 | `sound-design.html` | Textbook | 3.2.1 Sound Editing; 3.2.2 Mixing; 3.2.3 Music | **Quiz 5** |
| 3.3 | `editing-and-animation.html` | Textbook | 3.3.1 The Kuleshov Effect; 3.3.2 Eisenstein and Montage; 3.3.3 Editing Space and Time; 3.3.4 Continuity Editing (Cutting on Action, Match Cuts, Screen Direction, Master Shot and Coverage, Parallel Editing); 3.3.5 How Editors Decide: Murch's Six Criteria; 3.3.6 Discontinuity Editing | |
| 3.4 | `animated-films.html` | Textbook | 3.4.1 A Brief History (Persistence of Vision, Frame Rate); 3.4.2 Japanese Animation (3.4.2.1 Voice Production and Localization); 3.4.3 Special Effects in Film Production; 3.4.4 Techniques and Tools (Chroma Keying, Miniatures and Models); 3.4.5 History of Special Effects (Stop Motion, CGI) | **Quiz 6** |
| 3.5 | `audiovisual-juxtaposition.html` | Journal | Audiovisual Juxtaposition | **Journal 3** |

**In-class roles (3.1):** Genre Emulation (Role: Editor, "Match the Mood of a Studied Film"); Tone Flip (Role: Sound Designer, "Recut the Mood"); Visual + Rhythm Remix (Role: Colorist, "Edit Like a Music Video", 3 to 5 archive shots); Deconstruct (Role: VFX Artist, "Postmodern Kaiju Scene"). All four work from the shared class footage archive.

**Add Ons (3.1):** Favorite Place (6 sections; deliverable: a short documentary fragment, video not essay). Tokyo Reel (8 sections; deliverable: a 30 to 60 second vertical reel posted to #tokyoinfilm). Both are Google Forms.

**Retired:** `rhythm-of-process.html` (old 3.5).

## 5. The Elements of Film Across the Three Phases

Where each element is taught (T), practiced (P), and assessed (A).

**Narrative and the script**
- T: 1.2 How to Watch a Movie; 1.3 The Script and Genre (screenplay, logline, structure, character, point of view, theme, story vs. plot, genre).
- P: 1.1 Script role (Writer); 1.1 Animatic role; guides: Rewriting the Scene for Location, Tailor Your Film to Your Resources, Three-Act Three-Shot, Short Film Craft Guide, Process for Creating a Short Film, Fight Scene Structure, Action Units.
- A: Quiz 1.

**Mise-en-scène (setting, character, lighting, composition)**
- T: 1.4 (planning view); 2.2 (on-set view, adds 2.2.5 Cinematic Style).
- P: 1.1 Storyboard role; 2.1 Miniatures role; 2.1 Geometry Worksheet Add On.
- A: Quiz 2 (with 1.5), Quiz 3 (with 2.3); Journal 1 Juxtaposition in Mise-en-Scène.

**Acting and performance**
- T: 2.2.2 Character (acting schools, voice acting in Japanese animation, acting for the camera, close-ups); 3.4.2.1 Voice Production and Localization.
- P: 2.1 Choreography role; 2.1 Geometry Worksheet; guides: Fight Scene Structure, Action Units, Motivated Camera Movement.
- A: Quiz 3.

**Cinematography**
- T: 1.5 (the DP, types of shots, lighting ratio, headroom and cutting points); 2.3 (angles, lenses, depth of field, camera support, shutter and motion blur, exposure triangle, speed of motion).
- P: 1.1 Shot List role; 2.1 Stock Footage, Railways, Choreography roles; guides: Tokyo Three-Shot, Motivated Camera Movement, Shoot-Day Checklist, Phone Filming Setup; Documentary Shot-Match Sheets.
- A: Quiz 2, Quiz 3, Quiz 4 ("Sound and Camera Technique").

**Composition and visual grammar**
- T: 1.4.4 and 2.2.4 Composition; 1.5 Going Deeper (room and cutting points).
- P: Documentary Shot-Match Sheets (thirds, leading lines, headroom and looking room, planes of depth, camera height, focal length, light).
- A: Journal 2 Cinematic Composition and Visual Grammar.

**Lighting**
- T: 1.4.3 Lighting; 1.5 Going Deeper: The Lighting Ratio; 2.2.3 Lighting.
- P: Documentary Shot-Match Sheets (light direction or time of day).
- A: Quiz 2, Quiz 3.

**Sound**
- T: 2.4.1 Production Sound; 3.2.1 Sound Editing, 3.2.2 Mixing, 3.2.3 Music.
- P: 2.1 Location Sound Log Add On; 3.1 Tone Flip role; Documentary audio discipline (room tone everywhere).
- A: Quiz 4, Quiz 5; Journal 3 Audiovisual Juxtaposition.

**Editing**
- T: 3.3 Editing (Kuleshov through Murch and discontinuity); Documentary Project "The Basics of Editing".
- P: 3.1 Genre Emulation, Tone Flip, Visual + Rhythm Remix roles; 3.1 Tokyo Reel and Favorite Place Add Ons; Documentary two-cut requirement.
- A: Quiz 6; Documentary editing craft (25%).

**Animation, effects, and color**
- T: 3.4 Animated Films (history, Japanese animation, special effects, techniques, history of effects).
- P: 3.1 Deconstruct role (Kaiju VFX); 3.1 Visual + Rhythm Remix (Colorist); 2.1 Miniatures role; Practical Effects Guide.
- A: Quiz 6.

## 6. Quizzes

All six are Google Forms, linked from a "Check Your Understanding" box at the end of a textbook chapter. The May 2026 schedule in `QUIZZES.md` set each quiz at 10 questions, 3 points each, 30 points, 180 total. Question bank and method: `QUIZZES.md`, `MCQ_BANK.md`, `MCQ_PLAN.md` (untracked working files).

| Quiz | Title | Page (end of) | Coverage |
|---|---|---|---|
| 1 | Narrative, Script, and Genre | 1.3 `pre-production/narrative.html` | Pre-production narrative readings |
| 2 | Mise-en-Scène and Cinematography Fundamentals | 1.5 `pre-production/cinematography.html` | 1.4 and 1.5 |
| 3 | Production: Mise-en-Scène and Cinematography On Set | 2.3 `production/cinematography.html` | 2.2 and 2.3 |
| 4 | Production: Sound and Camera Technique | 2.4 `production/sound-design.html` | 2.4 and 2.3 continued |
| 5 | Post-Production: Sound Design, Mixing, and Score | 3.2 `post-production/sound-design.html` | 3.2 |
| 6 | Post-Production: Editing and Animated Films | 3.4 `post-production/animated-films.html` | 3.3 and 3.4 |

## 7. Journals

Each journal page has the same structure: Purpose; The Concept; Films to Choose From; Prompts (three); Textbook Contribution; Deliverables; How to Write This Journal (The Core Rule, MLA Timestamps, Accuracy, Minimums); Evaluation Criteria.

| # | Page | Films to Choose From | Prompts |
|---|---|---|---|
| 1 | 1.6 Juxtaposition in Mise-en-Scène | Rental Family; Outrage; Tampopo; Rashomon | The Visual Collision; The Unspoken Information; Production Application |
| 2 | 2.5 Cinematic Composition and Visual Grammar | Exit 8; Bullet Train; Ringu; Your Name | Composition Breakdown; Directing the Eye & Subtext; Mobile Production Strategy |
| 3 | 3.5 Audiovisual Juxtaposition | Chainsaw Man: Reze Arc; Your Name; Jiro Dreams of Sushi; Rurouni Kenshin: The Beginning | The Sonic Collision; The Third Meaning; Post-Production Application |

Shared standard: 500+ words; one approved film (an unapproved film is a zero); no outside sources; exact single-moment timestamps in (HH:MM:SS); Works Cited in MLA 9. Evaluation: Content 25, Structure 25, Voice and Mechanics 25, Documentation 5 (80 points).

## 8. The Documentary Project (`documentary-project.html`)

- **Subject:** one of two strands, A Place You Love or A Craft You Discovered. Both end in the same deliverables.
- **Teams:** groups of 3.
- **Shot recreations:** at least 7 from the 2026 film list, re-staged at real Tokyo locations: at least 2 establishing and 2 B-roll (cut-ins or cutaways), the other 3 from either category. Each has a one-page Shot-Match Sheet (original frame, title, timestamp; matching frame; composition analysis; one sentence on each shot's job).
- **Where to Steal From:** Ramen Heads, Jiro Dreams of Sushi, Tampopo, Exit 8, Your Name, Jujutsu Kaisen, 13 Assassins, Rurouni Kenshin: The Beginning, Rental Family, Outrage, Ringu.
- **Stages:** I. Pre-Production (group formation, greenlight pitch to the instructor, flagged shot list, interview questions). II. Production (10x footage to runtime, room tone everywhere, audio discipline). III. Post-Production (the (00:03:00) cut first, then the (00:01:30) cut from the same footage pool).
- **The Basics of Editing** (on this page): project setup, J and L cuts, jump cuts, cutaways, parallel editing, transitions, color and lighting continuity, audio levels, things to watch out for, free software (CapCut, DaVinci Resolve, ClipChamp).
- **Evaluation:** Shot-Match Sheets and recreation craft 30%; editing craft 25%; documentary voice 20%; process 15%; reflection 10%.
- **Submit:** both cuts (MP4), 7+ Shot-Match Sheets, pre-production pack, dailies and B-roll, self-evaluation naming the editing techniques used.
- **Collaborative requirement:** at least two hours assisting another group, with proof.
- **Extra credit:** behind-the-scenes reel.
- No deadlines are published on the page.

## 9. Free Guides ("Filmmakers Toolkit", archived December 30, 2026)

The page is kept at `archive/free-guides-original.html`; `free-guides.html` forwards to Home. The guides it listed stay live at their own addresses, without a page that lists them.

Linked cards: Rewriting the Scene for Location; Tailor Your Film to Your Resources; Tokyo Three-Shot; Three-Act Three-Shot Guide; Fight Scene Structure; Action Units; Location Exploration Guide; Shoot-Day Checklist; Motivated Camera Movement; Short Form Video Guide (`local-business-commercial-guide`); How to Shoot & Edit Commercials; Practical Effects Guide; Short Film Craft Guide; Process for Creating a Short Film; plus the three journals.

Also in `guides/` but not linked from any page: `three-shot-car-wash-example.html`, `phone-filming-setup.html`, the three new field sheets (`field-sheet-crossings.html`, `field-sheet-temples.html`, `field-sheet-trains.html`, untracked), and the three Pilgrimage Shots field sheets (`field-sheet-pilgrimage-your-name.html` 04, `field-sheet-pilgrimage-jujutsu-kaisen.html` 05, `field-sheet-pilgrimage-chainsaw-man.html` 06, untracked).

## 10. Glossary

`glossary.html` renders 219 terms from `js/glossary-data.json`. `js/glossary.js` also wraps matching terms in tooltips on most chapter, guide, and journal pages.

## 11. Film List and Filmography

- **2026 list (16):** 13 Assassins; Akira; Bullet Train; Chainsaw Man: Reze Arc; Exit 8; Initial D; Jiro Dreams of Sushi; Ringu; Jujutsu Kaisen; Outrage; Ramen Heads; Rashomon; Rental Family; Rurouni Kenshin: Final Chapter Part II - The Beginning; Tampopo; Your Name.
- **Three sync points:** `index.html` slides; `index.html` `filmData` (logline, IMDb, "Referenced In" pages, Tokyo locations, map link, shown in the film modal); `textbook.html` slides.
- **Course filmography:** 29 films and series studied since 2023, in a collapsible list on `index.html` and `textbook.html`.
- **Reference files:** `.site-agent/reference/` holds checked facts for films on the list, with claims already corrected and claims still unverified. `ringu-jhorror.md` covers *Ringu*, its remakes, and the J-horror boom (checked October 28, 2026). Read the matching file before writing or checking anything about that film.

## 12. Maps

**Home page, "Tokyo Maps" section (two tabs):**
- Class Map: Google My Maps embed, with an emoji key. Kept on purpose so students can get directions.
- Anime Maps: `anime-map.html` loaded on demand in an iframe.

**`anime-map.html`** is a custom SVG map engine (no map library): Esri basemap tiles, 23-ward GeoJSON, subway lines, clustering, search, and deep links (`?anime=&ward=&poi=`). Datasets:

| Key | Title | Wards | Points |
|---|---|---|---|
| `class_locations` | Class Locations (generated by `build-class-map-data.js` from `parsed_pois_with_desc.json`) | 0 | 198 |
| `jjk` | Jujutsu Kaisen | 4 | 20 |
| `chainsaw_man` | Chainsaw Man | 5 | 14 |
| `tokyo_ghoul` | Tokyo Ghoul | 23 | 10 |
| `shinkai` | Suzume × Your Name | 7 | 10 |

**Standalone map pages** (no shared nav; each has its own script and JSON):

| Page | Script / data | Contents |
|---|---|---|
| `ramen-map.html` | `js/ramen-map.js`, `assets/ramen-map-data.json` | The 12 Bowl Ramen Challenge, 13 shops |
| `tokyo-after-dark.html` | `js/tokyo-after-dark.js`, `assets/tokyo-after-dark.json` | 24 bars |
| `koenji-walk.html` | `js/koenji-walk.js`, `assets/koenji-walk-data.json`, `koenji-streets.json` | Koenji B-Side walk, 36 spots, 7 sections |
| `otaku-japan.html` | `js/otaku-japan.js`, `assets/otaku-japan-data.json` | 160 spots, 33 beats, 17 legs (Tea, Cafes and Kawaii added October 21, 2026) |
| `bars-map.html` | | Redirect to Tokyo After Dark |

These four link to each other but not from the course pages, on purpose. `otaku-japan.html` has no incoming links.

## 13. Website Style

**Theme tokens (`style.css` `:root`):** background #050505; text #e0e0e0; neon pink #ff007f; neon cyan #00f3ff; dark blue #0a0a23; card background rgba(255,255,255,0.03); border rgba(255,255,255,0.1); radius 8px. A faint seigaiha wave pattern sits behind every page.

**Type (locked):** h1 SDGlitch, uppercase, cyan glow; h2 Cinzel with a pink underline; h3 to h6 Inter 600; body Inter.

**Page skeleton (chapter):** `build:head` region, then `build:nav`, then `<main class="container">` with `<span class="toc-number">`, `<h1>`, and `<div class="textbook-content">` holding the numbered `<h2>` sections, then the quiz box where present, then `build:footer` and the scripts (`glossary.js`, `mobile-nav.js`, `youtube-facade.js`).

**Recurring components:** chapter banner video; LibreTexts video widgets (`mt-video-widget`) and lazy YouTube facades; `box-example`, `box-exercise`, `principle-box`, `example-box`; student quotes in blockquotes; `quiz-cta`; `assign-tabs` and `assign-panel` (phase guide roles); `guide-header`, `download-section`, `step-row` (worksheets); `film-slide` slider and `film-modal` (home); `.sheet` (printable field sheets).

**Code conventions:** static HTML with no framework. GSAP, ScrollTrigger, and Lenis from jsDelivr on the home page. Older scripts are ES5-style wrapped functions; the map engines are strict-mode modern JavaScript with explanatory comments. Cache busting is a content hash written by `tools/build.py`. HTML is UTF-8 without BOM.

**Build tools:** `python tools/build.py` (regenerate shared regions and hashes); `python tools/build.py --check`; `python tools/check.py` (freshness, regions, local links, mojibake, UTF-8).

## 14. Other Root Pages

- `index.html`: Home (hero video, Filming a Scene, The Infinite Game: Tokyo Stock Footage Project, Local Partners, Course Modules, Tokyo Maps, 2026 Film List, filmography).
- `textbook.html`: near-duplicate of the home page sections, with a cover image and the class map.
- `scene-project.html`, `your-documentary.html`: redirect stubs to the Documentary Project.
- `contact-form-embedded.html`: unlinked scaffold.

## 15. Open Issues Found While Compiling This Atlas

1. `anime-map.html` still has a Class Locations tab (198 points from the March 2026 export of the Google map), left over from before the August 30, 2026 separation. The caption under the Anime Maps tab on the home page lists only the four anime datasets.
2. `.devin/SITE_MAP.md` is out of date in places: it says assignment pages still cite the old list (the journals do not), lists the post-production roles under their older names, and lists an Editing Basics guide on Free Guides that is not there.
3. `.devin/AGENT.md` and `guides/AGENTS.md` point to `.windsurf/`, which does not exist in this repository. `VOICE.md` section 8 still gives `style.css?v=22`.

## 16. Intentional, Do Not Change

- The phase guides and scaffold pages still name films from earlier years. Those assignments have not been rewritten for the 2026 list yet; Robert Ladd will rewrite them. Do not swap films on them unless asked.
- The home page Class Map is the Google My Maps embed on purpose, so students can get directions (decided August 30, 2026: class map is the Google embed, anime maps are `anime-map.html`). Do not replace it.
- Quotations (film lines, interviews, critics, students) are never reworded. An old contraction-expansion script altered some; restore only from the source.
- All footage for the class is shot in landscape. The Tokyo Reel is the one vertical deliverable, reframed to 9:16 in the edit for social media; it is not B-roll or a filming format.
- The site's address is chauesprinciple.github.io/Tokyo-in-Film. tokyoinfilm.com is not his domain.
- Do not state how a production was lit, recorded, or mixed (lighting ratios, binaural tracks, mic technique) without a source. Describe how the image looks or the track sounds instead.
- Tokyo Ghoul English dub: Austin Tindle voices Kaneki (not Bryce Papenbrook).
- Lens ranges site-wide: wide angle below 35mm, normal 50mm, telephoto above 70mm.
- Textbook chapters cite films studied in earlier years. That is correct; the course studied them.
- The standalone maps (ramen, Tokyo After Dark, Koenji, Otaku Japan) and the unlinked guides are unlinked from the course pages on purpose. Do not add links to them.
- The three field sheets in `guides/` are in progress. Edit them only when asked. Each prints as one double-sided Letter sheet at 12 pt minimum (decided October 11, 2026, replacing the four-page version): the front has an inline SVG map of central Tokyo (ward boundaries from `assets/tokyo-wards.geojson`) with the four locations numbered at approximate positions, the location notes, settings, and rules; the back has the nine shots with chapter references, the audio pass, the recreation option, where the footage goes, and the shot log. No lens or focal-length instructions: students shoot on phones or whatever camera they have. In the student version, each location carries directions from the program's lodging (the train directions are the ones on the Railways page; the others are the direct Metro or JR route). The map is a real basemap: Esri Canvas Light Gray tiles (the same tile service as `anime-map.html`) loaded live into the inline SVG, every Metro and Toei line from `assets/tokyo-subway.json` drawn by `assets/field-sheet-lines.svg` (one shared file, Web Mercator at zoom 14, the same projection as the tiles), and the JR Yamanote and Keihin-Tohoku lines as station-to-station polylines (no JR geometry is in the repository; the caption says so). Ward outlines sit underneath as the offline fallback. The sheet needs a network connection to show the tiles when printed.
- The Pilgrimage Shots field sheets (04 to 06, October 11, 2026) use the same two-page template: each uses the same central Tokyo map view as sheets 1 to 3 (decided October 11, 2026: he wants every location, the hostel, and Tokyo Tower visible at one scale; pins that sit close together are spread apart with a short leader line to the true spot), locations taken from the anime map data and confirmed against published pilgrimage guides, a back side built from the Pilgrimage Shots Location Plan form's own sections (anchor list, side-by-side or postcard overlay, support shots A to C, timing and crowd backups), and a log with one row per location. JR lines on all field sheet maps are real OpenStreetMap geometry (relations 1972920, 5195691, 3351488) projected per map view; the map code can still draw edge arrows for places outside a zoomed view, but no current sheet uses a zoomed view. The form itself is titled "Pilgrimage Stills" and lists neither Jujutsu Kaisen nor Chainsaw Man as choices; students pick Other.
- Field sheets come in two versions (decided October 11, 2026). The public version in `guides/` shows no hostel and gives each location's nearest station and exit. The student version in `guides/student/` adds the lodging marker and routes from it; that folder is in `.gitignore` and must never be committed, because only students may know where the hostel is. Both are generated from the same source; a content change is made once and both are rebuilt.
- Trains field sheet has five locations: the four from the Railways page plus the Tokyo Station Shinkansen platforms (JR platform ticket, 150 yen, 2 hours). Hokutopia's free 17F lobby by Oji Station is the rain backup for Asukayama.
- Ramen field sheet 07 (`guides/field-sheet-ramen.html`, October 16, 2026) uses the same two-page template for the 12 Bowl Ramen Challenge on `ramen-map.html`. It has its own wider map view (lng 139.560 to 139.815, lat 35.538 to 35.748) so all 13 shops fit, Komae to Zoshiki, with real track for JR Yamanote, JR Keihin-Tohoku, Keikyu Main, Odakyu Odawara and Keio Inokashira, and only the Ginza, Hibiya and Oedo subway lines (`assets/field-sheet-lines-ramen.svg`). Shops, coordinates, stations and restrictions come from `assets/ramen-map-data.json`. The back has nine shots in the usual A to D groups, with C built on the Tampopo opening lesson (whole bowl, stroke, pork, lift) and D on the Ramen Heads repetition (the chef's hands, the finish); shots 4 to 7 are shot the same way at every shop so the bowls cut together. Filming inside needs the shop's yes. The back link goes to the ramen map, and the sheet stays unlinked like the map. Built by `~/fs_ramen.py public|student` on his machine.
- Everyday field sheet 08 (`guides/field-sheet-everyday.html`, October 30, 2026) is B-roll of ordinary days on the same two-page template. Shots must show something that moves or changes on its own while the camera rolls, with nobody performing for the camera: no still objects (manhole covers), no staged action (a bicycle passing on cue), nothing that belongs to the trains sheet. Students choose the shots that fit the place and the time of day; the log rows are blank. The map (lng 139.742 to 139.787, lat 35.703 to 35.738) shows eleven suggested places north and west of Ueno: Ameyoko, Shinobazu Pond, Ueno Park, Yanaka Cemetery, Yanaka Ginza, Yuyake Dandan, Sansakizaka (the temple street from Yanaka down to Sendagi), Hebimichi, and three he chose himself: the University of Tokyo ginkgo avenue, Sanshiro Pond, and the large weeping cherry at Rikugien. He rejected the first draft's wording as AI-sounding fragments (October 30, 2026); the sheet's text is written in plain full sentences. Student routes start at Yushima Station (1 min from the hostel) or JR Okachimachi (5 min), per the hostel's own access page. Built by `~/fs_everyday.py public|student` on his machine.
- Landmarks field sheet 09 (`guides/field-sheet-landmarks.html`, October 30, 2026) covers nine landmark viewpoints on the same two-page template: Zojoji (Tokyo Tower behind the gate), Tokyo Tower, Gyoko-dori and Tokyo Station, Nijubashi, Wako in Ginza, Odaiba Seaside Park (Rainbow Bridge), Ryogoku Kokugikan, Azumabashi and Jukkenbashi (Skytree). The back lists stills, tilts, pans, time-of-day shots and two seasonal shots; the pan rule (at least 7 seconds per frame width) is from RED's panning guidance. Facts checked: Tokyo Tower main deck hours, fee and tripod rule, lighting from sunset to midnight; Skytree lighting on about 16:30 in winter and 19:00 in summer, off at midnight; the Wako chime starts at 59:15; Tokyo sumo tournaments in January, May and September (2027: Jan 10-24, May 9-23, Sep 12-26), none in March; Nijubashi bridges closed to the public; Odaiba tripod shoots need permission; drones banned in Tokyo's parks. Map view lng 139.728 to 139.830, lat 35.627 to 35.720. Built by `~/fs_landmarks.py public|student` on his machine.
- Facts checked October 11, 2026 against official or primary pages: Hie Shrine 6:00 to 17:00 (hiejinja.net); Nezu Shrine access 5 min from Nezu, Sendagi, Todaimae and its photo rules (nedujinja.or.jp); Senso-ji main hall 6:00 to 17:00, from 6:30 Oct to Mar (senso-ji.jp); KITTE Garden 11:00 to 23:00, 22:00 weekends and holidays, may close for weather (jp-kitte.jp); National Art Center hours, closed Tuesdays, Roppongi Exit 4a 5 min, Nogizaka Exit 6 direct (nact.jp); Hokutopia 17F 8:30 to 22:00 free, no tripods; JR platform ticket 150 yen adult, 2 hours; Shimogoinden about 2,500 trains a day; Your Name scenes (Shinanomachi footbridge, Yotsuya Akasaka entrance, Shintoshin footbridge by the Sompo Japan building, parallel trains near Yoyogi) from tokyofox.net and mipon.org.
- Otaku Japan (October 21, 2026, his instruction to fix all errors and fill all gaps): film pins stay on the route map only where a published pilgrimage guide ties the scene to the place. Eighteen Chainsaw Man, Jujutsu Kaisen and Tokyo Ghoul pins with no such source were removed from `otaku-japan-data.json` but remain on `anime-map.html` with corrected text that says no guide places the scene there. Natsuge Museum (closed 2019, successor closed 2025), the Gundam Base Yokohama satellite (closed March 2024) and J-Pop Cafe Shibuya (closed) were removed. New stops come from his Google Maps pins (Takeout of January 26, 2026). Rainbow Bridge has no Weathering with You scene. Hotel Gajoen and Asukayama Park were left off: the Spirited Away link is a fan claim and the park has no bus.
- Not confirmed by any outside source (his map data only): Kukyo Hall as a Culling Game location; Tokyo Tower in the Reze Arc sky battle. The Trois Bagues Vertes cafe resemblance is a fan claim, not official.
- The Documentary Project is no longer tied to a specific film and no longer asks for scene recreations (his instruction, October 11, 2026). Recreating a frame belongs to the Pilgrimage Shots Location Plan add-on, which students may choose or not. `documentary-project.html` and section 8 of this file still describe the 7 shot recreations and Shot-Match Sheets; he has not asked for that page to be rewritten yet, so do not change it unasked, and do not write new material that ties the Documentary Project to film recreations. The top label names the in-class role each sheet supports (Railways, Stock Footage), not an Add On.
- `tools/build.py` rewrites the `?v=` cache hash on every page, retired pages included, whenever CSS or JS changes. That one line is a build change, not an edit to a retired page (decided October 7, 2026); `manager.py validate` ignores it. Any other change to a retired page still needs his instruction.
- Working-copy HTML and CSS files use Windows line endings (CRLF) while the repository stores Unix endings (LF). Git for Windows converts on commit, so this is normal. Keep each file's existing endings; read diffs with `git -c core.autocrlf=true diff` when working outside Windows.
- `index.html` and `textbook.html` duplicate the modules and film list on purpose.
- Em dashes inside original Sharman prose, and as separators in map labels, stay.
- Sharman cross-references to his book's chapters ("Chapter One", "Chapter Two", "Chapter Three") do not match this site. They were removed or pointed to the site's own chapter on October 17, 2026; do not reintroduce them. Captions that point to an image or clip must have that image or clip on the page.
- The Infinite Game box on `index.html` and `textbook.html` explains the project only: students add footage and location audio to the shared archive in Production, edit from it in Post-Production, and what they add stays for current and future projects. No price, purchase, donation, or funding language (his instruction, October 29, 2026). The `.infinite-game-price` rule in `style.css` is unused since then.
- The phone-width rule on `.textbook-content` and `.container` uses `overflow-x: clip` (after a `hidden` fallback). `hidden` made those blocks separate vertical scroll boxes and broke touch scrolling on the home page (fixed October 29, 2026). Do not change it back to `hidden` alone.
- Tokyo After Dark header banner: the whiskey-glass still shows behind the title and lede at every width, above the drive-in clip; the clip plays behind the masthead and the epigraph (his decision, November 2, 2026, replacing the earlier desktop layout where the clip covered the still).
