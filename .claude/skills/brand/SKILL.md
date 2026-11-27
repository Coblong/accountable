---
name: brand
description: VOGO's (Vibe On Groove On) fonts, colours, surfaces, logo and tone for the VOGO CRM. Use for any UI work
---

# Brand

The VOGO CRM follows the Vibe On Groove On (VOGO) brand. VOGO's website is the source: `/Users/paulcobley/dev/vogo/vogo-web/styles/tokens.css`. VOGO's brand is bold and confident. For the CRM, which is used all day, keep it calm: mostly paper, white and ink, with colour used where it means something.

## Fonts

All from Google Fonts:

- **Headings and body**: Poppins, weights 400, 700 and 800. Use 800 for page titles and large figures. Small labels can be uppercase with wide letter spacing, at weight 700.
- **Accent (a tagline, a quote or one emphasised word in a heading)**: Source Serif 4, italic, weight 400
- **Numbers, money, dates and identifiers**: Agdasima. Use it at a larger size than the body text, because it's narrow. Keep it out of long text and form fields.

## Colours

- **Ink** `#11111B`: text, the primary button, the sidebar and dark panels
- **Paper** `#F5F2E8`: the page background, and text on ink
- **Lime** `#C9FF3D`, ink text: the main call to action and the selected navigation item, and the first chart series
- **Pink** `#EE3FCA`, ink text: the brand mark (the slash in VO/GO) and highlights, and the second chart series
- **Cyan** `#54D8FF`, ink text: information and focus rings, and the third chart series
- **Coral** `#FF624F`, ink text: alerts, overdue and late items, and the fourth chart series

Every accent colour takes ink text, never white.

All four accents are too light for text on paper or white. For text, use these darker versions:

| Accent | Text version |
| --- | --- |
| Pink | `#B8158F` |
| Coral | `#B52519` |
| Cyan | `#0B6E8C` |
| Lime | `#4A7A00` |

For muted text, use `#57566A`.

Give the two offers fixed colours everywhere: **VibeOn is lime** and **GrooveOn is cyan**. Lost deals and overdue follow-ups use coral. Use pink sparingly, so it stays the brand's own colour.

## Surfaces

- **Light mode**: paper page background, white panels and cards, and an ink sidebar with paper text.
- **Dark mode** (not in the MVP): ink page background, paper text.

Corners are square or nearly square, at most 4px. Panels have no outline. A few cards that should stand out, such as dashboard headline figures or a pipeline card being dragged, can have a hard offset ink shadow: `6px 6px 0 #11111B`, with no blur. Don't use soft, blurred shadows. Use a full 2px ink border for buttons and inputs.

## Logo

The logos are in `/Users/paulcobley/dev/vogo/logos`. Copy the ones you need into the app rather than linking to that folder.

- **On ink, such as the sidebar**: use the `-ink` versions, `vo-go-logo-ink.svg` (VO/GO with the pink slash).
- **On paper**: use the `-paper` versions, such as `vo-go-logo-paper.svg`.
- **Offer badges**: `vibe-on-logo-*` and `groove-on-logo-*`.

## Avoid

- Borders on one edge of a panel, or a single line along the top of the page.
- Overusing gradients. Use flat colour fills.
- White text on lime, cyan, coral or pink.
- Lime, cyan, coral or pink text on a light background.

## Tone

- Plain British English: "organisation", "colour", "£3,000".
- Short labels, no jargon and no exclamation marks.
- Money always shows its currency, in pounds sterling.
- Down-to-earth language, without LLM habits such as "It's not X. It's Y." or deep-sounding one-liners where they aren't needed.
