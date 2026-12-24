# games-site

One static site with a front page and three browser games: Steepside, Ridgeline and Sideways. The games live in their own repos, expected next to this folder:

    personal/
      games-site/
      steepside/
      ridgeline/
      sideways/

Run `npm install` in each game once. Run it here too: it brings in wrangler, which uploads the site.

    npm run build            # type-checks and builds all three games, then assembles dist/
    node build.mjs sideways  # rebuilds one game
    node build.mjs page      # copies only the front page
    npm run preview          # http://localhost:5400/
    npm run deploy           # puts dist/ online with Cloudflare Pages; needs `npx wrangler login` once

## Adding a game

1. Add it to `games.json`. `leaveOut` lists built files the game never loads.
2. Load its files through `import.meta.env.BASE_URL`, because it runs from a subfolder.
3. Add a panel to `site/index.html` and a picture to `site/assets/`.

The build stops if a file is over 25 MiB, Cloudflare Pages' limit for one file.

## Checking

    node serve.mjs 5400 /games/
    node tools/check.mjs steepside

This starts the built game, drives it and fails on a missing file or a page error.
