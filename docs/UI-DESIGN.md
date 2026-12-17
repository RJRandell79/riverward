# Riverward UI reference

## Visual language

Keep the map dominant. Use a restrained civic palette and a serif city name for identity. Reserve prominent gold fills for play and purchase. In src/style.css, use semantic properties for controls and keep renderer-specific overlay colours separate.

| Tokens | Colours | Purpose |
| --- | --- | --- |
| base, panel, face, edge | #192B32, #22363E, #2B4149, #405960 | Map controls, panel, buttons and dividers |
| paper, muted | #F5ECDA, #B4C7C5 | Text and secondary labels |
| accent, selected | #E9C277, #453E2F | Actions and active tool background |
| housing, trade, works | #85CB93, #83B6DF, #E6BF69 | R, C and I |
| positive, negative | #8ACB9C, #FFAB9C | Surplus, deficit and destructive tools |

Use 14px system text with tabular numbers, 12px secondary text, short uppercase chart labels and 700 weight for emphasis. Use the 6px gap and 12px padding tokens as starting points. Prefer a single border, a 7px radius and a light shadow only on floating controls. Keep targets at least 44px square.

## Components and behaviour

- Header buttons open accounts and demand. Plot raw scores on a −100 to +100 scale. Zero is the centre line. Positive values grow up on the dashboard and right in the budget. Negative values extend down and left. The model currently emits only 0–100. Show annual net as an estimate. Running, Paused and Build pause describe the clock.
- Draw tool symbols in src/ui.ts on a 24-unit SVG grid with rounded joins, currentColor and consistent strokes. Use visible labels and pressed states. Do not reuse the toolbar SVGs as building sprites.
- During construction keep the purchase row in flow at fixed height. Use preview changes for chargeable paths, footprint length for blocks and the engine error for blocked commands. Never enable purchase on an invalid plan. Keep the action outside the canvas and guard active pointers.
- Inspection is non-modal. Present the tile type, relevant network facts and the supplied outlook. Preserve the highlight. Keep the map available and return focus to Inspect on dismissal.
- Layer controls include the current name and a direct reset. Electricity tints owned tiles cyan or red and empty tiles dark. Traffic shades roads only against dark surroundings. Land value goes from red to green, pollution and traffic run in reverse. Match the renderer hue range of 0–125 degrees and 62% opacity. Underlying terrain affects perceived colours.
- Use native labelled dialogs for management, a range input for tax and a checkbox for zoom. Preserve keyboard navigation and Escape. Use textContent for city names and other imported strings.
- Announce results through status regions. Use short non-interactive notices for success, warnings and errors. Keep blocking validation visible in the panel. Use 120ms press feedback, with transitions disabled for reduced motion.

## Layout and verification

Use dynamic viewport height and safe-area padding. Canvas dimensions follow the available space via ResizeObserver. Avoid animated layout changes. The wide breakpoint is 720px, short layouts start at 480px height and compact portrait adjustments at 620px height. Keep the matching media queries in sync with tokens because native media queries cannot resolve var(). Maintain two rows of four tools on phones and one centred row on wide screens.

Chromium emulation measured the following idle canvas heights with zero safe insets. The 390px layout leaves 70.0% of screen height for the canvas. Excluding the three 44px square floating buttons leaves about 68.2% of total screen area.

| Viewport | Height share |
| --- | ---: |
| 320 × 568 | 62.7% |
| 375 × 667 | 62.1% |
| 390 × 844 | 70.0% |
| 430 × 932 | 72.9% |
| 844 × 390 | 73.6% |
| 768 × 1024 | 86.4% |
| 1440 × 900 | 84.6% |

For new tools, extend the labelled set and state handling, test touch cancellation and keyboard focus, then repeat the seven viewport checks. Profile on a real phone before making performance claims.

## Tool expansion

Keep all eight current tools directly accessible. Use Residential, Commercial and Industrial throughout the interface. The simulation and save keys remain Homes, Shops and Industry. Pair the play icon with Play, Pause or disabled Paused during construction. Keep Speed visible beneath the current multiplier.

When additional tools exist, retain Inspect, the three zones and Bulldoze. Group roads, railways, docks and airports under Transport. Put power lines, coal and nuclear generation under Utilities. Group police, fire and parks under Civic. Open a contextual row above the toolbar and keep selection within two taps. Consider remembering the last tool per group. Selecting a tool must never approve a purchase.
