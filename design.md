# BusGo Ticketing design system

Source: [docs/specs/0003-design-system-ui-foundation.md](docs/specs/0003-design-system-ui-foundation.md). Token values live in `src/app/globals.css` (`@theme`); components live in `src/components/ui/`.

## Direction

Clean transit dashboard. White and slate surfaces, one deep blue brand color, status colors only for meaning, generous spacing. Built to read well on a classroom projector and a counter screen. Light theme only.

## Brand

- Name: **BusGo Ticketing**. Tagline: "Fast, simple bus ticketing for the counter."
- Logo: inline SVG bus icon (`BusIcon` in `src/components/icons.tsx`) in brand blue beside the name.

## Color

| Role                               | Token / class                            | Hex       |
| ---------------------------------- | ---------------------------------------- | --------- |
| Brand soft background              | `brand-50`                               | `#eff6ff` |
| Brand badge / hover                | `brand-100`                              | `#dbeafe` |
| Primary (buttons, links, active)   | `brand-600`                              | `#1d4ed8` |
| Primary hover                      | `brand-700`                              | `#1e40af` |
| Sidebar, login brand panel         | `brand-900`                              | `#172554` |
| Text / muted text                  | `slate-900` / `slate-600`                |           |
| Borders / page background          | `slate-200` / `slate-50`                 |           |
| Success (confirmed, issued)        | `emerald-700` on `emerald-50`            |           |
| Warning (not issued)               | `amber-800` on `amber-50`                |           |
| Danger (errors, cancelled, delete) | `red-700` on `red-50`, buttons `red-600` |           |

All text pairs meet WCAG AA 4.5:1.

## Type

Geist Sans for everything, Geist Mono for codes (booking code, ticket number, plate number).
Page title `text-2xl font-semibold`; section title `text-lg font-semibold`; body `text-sm` in tables, `text-base` in forms; labels `text-sm font-medium`.

## Spacing and shape

4 px grid. Page padding `p-6` desktop, `p-4` mobile. Card padding `p-5`. `gap-4` between cards, `gap-6` between sections. Radius: cards `rounded-xl` (0.75rem), controls `rounded-lg` (0.5rem). Shadow: `shadow-sm` on cards only.

## Layout

- App shell: 256 px sidebar (`brand-900`, white text) with brand, role menu (icon + label, active item `bg-white/10` + left accent), user name, role badge, Logout. Below 1024 px it becomes a top bar with a menu button.
- Content: `slate-50` background, max width 1280 px, `PageHeader` at the top of every page.
- Login: split screen, brand panel with bus illustration on the left (hidden on small screens), form on the right.

## Components (`src/components/ui/`)

| Component                     | Notes                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `Button`                      | `primary`, `secondary`, `danger`, `ghost`; `sm`, `md`; `loading`; renders a `Link` when given `href` |
| `Input`, `Select`, `Textarea` | label above, hint or error below, `aria-invalid` + `aria-describedby` wired                          |
| `Card`                        | optional title and actions header, body                                                              |
| `Table`                       | header row, row hover, numbers right aligned, empty slot                                             |
| `Badge`                       | `neutral`, `brand`, `success`, `warning`, `danger`                                                   |
| `Alert`                       | `info`, `success`, `error` (`role="alert"`)                                                          |
| `PageHeader`                  | title, description, actions                                                                          |
| `StatCard`                    | label, big value, hint                                                                               |
| `EmptyState`                  | icon, message, optional action                                                                       |
| `ConfirmDialog`               | native `<dialog>`, used before deletes and cancels                                                   |
| `SeatGrid`                    | seats in rows of 2 + aisle + 2; taken disabled, selected brand filled; each seat labelled            |
| `TicketCard`                  | boarding pass; prints alone on one page                                                              |

## States

Every data page shows: loading text, an `EmptyState` when there are no rows, an error `Alert` on failure, and a success message after saving.

## Accessibility

Labels on every input, keyboard reachable controls, visible focus ring (`outline-brand-600`), no color only meaning (badges carry text), `role="alert"` for errors.
