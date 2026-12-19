# Design

The idea: **a folio of one temple.** The site reads like an architect's portfolio printed on good paper: large serif titles, hairline rules, measured drawings, generous space, and the temple itself as the only picture. There are no stock photos, icons, cards, gradients for decoration or emoji. Every image is the real model.

## Colour

| Token | Hex | Use |
|---|---|---|
| `--paper` | #F3EEE6 | page background, the colour of the paper |
| `--paper-2` | #EAE3D7 | alternate sections, a shade darker |
| `--ink` | #1D1915 | text, rules, buttons |
| `--ink-2` | #5A5148 | secondary text |
| `--stone` | #9E5A42 | link underlines, hover; taken from the sandstone |
| `--gold` | #B8924F | hover and focus on dark sections, AR hotspots. Used sparingly |
| `--saffron` | #D9661F | **only** the flag, the mason's line at the cut in the 3D build, and the marker beside the active stage |
| `--night` | #14110E | the AR band, the AR page, the footer: a temple at evening aarti |

Saffron is kept rare so that it means something: wherever it appears, the eye goes to what is being built or raised.

## Type

- **Cormorant Garamond** (300, 400, italic) for titles and figures. Old-style numerals for dimensions.
- **Tiro Devanagari Hindi** for every Hindi line: the line under each title, the stage names, the brand.
- **Anek Devanagari** (300, 400) for body text, labels and buttons. It sets Latin and Devanagari in one family, so mixed lines stay even.

Sizes use `clamp()`: display 2.9–7rem, section titles 2.2–4.4rem, body 17px.

## Layout

- The content is up to 1360 px wide, with a side margin of `clamp(20px, 4vw, 56px)`.
- Two-column splits run 5 : 7: the title on the left, the text on the right.
- Facts and steps sit on hairline rules, never in boxes.
- Buttons have square corners (1 px radius), like cut stone.
- Each page has one Hindi line under its title, set smaller and lighter, as a second voice rather than a translation table.

## Motion

- **The build.** A cut rises through each stage as its text scrolls up, revealing the stone course by course, with a saffron line at the cut. Scroll drives it, so the reader is always in control. The camera matches the stage renders, so the switch from image to 3D can't be seen.
- **Drawings** ink in from the bottom when they come into view, like a pen working upward.
- **The flag** waves. The pillar on the crafts page turns slowly.
- **Reduced motion** keeps the scroll-linked build, without easing, and switches off everything else.

## Imagery

- **Renders.** Cycles, pink sandstone with a projected texture, a low sun from the front left. The hero comes in three crops: wide, 4 : 3 and phone, so the text always sits on open sky.
- **Stage renders** use a shadow catcher on a transparent background, so they sit on the paper colour.
- **The night render** is the evening aarti: warm lamps inside the mandapa and sanctum, and diyas on the steps.
- **Drawings** are the project's own DXF drawings, drawn in `currentColor` hairlines.
- **Captions** say plainly that images are design renders.

## Accessibility

- A skip link.
- One `h1` on each page.
- Visible focus in blue, which is kept out of the palette so it is never mistaken for decoration.
- `lang="hi"` on every Hindi phrase.
- Alt text on every meaningful image.
- The 3D canvas has a text label, and the arrow keys turn the temple.
- The phone menu closes with Escape.
- Form errors are announced.
