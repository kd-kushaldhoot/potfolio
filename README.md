# Kushal Dhoot | Portfolio

**Version 2.0.0: Professional paper portfolio**

A portfolio of work by Kushal Dhoot, a B.Tech Computer Science and Engineering student specialising in AI and ML at GITAM University, Visakhapatnam.

**[View the portfolio](https://kd-kushaldhoot.github.io/potfolio/)**

## Selected work

| Project | What it is |
| --- | --- |
| **Sunday AI** | A Windows desktop assistant with voice and text commands. |
| **Novi Search** | A self-hosted search interface with a React front end and a local SearXNG backend. |
| **Chaos Ball** | A 20-level team platformer built around gravity and moving obstacles. |
| **Motion Slice** | A browser game that uses a phone as a motion controller. |

The homepage includes expanded build notes, project categories, a skills overview, and direct résumé and email links. The previous interactive Cyberdeck remains available from the footer.

## Run locally

Open `index.html` directly, use VS Code Live Server, or start a local server from this folder:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/`. No install or build step is required to preview the checked-in site.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Main paper-style portfolio |
| `projects/` | Project directory and category pages |
| `assets/css/` | Editable style modules and their generated bundles |
| `assets/js/` | Mobile navigation, scroll-linked train, paper effects, and video playback |
| `assets/fonts/` | Local typefaces and font licenses |
| `assets/images/` | Project images, responsive WebP copies, and paper texture |
| `assets/video/` | Motion Slice demo |
| `assets/documents/` | Résumé PDF |
| `archive/cyberdeck/` | Original interactive portfolio and its supporting files |
| `tools/` | CSS bundling and offline path checks |

## Make changes

- Edit the individual styles under `assets/css/`, then regenerate the bundles with `python tools/build_styles.py`.
- Keep links relative so they work when opened as files and under the GitHub Pages repository path.
- Run `python tools/check_paths.py` before committing. It checks local links, page anchors, styles, and responsive image paths.
- To update the résumé, replace `assets/documents/kushal-dhoot-resume.pdf`.

## Performance and accessibility

The paper version uses responsive WebP images, local fonts, and consolidated stylesheets. The animation avoids doing work when the train is offscreen. The paper effects respect reduced-motion settings, and the Motion Slice preview provides playback controls.
