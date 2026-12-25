# Personal academic website

Plain HTML, CSS and JavaScript. There is no build step and nothing to install.

## Preview locally

Open `index.html` in a browser, or run a local server from this folder:

    python3 -m http.server 8765

then visit http://localhost:8765

## Edit the content

| To change | Edit |
| --- | --- |
| Role, links, news, publications | `js/content.js` |
| Headline, introduction, research text, collaboration and positions | `index.html` |
| The three phrases that appear over the orbit | the `aria-label` of the `data-say` buttons in `index.html` |
| Colours and type | the variables at the top of `css/style.css` |

Papers marked `selected: true` are shown first; "Show all" reveals the rest. BibTeX is
made from each entry. Each paper lists its `dims` and `apps`;
the index on the page counts and filters from those automatically.
The CV link at the foot of the page opens `assets/shengbo-wang-cv.pdf`. Replace that file with your own, or edit
`cv.html` and print it to PDF. A link with an empty `url` shows only on your own computer.

## How the figures work

- `js/orbit.js`: the opening figure, a growing spiral of hypotheses. The constants
  at the top set the number of lines, the growth per turn and the speed.
- `js/notes.js`: the three fixed squares and their leader lines. `KIND` sets where each one sits, `COLUMN` and `SLOPE` how the lines run.
- `js/lede.js`: the stroke under the opening line.
- `js/closing.js`: the lines at the foot of the page.
- `js/morph.js`: the loop that turns into a robot arm, a language model or a
  protein when a visitor points at a system. The protein
  and the word probabilities are invented for illustration.

Visitors who ask for reduced motion see finished, still figures.
Fonts (Ysabeau, EB Garamond) load from Google Fonts, with local fallbacks.

## Publish

The site is served by GitHub Pages from the `main` branch. After an edit, run

    git add -A
    git commit -m "Update content"
    git push

and the live page follows in a minute or two. After changing a file in `css/` or `js/`, raise the `?v=` number
on its line in `index.html`, so browsers fetch the new copy.

The site this one replaced is kept on the `old-site` branch.
