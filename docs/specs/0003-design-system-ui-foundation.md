# 0003. Clean transit dashboard design system ("BusGo Ticketing")

**Date**: 2026-11-30
**Status**: In Progress

## Summary

The app is called **BusGo Ticketing** on screen and uses a clean back office look: white and slate surfaces, one deep blue brand color, clear tables and cards, and generous spacing so it reads well on a classroom projector. Every page sits inside one shell with a left sidebar that shows only the current role's menu. A small set of shared components (buttons, inputs, tables, badges, alerts, cards, a seat grid, and a boarding pass ticket) is built once and reused everywhere, so pages look consistent and stay accessible.

## Context

There was no design reference, so this spec sets the direction. The audience is staff at a counter and an instructor watching a recorded demo, so readability and consistency matter more than flair. The stack is Next.js 16 with Tailwind CSS 4 (spec 0001); Tailwind 4 keeps design tokens in CSS (`@theme` in `globals.css`), so the token values here become CSS variables. Rules from `AGENTS.md`: WCAG AA baseline, functional components, no classes.

## Requirements

**User stories**:
- As a staff member, I want every page to look and behave the same so that I can work quickly without relearning screens.
- As the instructor watching the demo, I want clear, readable screens so that I can follow each workflow.

**Acceptance criteria**:
- **AC-1**: `design.md` at the project root records the direction, color, type, spacing, radius, and the component inventory below, and `src/app/globals.css` defines the same tokens with Tailwind 4 `@theme`.
- **AC-2**: Every logged in page renders inside one app shell: a left sidebar (brand, role menu, user name with role badge, Logout) that collapses to a top bar with a menu button below 1024 px wide.
- **AC-3**: The sidebar shows only the current role's menu items and highlights the current page.
- **AC-4**: Shared components exist in `src/components/ui/` and are used by pages instead of one off styling: Button, Input, Select, Label + field error, Card, Table, Badge, Alert, PageHeader, StatCard, EmptyState, ConfirmDialog.
- **AC-5**: The login page is a split screen: brand panel with an inline SVG bus illustration and tagline on the left (hidden on small screens), the form on the right.
- **AC-6**: A SeatGrid component draws seats 1 to N in rows of 4 with a center aisle (2 + 2), shows taken seats as disabled, the selected seat highlighted, and is usable by keyboard with each seat labelled for screen readers ("Seat 12, available").
- **AC-7**: A TicketCard component renders a boarding pass (brand header, origin → destination large, date and time, bus and plate, seat, passenger, fare, ticket number, tear line) and the page prints on one page with the app shell hidden (`print:` styles).
- **AC-8**: Text and interactive colors meet WCAG AA contrast (4.5:1 for body text); every input has a visible label; focus rings are visible on all interactive elements.

## Options considered

### Option 1: Clean transit dashboard, deep blue, sidebar shell (chosen)
Light neutral surfaces, one brand color, status colors only for meaning.

**Pros**: highly readable on projectors; easy to keep consistent; strong contrast for AA.
**Cons**: less striking than a bold style.

### Option 2: Install a component library (shadcn/ui)
Generate prebuilt accessible components.

**Pros**: polished components quickly.
**Cons**: many generated files and extra dependencies to explain; the app needs only about a dozen simple components.

## Decision

**Chosen option**: Option 1: Clean transit dashboard, deep blue, sidebar shell, hand built Tailwind components.

**Implementation skills**: `tailwind-design-system` (`wshobson/agents`, `.claude/skills/tailwind-design-system/`) · `vercel-react-best-practices` (`vercel-labs/agent-skills`, `.claude/skills/vercel-react-best-practices/`)

## Rationale

A projector and a counter screen both reward high contrast and calm layouts, and one brand color keeps attention on the data. Hand built Tailwind components keep the dependency list short and every line explainable in class; the runner up (shadcn/ui) would add generated code and Radix dependencies for little gain at this size. The Geist font already ships with the scaffold, so no new font is needed.

## Feature design

**Brand**: name "BusGo Ticketing", tagline "Fast, simple bus ticketing for the counter." Logo: an inline SVG bus icon in brand blue next to the name.

