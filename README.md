# Habits Dark: a Trilium theme

A modern dark theme for [Trilium Notes](https://github.com/TriliumNext/Trilium) that matches the look of my habit app (habit.mkalmutzke.com): warm charcoal surfaces, an amber accent, teal links, Space Grotesk titles, Archivo body text and IBM Plex Mono labels.

![Habits Dark: a text note](screenshots/note.png)

| Options → Appearance | Jump to note | Note tree (2×) |
| --- | --- | --- |
| ![Options](screenshots/options.png) | ![Dialog](screenshots/dialog.png) | ![Note tree with hierarchy guides](screenshots/tree.png) |

![Breadcrumb bar at the top of the note (2×)](screenshots/breadcrumbs.png)

## How it is built

The theme follows Trilium's own [theme development guide](https://github.com/TriliumNext/Trilium/tree/HEAD/docs/User%20Guide/User%20Guide/Theme%20development):

- **A CSS code note with `#appTheme="Habits Dark"`**, which is what makes it show up under *Options → Appearance → Theme*.
- **`#appThemeBase=next-dark`.** The theme is built on top of the TriliumNext ("Modern") dark theme. It mostly re-maps that theme's CSS variables, so new Trilium versions keep working, and only adds a few small rules of its own.
- **`--theme-style: dark`**, so Electron, Mermaid and Dark Reader all treat it as a dark theme.
- **Fonts from Trilium itself.** Each font is a file note labelled `#customResourceProvider=fonts/habits/<file>`, and the CSS loads it from `../../../custom/fonts/habits/<file>`. That path also works when Trilium runs under a sub-path. Without the font notes, the theme falls back to system fonts.

### Design tokens (shared with the habit app)

| Token | Value | Used for in Trilium |
| --- | --- | --- |
| `--habits-bg` | `#13120f` | launcher bar, window background with warm glow |
| `--habits-surface-2` | `#171613` | note tree, inputs |
| `--habits-surface` | `#1c1a17` | note content, dialogs, menus |
| `--habits-line` / `--habits-line-soft` | `#2f2c27` / `#25231f` | borders, field rings |
| `--habits-ink` / `-soft` / `-faint` | `#f1ede6` / `#a39d93` / `#8a857d` | text, muted text, placeholders |
| `--habits-amber` | `#c68a3d` | primary buttons, selection, active tree marker, focus rings, toggles, note icons |
| `--habits-teal` | `#4fa6c4` | links, mono section labels |
| `--habits-success` | `#5fbf86` | done to-dos and task checkboxes |
| `--habits-coral` / `--habits-gold` / `--habits-violet` | `#ff7a59` / `#f2c14e` / `#a796f7` | errors, highlights, relations |

In the note tree, each expanded note draws a thin guide line under its chevron down along its children, and the path to the selected note is traced in amber.

## Breadcrumb bar

The theme ships with a **Breadcrumbs** widget: a breadcrumb bar at the top of the note area that replaces Trilium's breadcrumb in the bottom status bar, which the theme CSS hides.

- **Look:** round back / forward buttons, a home pill, then one pill per note with its icon. The current note is the raised pill with an amber icon, like the active tab. Long paths scroll sideways and keep the current note in view.
- **Behaviour:** each crumb is a normal Trilium link, so click, Ctrl+click (new tab) and right-click work as usual. The bar updates when a note on the path is renamed or moved.
- **Where things live:** the widget (`src/breadcrumbs.js`) only builds the markup. The colours and shapes are in the theme CSS (`.habits-breadcrumbs`), so the bar always matches the theme.

Options are labels on the **Breadcrumbs** note:

| Label | Effect |
| --- | --- |
| `#position=top` | `top` (default), `center` (inside the note pane) or `bottom` |
| `#maxCrumbWidth=250` | maximum width of one crumb in px; longer titles get an ellipsis |
| `#hideHistory=true` | hide the back / forward buttons |
| `#hideBorders=true` | no divider line under the bar |
| `#globalDisable=true` | turn the bar off everywhere |

Put `#breadcrumbsDisable` on any note to hide the bar on that note. These are the same labels as the breadcrumb widget it replaces, so **disable or delete your old breadcrumb widget note** to avoid two bars. To bring back Trilium's own bottom breadcrumb, remove the `.status-bar … > .breadcrumb` rule from the theme CSS.

## Details

The radii (18px cards, 12px controls, pill-shaped search), the soft card shadows, the outlined "ghost" secondary buttons and the amber primary buttons that lift on hover are all taken from the habit app's stylesheets.

## Install

### Option A: import the zip (no tools needed)

1. Download [`dist/habits-theme.zip`](dist/habits-theme.zip).
2. In Trilium, right-click any note (for example a "Themes" note) and choose **Import into note**.
3. Untick **Safe import**. Safe import disables two kinds of labels: `#customResourceProvider` (no custom fonts) and `#widget` (no breadcrumb bar). The colours still work either way. If you leave it ticked, rename those `disabled:…` labels back to their original names afterwards.
4. Go to **Options → Appearance → Theme** and pick **Habits Dark**, then reload Trilium (<kbd>Ctrl</kbd>+<kbd>R</kbd>) so the breadcrumb widget starts.

### Option B: push over ETAPI (good for development)

Create an ETAPI token in *Options → ETAPI*, then:

```bash
TRILIUM_URL=https://notes.example.com TRILIUM_TOKEN=your-token npm run push
```

This creates a `Habits Theme` note under the root, with the theme, breadcrumb widget and font notes inside it. Every note carries a `#habitsTheme` label, so running `push` again updates them in place, including a copy you imported from the zip. Set `TRILIUM_PARENT_NOTE=<noteId>` to put it somewhere other than the root.

### Option C: by hand

Create a CSS code note, paste in [`src/habits-dark.css`](src/habits-dark.css), and add the labels `#appTheme="Habits Dark"` and `#appThemeBase=next-dark`. For the breadcrumb bar, create a JS frontend code note, paste in [`src/breadcrumbs.js`](src/breadcrumbs.js) and add `#widget` and `#position=top`. Upload the `fonts/*.woff2` files as file notes and give each one `#customResourceProvider=fonts/habits/<file name>`.

## Development

The loop is the one the Trilium guide describes: edit the CSS, push it, then press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>R</kbd> in Trilium.

```bash
npm run trilium:start   # throwaway Trilium in Docker on :8080
npm run trilium:setup   # creates the document, writes the ETAPI token to .trilium-local
npm run push            # installs or updates the theme
npm run screenshots     # demo note + PNGs in screenshots/ (needs Playwright)
npm run build           # dist/habits-theme.zip + dist/habits-dark.css
```

Run `npm run build` again after you change the CSS, the widget or the fonts, so the zip stays current.

```
src/habits-dark.css      the theme
src/breadcrumbs.js       the breadcrumb bar widget (markup only; styled by the theme)
fonts/                   Space Grotesk, Archivo, IBM Plex Mono (woff2, Latin) and their OFL licences
scripts/theme.mjs        the theme's note tree (titles, types, labels), shared by push and build
scripts/push.mjs         ETAPI installer and updater
scripts/build.mjs        writes the Trilium import zip (!!!meta.json, format 2)
scripts/screenshots.mjs  Playwright screenshots against a local Trilium only
```

## Fonts

Space Grotesk, Archivo and IBM Plex Mono are licensed under the SIL Open Font License 1.1 (see `fonts/OFL-*.txt`). The files are the Latin subsets from [Fontsource](https://fontsource.org).
