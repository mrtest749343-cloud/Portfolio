# content/: everything you edit lives here

Text fields accept a plain string (same in EN and FR) or `{ en: "...", fr: "..." }`. A missing `fr` falls back to `en`.
`profiles: [creative, engineering]` says which version shows an entry: `creative` = `/`, `engineering` = `/engineering/`.
A wrong field stops `npm run build` and names the file. A section with no entries is hidden.

| File / folder | What |
|---|---|
| `profile.yaml` | name, contact, links, languages, qualities, interests, title/tagline/about of each version, 3D scene |
| `theme.yaml` | colors (#RRGGBB) used by the CSS and the 3D, fonts, optional colors for /engineering |
| `ui.yaml` | interface labels (menu, buttons) |
| `services/*.yaml` | one file per skill/service; `order` sorts them |
| `experience/*.yaml` | one file per job/training; `start`/`end` as `YYYY-MM`, no `end` = "Present" |
| `projects/<slug>/project.yaml` | one folder per project; the folder name is the URL (`/projects/<slug>/`). Put images next to it: `cover: ./cover.jpg`, `gallery: [./1.jpg]`. `body` = long text, blank line = new paragraph |
| `testimonials/*.yaml` | see `_example.yaml.txt`; empty folder = section hidden |
| `media/` | profile photo (`photo: ./media/photo.jpg` in profile.yaml) |

Add a project: copy a folder in `projects/`, rename it, edit `project.yaml`, add images.