**Tokens** (Tailwind 4 `@theme` in `globals.css`):
| Token | Value | Use |
|---|---|---|
| `--color-brand-50` | `#eff6ff` | selected rows, soft backgrounds |
| `--color-brand-100` | `#dbeafe` | badges, hover backgrounds |
| `--color-brand-600` | `#1d4ed8` | primary buttons, links, active nav |
| `--color-brand-700` | `#1e40af` | primary hover |
| `--color-brand-900` | `#172554` | sidebar background, login brand panel |
| neutrals | Tailwind `slate` scale | text `slate-900`, muted text `slate-600`, borders `slate-200`, page bg `slate-50` |
| success | Tailwind `emerald` (600 text, 50 bg) | confirmed, issued |
| warning | Tailwind `amber` (700 text, 50 bg) | not issued yet |
| danger | Tailwind `red` (600 text, 50 bg) | errors, cancelled, delete |
| `--radius-card` | `0.75rem` | cards, dialogs |
| `--radius-control` | `0.5rem` | buttons, inputs |
| font | Geist Sans (already in layout), Geist Mono for codes (booking code, ticket number, plate) | |

**Type scale**: page title `text-2xl font-semibold`, section title `text-lg font-semibold`, body `text-sm` (tables) / `text-base` (forms), labels `text-sm font-medium`, codes `font-mono`.

**Spacing**: 4 px grid; page padding `p-6` (desktop) / `p-4` (mobile); card padding `p-5`; gaps `gap-4` between cards, `gap-6` between sections.

**Layout shell**: sidebar 256 px, `brand-900` background, white text; menu items with icons (inline SVG), active item `bg-white/10` plus a left accent bar; content area `slate-50` with a max width of 1280 px.

**Role menus**:
- Admin: Dashboard, Users, Buses, Routes, Schedules, Reports.
- Seller: Dashboard, Search trips, Bookings, Sales, Buses (view only).

**Components** (`src/components/ui/`, functional, typed props):
| Component | Variants / notes |
|---|---|
| Button | `primary`, `secondary`, `danger`, `ghost`; sizes `sm`, `md`; `loading` state; renders `Link` when given `href` |
| Input, Select, Textarea | label above, help or error text below, `aria-invalid` and `aria-describedby` wired |
| Card | header (title, actions) and body |
| Table | header row, zebra hover, right aligned numbers, empty state slot |
| Badge | `neutral`, `brand`, `success`, `warning`, `danger` |
| Alert | `info`, `success`, `error`; `role="alert"` for errors |
| PageHeader | title, description, actions on the right |
| StatCard | label, big value, optional hint |
| EmptyState | icon, message, optional action |
| ConfirmDialog | native `<dialog>`, focus trapped, used before deletes and cancels |
| SeatGrid | see AC-6 |
| TicketCard | see AC-7 |

**States every page handles**: loading (skeleton or "Loading…" text), empty (EmptyState), error (Alert), success feedback after saves (Alert or inline message).

**Assets**: no image files. Icons and the bus illustration are inline SVG components in `src/components/icons.tsx`.

**Critical test scenarios**:
- Happy path: log in as each role, the sidebar shows that role's menu with the current page highlighted, verifies **AC-2**, **AC-3**.
- Keyboard: tab through the seat grid, select a seat with Enter or Space, verifies **AC-6**, **AC-8**.
- Print: open a ticket and print preview shows only the boarding pass on one page, verifies **AC-7**.

## Build plan

1. Write `design.md` and the `@theme` tokens in `src/app/globals.css`; set the app title and font in `src/app/layout.tsx`, satisfies **AC-1**.
2. Build the base components (Button, inputs, Card, Table, Badge, Alert, PageHeader, StatCard, EmptyState, ConfirmDialog) and the icon set, satisfies **AC-4**, **AC-8**.
3. Build the app shell (sidebar with role menus, mobile top bar), used by the admin and seller layouts, satisfies **AC-2**, **AC-3**.
4. Build the login page layout (split screen), satisfies **AC-5**. (The form logic belongs to the login feature.)
5. Build SeatGrid and TicketCard with print styles, satisfies **AC-6**, **AC-7**. (They get wired to data in the booking and ticket features.)

## Consequences

- **Easier**: every later page is assembled from the same pieces; consistent look in the demo video.
- **Harder**: no ready made complex widgets (date pickers use the native `<input type="date">`).
- **Watch**: keep status colors for meaning only, so badges stay readable.
