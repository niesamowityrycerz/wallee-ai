---
name: react-native-ui-patterns
description: App design system and UI specs for the wallee-ai Expo app. Use when creating UI components, implementing designs, theming, styling, layout, buttons, inputs, cards, or navigation. Contains colors, typography, spacing, and component specs.
---

# React Native UI Patterns — Design System

This skill is the source of truth for visual and UI component decisions in this app. Follow these specs unless a user instruction explicitly overrides them for a given screen or action.

**When to use this skill:** Creating or refining UI components, implementing screens from designs, theming, layout, buttons, inputs, cards, navigation, or styling.

**When to defer:** Project structure and file placement → `expo-project-conventions`. Route flow and navigation behavior → `expo-router-patterns`. Auth/state/API → their skills. Component layers: primitives in `components/ui/`, feature UI in `components/[feature]/`, screens in `app/` (see `expo-project-conventions`).

---

## Colors

### Brand Colors

| Token    | Hex       | Usage |
|----------|-----------|--------|
| Primary  | `#FEFCF5` | Main app primary (cream/off-white). Used for background, inverse text, and button/chip fills where appropriate. |
| Secondary| `#0F4C5C` | Accent and secondary UI (dark teal). Use for buttons, chips, and accents. |
| Black    | `#000000` | Primary text, borders, and high-contrast UI. |

### Surface Colors

- **Screen background**: `#FEFCF5` unless stated otherwise for a specific screen.
- **Cards and elevated surfaces**: Use the same app color palette (primary, secondary, black) as appropriate.

### Text Colors

| Token          | Color     | Usage |
|----------------|-----------|--------|
| Primary text   | Black     | Main content. |
| Secondary text | Light gray | Supporting or muted text. Define a single light gray in constants (e.g. `#6B7280` or `#9CA3AF`) and use it consistently. |
| Inverse text   | `#FEFCF5` | Text on dark backgrounds (e.g. on secondary or black buttons). |

### Status and Validation

- **Input error border**: Red.
- **Error message text**: Red or a dedicated error token; display below the input (see Inputs and Forms).

### Color Usage Rules

- **Buttons and chips**: Use only black, `#FEFCF5`, and `#0F4C5C` unless stated otherwise.
- **Two-state controls** (e.g. activated / not activated): Colors must change to reflect state (e.g. one color when activated, another when not).
- **Icons**: Use the app colors (black, `#FEFCF5`, `#0F4C5C`) as appropriate to context.

---

## Typography

### Font

- **Primary font only**: **Lato** (Google Fonts). Do not use any other font in the app.

### Type Scale

| Style       | Size (px) | Usage |
|-------------|-----------|--------|
| Heading 1   | 18        | Largest headings. |
| Heading 2   | 16        | Section headings. |
| Heading 3   | 14        | Subheadings. |
| Body        | 14        | Default body text. |
| Body small  | 12        | Secondary or small copy. |
| Button label| 14        | All button text. |

Define line heights and weights in constants (e.g. `Typography.heading1`, `Typography.body`) and use them consistently. Button label uses the same size as body (14).

---

## Spacing and Padding

- Use **consistent, reasonable paddings** across screens and components.
- Prefer a simple scale (e.g. 4, 8, 12, 16, 24) and reuse it for:
  - Screen horizontal/vertical padding
  - Gaps between form fields and sections
  - Card and list padding
  - Icon and text spacing
- Avoid one-off values; when in doubt, use the next scale step that looks balanced.

---

## Shape and Elevation

### Buttons and Chips

- **Corner radius**: **8px** for all buttons and chips.

### Cards

- **Corner radius**: **12px**.
- **Elevation**: **5** (Android: `elevation: 5`; iOS: equivalent shadow).
- **Background and borders**: Use app colors (primary, secondary, black) as defined for cards.

### Inputs

- **Corner radius**: Match input style (e.g. same as or close to button radius for consistency; typically 8px unless specified otherwise).

---

## Buttons

### Colors and Variants

- **Allowed colors**: Black, `#FEFCF5`, `#0F4C5C` unless stated otherwise.
- **Two-state buttons** (e.g. activated / not activated): Visual state must change with state (e.g. background or border color switches between activated and not activated).

### Specs

- **Corner radius**: **8px**.
- **Text alignment**: **Center** (text must be centered horizontally and vertically within the button).
- **Label**: Use button label type style (14px, Lato).

Define height, horizontal padding, and pressed/disabled styles in shared button components; keep colors and radius as above.

---

## Chips

- Same color rules as buttons: black, `#FEFCF5`, `#0F4C5C`.
- **Corner radius**: **8px**.
- Two-state chips: colors adapt to state (activated vs not activated).

---

## Inputs and Forms

### Input Specs

- **Background color**: `#FEFCF5`.
- **Border**: Default border color **black**; corners follow input shape (e.g. 8px radius for consistency with buttons).

### States

- **Default**: Black border, `#FEFCF5` background.
- **Error**: **Red border**; error message shown **below the input**.

### Form Patterns

- **Error placement**: Always display validation errors **below the relevant input**.
- Label placement, help text, and submit button placement: follow existing form patterns in the app or user instruction for the screen.

---

## Cards

- **Background**: Use app colors (primary, secondary, black) as appropriate.
- **Corner radius**: **12px**.
- **Elevation**: **5** (Android `elevation: 5`; iOS equivalent shadow).
- **Padding**: Use the shared spacing scale for internal padding.

---

## Icons

- **Colors**: Use app colors only (black, `#FEFCF5`, `#0F4C5C`) so icons match the rest of the UI.
- Size and stroke: keep consistent per context (e.g. list rows vs headers).

---

## Navigation

- **Primary navigation**: **Bottom tab bar** (bottom menu).
- **Tab item**: **Icon above**, **text label below** (icon and text stacked vertically per tab).
- Style tabs with app colors and typography (e.g. button label or body small for labels).

---

## Empty States and Error States

- **Empty states** and **error states** are **defined per screen and action** by user instruction.
- When the user specifies content, copy, or layout for an empty or error state, follow that first; otherwise use consistent layout (e.g. message + optional action) and app colors/typography.

---

## Non-Negotiables

- **Font**: Lato only; no other font families.
- **Screen background**: `#FEFCF5` unless explicitly overridden for a screen.
- **Buttons and chips**: Only black, `#FEFCF5`, and `#0F4C5C`; two-state controls must reflect state with color change.
- **Button radius**: 8px; button text centered.
- **Card radius**: 12px; card elevation 5.
- **Input background**: `#FEFCF5`; default border black; error border red; errors below input.
- **Colors in code**: Prefer tokens/constants (e.g. `Colors.primary`, `Colors.secondary`) rather than raw hex in components; keep hex values defined in one place (e.g. theme/design constants).
