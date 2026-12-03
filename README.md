# toki pona

Learn Toki Pona with flashcards in sitelen pona: **[druewilding.com/toki-pona](https://www.druewilding.com/toki-pona/)**.

The same course is on [Lexicommons](https://lexicommons.com/), the free language-learning app, as the pack
_Toki Pona_. This repo is the source of both.

## The course

Everything lives in [`course/`](course/):

- [`pack.yml`](course/pack.yml): the pack's name, and all 137 words of _nimi ku suli_ with their meanings.
- [`chapters/`](course/chapters/): one file per chapter, in order. Each chapter lists the words it teaches, the grammar it
  introduces, and its sentences.

A sentence looks like this:

```yaml
- id: ona-li-moku # kept for good: progress in Lexicommons stays with it
  sentence: ona li moku
  natural: They eat
  literal: [they, eat] # the English word by word, in Toki Pona's order
  gap: { word: ona, options: [ona, jan, mi] } # the word this sentence teaches
  wrong: [ona moku] # the mistake a learner really makes
  patterns: [li] # the grammar it shows, declared in this chapter or an earlier one
```

A name (_jan Sonja_, _ma Kanata_) is drawn in a cartouche, a box of glyphs whose first letters spell it. `names` in
`pack.yml` says which words spell each one.

A sentence may only use words its chapter or an earlier one teaches. `npm run build` checks that and everything
else.

## Commands

```sh
npm install
npm run build              # check the course and write the site's data (js/data/course.js)
npm test                   # the course's checks, each with a planted mistake
npm run dev                # the site at http://localhost:8480, as GitHub Pages serves it

npm run lexicommons:check                 # Lexicommons checks every sentence, and keeps nothing
npm run lexicommons:push -- --dry-run     # what a push would send
npm run lexicommons:push                  # send it: new sentences added, changed ones replaced
```

Commit `js/data/course.js` after a build: GitHub Pages serves this repo as it is, with no build step.

### Lexicommons

The `lexicommons:` commands need a personal token. Make one in Lexicommons (AI → Connection → Personal tokens), and
put it in `.env`, which git ignores:

```sh
LEXICOMMONS_TOKEN=…
```

A push only adds and replaces. A sentence that's in Lexicommons but no longer here is listed and left alone.

## Installing it

The site is an installable web app, and works offline after the first visit: `sw.js` keeps a copy of every file in its
`APP_SHELL` list. A new file the site loads goes in that list (`npm test` says if one is missing). A new file or folder
at the top level also goes in the "Gather the site" step of `.github/workflows/deploy-please.yml`.

## Credits

- The word meanings are written for this course, drawing on [Linku](https://linku.la/) (CC BY-SA 4.0).
- sitelen pona is drawn by [nasin nanpa](https://github.com/etbcor/nasin-nanpa) 4.0.2 by jan Itan (MIT, in `fonts/`), which has all 137 words.
- The page design is [klods-css](https://www.druewilding.com/klods/).
