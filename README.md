# From the Top

A standalone mirror of the music/essay site live at
[aaroncheung.me/sound/](https://aaroncheung.me/sound/).

A personal essay built like a print music magazine - big, bold serif display
type, letters that swap from hollow to solid, hard diagonal splits between
light and dark panels. Five chapters spell out **SOUND**, each pairing a real
story about learning piano and violin (first by lesson, later by ear) with
actual cited research on why it played out that way.

On desktop, a normal vertical scroll wheel drives the page sideways instead
of down, eased into a smooth glide; on mobile the whole rig steps aside for
a plain vertical page with native anchor scrolling. Built entirely in HTML
and CSS, no canvas, no images, just type.

## Running it

Serve this folder as a web root (`npx serve .` or any static file server) -
`index.html`, `css/music.css`, and `js/music.js` are the actual site.

## What's bundled alongside it

This also carries frozen copies of the shared portfolio infrastructure the
page depends on, so it renders correctly (real theme/CRT toggle, footer
nav, fonts) without needing the rest of the portfolio repo:

- `css/tui.css` - shared design system
- `js/theme.js`, `js/overlay-esc.js`, `js/include-partials.js`,
  `js/glitch-artifacts.js`
- `partials/footer.html`, `partials/mobile-header.html`
- `fonts/` (Fira Mono, shared; Fraunces + Oswald, this site's own)
- `favicon.svg`

These are snapshots, not the live source of truth - the real, currently
maintained copies live in the main `aaroncheung.me` portfolio repo. If you
find something here out of date, that's expected; this folder exists so the
music site can be browsed/run on its own, not as a second place to edit it.
