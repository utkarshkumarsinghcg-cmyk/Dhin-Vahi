# Dinvahi design system

The interface is built for one person: a milk vendor, outdoors at 5:30 am,
one hand on the phone, sunlight on the screen. Every rule below follows from
that.

The direction is **Swiss/minimal utility with a dairy palette**: one strong
accent, generous spacing, flat surfaces, no decoration that does not carry
information. It started from the `ui-ux-pro-max` design-system search
(Minimalism & Swiss Style, variance 3, motion 2, density 6), adapted away from
its generic blue towards a warm-paper + deep-teal brand.

## Palette (`src/theme/theme.ts`)

| Token | Hex | Use |
| --- | --- | --- |
| `bg` | `#F7F5EF` | Warm paper background. Lower glare than white in sun. |
| `surface` | `#FFFFFF` | Cards, inputs, footer bars. |
| `surfaceMuted` | `#EDF2EF` | Inactive segments, skipped rows, chips. |
| `primary` | `#0B6B63` | Brand, primary buttons, totals. 5.4:1 on white. |
| `primaryTint` | `#E2F1EE` | Selected states, delivered calendar days. |
| `text` | `#132226` | Primary text. |
| `textMuted` | `#4E6168` | Labels and secondary text. 5.6:1 on cream. |
| `textFaint` | `#7C8E94` | Placeholders and decorative icons only. |
| `accent` | `#B45309` | Money owed. Never used for success. |
| `success` | `#1B7A55` | Saved, paid, settled. |
| `danger` | `#B42318` | Delete and destructive confirmations. |
| `whatsapp` | `#0E7A40` | WhatsApp action only. |

Rules:

- Never signal state with colour alone: pair it with an icon or a word.
- Body text stays at `text` or `textMuted`. `textFaint` is not for sentences.
- No gradients. The "depth" on the Home hero is two translucent circles, which
  cost nothing and cannot band on a cheap LCD.

## Type

System font only. That is deliberate: iOS and Android ship Gujarati and
Devanagari faces, and bundling Noto would add megabytes to a 4.6 MB APK.

| Token | px | Use |
| --- | --- | --- |
| `xs` | 12 | Meta lines, tab labels, uppercase section labels |
| `sm` | 14 | Subtitles, form labels, hints |
| `md` | 16 | Body, buttons |
| `lg` | 18 | Row titles, button large |
| `xl` | 22 | Section headings, dialog balances |
| `xxl` | 28 | Screen titles |
| `hero` | 42 | The one number that matters on Home |

- Titles use weight `800` and `letterSpacing: -0.5`.
- Money always uses `fontVariant: ['tabular-nums']` so columns do not jitter.
- Gujarati and Hindi strings run 15–25% longer than English. Never fix a text
  height; allow two lines.

## Space and shape

- 4/8/12/16/24/32/44 scale. Page padding is **20**, which keeps lines short.
- Cards: radius 20, border `#DCE4E1`, padding 16, very soft shadow.
- Buttons: radius 16, height 48 / 56 / 64. Primary has a soft teal shadow;
  everything else is flat.
- Every touch target is at least **48 dp**, and icon buttons are 44–46 dp.
- Inputs are 60 dp tall with a visible focus ring (1.5 px primary border).

## Component contracts

- `Button` – one primary action per screen; `secondary` for the alternative;
  `ghost` only for cancel/back; `danger` only for destructive.
- `Card` – exactly one idea per card. Pressable cards get a ripple.
- `Header` – optional eyebrow (shop name), title, subtitle, optional back and
  one right action.
- `Segmented` – solid teal for the active option. Three options maximum.
- `QtyStepper` – 52 dp keys, 250 ml steps, value is the widest element. Zero
  reads as "No milk", not "0 L".
- `Notice` – inline confirmation or error, never a toast that disappears before
  it is read.

## Screen patterns

- **Home** – hero pending amount, two today stats, two shift cards, one big
  "Daily Entry" button.
- **Daily Entry** – date strip, shift segments, one card per customer with a
  stepper and that customer's line amount; sticky footer with litres, rupees
  and Save.
- **Customers** – search, inactive filter, avatar rows with quantity pill and
  pending amount.
- **Customer detail** – all-months pending, month bill, calendar with legend,
  payments.
- **Bill** – receipt-style card, due band, WhatsApp and PDF actions, delivery
  table.
- **Settings** – grouped cards, language rows with a checkmark, one destructive
  action at the very bottom.

## Accessibility checklist

- [x] Text contrast 4.5:1 minimum (`textMuted` on `bg` is 5.6:1)
- [x] Touch targets 48 dp minimum, 8 dp apart
- [x] Active/selected state visible without colour alone
- [x] Icon-only buttons have an `accessibilityLabel`
- [x] Amounts are read as text, not images
- [x] No auto-playing motion; only press feedback (opacity/scale)
- [x] Layout survives 320 dp width and 200% font scaling

## What we intentionally did not do

- Custom Google fonts (Indic coverage + APK size).
- Dark mode (sunlight use favours the light theme; revisit later).
- Bottom sheets, carousels, charts: nothing here needs them.
- Gradients, glassmorphism, emoji as icons.
