# games-site

Snackpile, a static site with a front page and browser games: https://snackpile.pages.dev. The games live in their own repos, expected next to this folder:

    personal/
      games-site/
      steepside/
      ridgeline/
      sideways/
      tidemark/

Run `npm install` in each game once. Run it here too: it brings in wrangler, which uploads the site.

    npm run build            # type-checks and builds every game, then assembles dist/
    node build.mjs sideways  # rebuilds one game
    node build.mjs page      # remakes only the front page
    npm run preview          # http://localhost:5400/
    npm run deploy           # puts dist/ online with Cloudflare Pages; needs `npx wrangler login` once

## Adding a game

    npm run new -- my-game "My Game"

This makes `../my-game` from `template/`: three.js, TypeScript, keyboard and gamepad input, and saving. Load files from its `public/` folder through `asset()`, because the game runs from a subfolder on the site.

When it is ready for the site:

1. Put a picture about 1920 pixels wide in `site/assets/`.
2. Add the game to `games.json`. `npm run new` prints an entry to start from.
3. Run `npm run build`, then `npm run deploy`.

In `games.json`:

- The first game on the list gets the big spot.
- `focus` is the part of the picture to keep in view, across and down.
- `dark` is the colour behind the text, `button` the colour of the Play button.
- `leaveOut` lists built files the game never loads.

The build stops if a file is over 25 MiB, Cloudflare Pages' limit for one file.

## Online races in Sideways

`functions/sideways/api/` passes requests on to `sideways-rooms`, the race server in `../sideways/server`. It is a Worker of its own on the free plan. `wrangler.jsonc` connects the two.

- When the messages between game and server change, run `npm run server:deploy` in `../sideways` first, then build and deploy the site.
- `node ../sideways/server/check.mjs https://snackpile.pages.dev/sideways/api/` checks the live one.
- `npm run preview` has no race server, so online races don't work there.

## Checking

    node serve.mjs 5400 /games/
    node tools/check.mjs steepside

This starts the built game, drives it and fails on a missing file or a page error. `node tools/live.mjs` compares `dist/` with the live site: before a deploy it lists what would change, after one it should list nothing.

A new game works with it as long as it sets `window.__ready`, which the starter does.

`node tools/page.mjs` takes pictures of the front page at several sizes and with up to eight games.

## The old address

The site was first called Three Hills. `old-address/` sends three-hills.pages.dev to the new one. It only needs uploading again if the site moves:

    npx wrangler pages deploy old-address --project-name three-hills --branch main
