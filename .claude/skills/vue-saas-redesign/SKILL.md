---
name: vue-saas-redesign
description: Redesign a Vue 3 application's UI into a modern SaaS-style interface with a left vertical sidebar, a consistent design-token and spacing system, and a polished professional look. Use this skill when asked to redesign, modernize, restyle or re-layout a Vue 3 app, or to replace a top navigation bar with a sidebar.
---

# Vue 3 SaaS Redesign

Turn a Vue 3 app with a top navigation bar into a SaaS-style shell: a vertical sidebar on the left, a single content column, a token-driven spacing and colour system, and consistent shared primitives (cards, tables, badges, buttons). Behaviour, routes, data and i18n keys stay the same. Only presentation and layout change.

## Ground Rules

- **No emojis** in the UI. Icons are inline SVG.
- **Keep the existing palette family** (slate neutrals, blue primary, green/blue/yellow/red status). Do not introduce a new brand colour unless the user asks.
- **Composition API only.** Do not mix Options and Composition API in one component.
- **Delegate `.vue` work to `vue-expert`.** Any time you create a `.vue` file or make a significant change to one, hand it to the `vue-expert` subagent. Use `code-reviewer` after large changes.
- **Preserve behaviour:** route paths, `t()` keys, composables (filters, auth), API calls and data logic, modal open/close events, and dropdown blur-close timing.
- **Comment non-obvious logic** (sticky offsets, z-index choices, breakpoint decisions).
- **Work on a branch.** Use `git checkout -b <name>` locally. Never commit credentials, `.npmrc` or lockfiles that the repo has excluded.
- **Browser checks use Playwright MCP** (`mcp__playwright__*`) against the running app.

## Phase 0: Preflight

1. Start the servers with the project's `/start` command (frontend on port 3000, API on port 8001).
2. Create a branch: `git checkout -b redesign/sidebar-shell`.
3. Capture baseline screenshots of every route at two widths, so you can compare later:
   - 1440px desktop
   - 390px mobile

   Use `browser_resize`, then `browser_navigate` and `browser_take_screenshot` for each route.

## Phase 1: Audit

Before editing, grep for the things a redesign usually breaks. Record a short findings list.

```bash
# Top-nav and shell
grep -rn "top-nav\|nav-tabs\|nav-container" client/src
# Sticky and fixed positioning with hardcoded offsets
grep -rn "position: sticky\|position:sticky\|position: fixed\|top: [0-9]*px" client/src
# Width containers that will fight a sidebar
grep -rn "max-width" client/src
# Full viewport heights
grep -rn "100vh\|100vw" client/src
# Dropdowns anchored below their trigger (clip at the bottom of a sidebar)
grep -rn "top: calc(100%" client/src
# z-index inventory
grep -rn "z-index" client/src
# Global class names redefined in scoped blocks (duplicates)
grep -rln "\.page-header\|\.stat-card\|\.badge" client/src
# Off-palette colours
grep -rn "#667eea\|#764ba2\|#8b5cf6" client/src
# Hardcoded radii and shadows (candidates for tokens)
grep -rhoE "border-radius: *[0-9.]+px|box-shadow: *[^;]+" client/src | sort | uniq -c | sort -rn | head -20
# Media queries (usually none in a desktop-only app)
grep -rn "@media" client/src
# Nav labels that lack an i18n key
grep -rn "router-link" client/src
```

Summarise the output as: layout blockers, z-index map, duplicate styles, off-palette colours, missing translation keys.

## Phase 2: Design Tokens

Add one global `:root` block (in the global stylesheet, `client/src/App.vue` in this project). Replace magic numbers with tokens, starting with shared primitives.

```css
:root {
  /* Neutrals (slate) */
  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-text: #0f172a;
  --color-text-muted: #64748b;
  --color-text-subtle: #94a3b8;

  /* Brand and status */
  --color-primary: #2563eb;
  --color-primary-soft: #eff6ff;
  --color-success: #10b981;
  --color-warning: #f59e0b;
  --color-danger: #dc2626;
  --color-info: #3b82f6;

  /* Radius */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-pill: 9999px;

  /* Shadow */
  --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.06);
  --shadow-lg: 0 10px 25px rgba(15, 23, 42, 0.1);

  /* Spacing (4px base) */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;

  /* Type */
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;

  /* Layout */
  --sidebar-width: 240px;
  --content-max: 1400px;
  --topbar-height: 56px;

  /* Z-index scale: sidebar sits below dropdowns (1000) and modals (1000/2000) */
  --z-sidebar: 50;
  --z-topbar: 60;
  --z-dropdown: 1000;
  --z-modal: 2000;
}
```

Notes:
- Keep the existing modal z-indexes (1000 and 2000). The sidebar must stay below them so modals render on top.
- Pick one font stack and load it. If you use Inter, add the font link in `index.html`. Otherwise do not name a font that is not loaded.
- Migrate in this order: shared primitives, then the shell, then views. This keeps each step reviewable.

## Phase 3: App Shell

Replace the top nav with a row layout: sidebar plus content. The sidebar is viewport-height and scrolls on its own. The content column scrolls.

```css
.app-shell {
  display: flex;
  min-height: 100vh;
  background: var(--color-bg);
}

.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;               /* sticky element stays in view while content scrolls */
  width: var(--sidebar-width);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  z-index: var(--z-sidebar);
  overflow-y: auto;
}

.content-column {
  flex: 1;
  min-width: 0;                /* lets wide tables shrink instead of pushing the sidebar */
  display: flex;
  flex-direction: column;
}

.content-inner {
  width: 100%;
  max-width: var(--content-max);
  margin: 0 auto;
  padding: var(--space-6) var(--space-8);
}
```

Why `min-width: 0`: flex children default to `min-width: auto`, so a wide table would stretch the column past the viewport. Setting it to 0 lets the table's own `overflow-x: auto` take over.

### Sidebar anatomy

1. **Brand block** at the top: logo mark, product name (`t('nav.companyName')`) and subtitle (`t('nav.subtitle')`).
2. **Nav list**: one `router-link` per route, each with an icon and a label.
3. **Footer**: language switcher and profile menu. Put these last so the most-used items stay at the top.

```vue
<aside class="sidebar">
  <div class="sidebar-brand">
    <span class="brand-mark" aria-hidden="true">IM</span>
    <div>
      <div class="brand-name">{{ t('nav.companyName') }}</div>
      <div class="brand-sub">{{ t('nav.subtitle') }}</div>
    </div>
  </div>

  <nav class="sidebar-nav" aria-label="Main">
    <router-link
      v-for="item in navItems"
      :key="item.path"
      :to="item.path"
      class="nav-item"
      active-class="is-active"
    >
      <!-- Inline SVG, no icon library, no emojis -->
      <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path :d="item.icon" />
      </svg>
      <span>{{ t(item.labelKey) }}</span>
    </router-link>
  </nav>

  <div class="sidebar-footer">
    <LanguageSwitcher />
    <ProfileMenu @show-profile-details="..." @show-tasks="..." />
  </div>
</aside>
```

Pass the nav items from a constant array, so labels and icons live in one place:

```js
const navItems = [
  { path: '/',          labelKey: 'nav.overview',       icon: 'M3 12l9-9 9 9M5 10v10h14V10' },
  { path: '/inventory', labelKey: 'nav.inventory',      icon: 'M3 7l9-4 9 4v10l-9 4-9-4V7zM3 7l9 4 9-4M12 11v10' },
  { path: '/orders',    labelKey: 'nav.orders',         icon: 'M6 2h12v20l-3-2-3 2-3-2-3 2V2z' },
  { path: '/spending',  labelKey: 'nav.finance',        icon: 'M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6' },
  { path: '/demand',    labelKey: 'nav.demandForecast', icon: 'M3 17l6-6 4 4 8-8M14 7h7v7' },
  { path: '/reports',   labelKey: 'nav.reports',        icon: 'M4 4h16v16H4zM8 16v-4M12 16V8M16 16v-6' },
]
```

Icon rules: 24px viewBox, `stroke="currentColor"`, `fill="none"`, `stroke-width="1.75"`, rounded caps and joins. Set the stroke and fill on the `<svg>` element with CSS, not on each path.

### Active state and nav styling

```css
.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
  transition: background 0.15s, color 0.15s;
}
.nav-item:hover { background: #f1f5f9; color: var(--color-text); }
.nav-item.is-active {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
.nav-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
```

Do not carry over the horizontal `.active::after` underline. It was built for a bottom bar and looks wrong in a sidebar.

### Filter bar placement

The filter bar is currently a sticky strip under the top nav, with `top: 70px`. In the shell, move it into `.content-column`, above the router view, and make it sticky at `top: 0` inside that column. Keep it mounted once so the filter state persists across routes.

```css
/* Comment: sticky inside the content column; top offset is 0 because the
   sidebar is a sibling, not a header above the content. */
.filters-bar {
  position: sticky;
  top: 0;
  z-index: var(--z-topbar);
}
```

### Dropdowns in the sidebar footer

Dropdowns anchored below their trigger clip at the bottom of the sidebar. In the footer, open them upward or to the right:

```css
/* Comment: the footer sits at the bottom of the sidebar, so the menu must open upward. */
.profile-menu-dropdown {
  top: auto;
  bottom: calc(100% + var(--space-2));
  left: 0;
  right: auto;
  z-index: var(--z-dropdown);
}
```

Keep the existing blur-close behaviour (200ms timeout) and the `@mousedown.prevent` on items. These prevent the menu from closing before a click registers.

## Phase 4: Mobile Drawer

Use one breakpoint, 768px. Below it, the sidebar becomes an off-canvas drawer.

```css
@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    height: 100dvh;
    transform: translateX(-100%);
    transition: transform 0.2s ease;
    box-shadow: var(--shadow-lg);
  }
  .sidebar.is-open { transform: translateX(0); }
  .content-inner { padding: var(--space-4); }
  .filters-bar { flex-wrap: wrap; }
}
```

Behaviour:
- A slim top bar (`--topbar-height`) with a menu toggle button, shown only below 768px.
- A backdrop behind the open drawer. Clicking it closes the drawer.
- Close on route change (watch `$route.fullPath`) and on Escape.

```js
// Composable sketch: keep the open state in one place
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

export function useDrawer() {
  const isOpen = ref(false)
  const route = useRoute()

  // Comment: close the drawer after navigating, so the user lands on content, not a covered page
  watch(() => route.fullPath, () => { isOpen.value = false })

  const toggle = () => { isOpen.value = !isOpen.value }
  const close = () => { isOpen.value = false }
  return { isOpen, toggle, close }
}
```

Check the filter bar on narrow screens. Let it wrap, or collapse it behind a button. Do not let it overflow the viewport.

## Phase 5: Shared Primitives

Restyle the shared classes in one place, then delete the duplicates in views so the global versions win.

- **Page header:** a title, an optional subtitle, and an optional action slot on the right.
- **Card:** `--color-surface`, 1px `--color-border`, `--radius-lg`, `--shadow-xs`, padding `--space-5`.
- **Stat card:** a card with a muted label and a large value. Keep status variants (`success`, `warning`, `danger`, `info`) as a left accent border.
- **Table:** sticky header row, muted uppercase `th`, `--color-border` row dividers, and `.table-container { overflow-x: auto }`.
- **Badge:** pill shape (`--radius-pill`), small text, background tinted from the status colour. Keep the status colour meaning: green is good, blue is info, yellow is attention, red is problem.
- **Buttons:** one set of classes, used everywhere:
  - `.btn` base
  - `.btn-primary`: `--color-primary` background, white text
  - `.btn-secondary`: surface background, border
  - `.btn-ghost`: no background, muted text
  - `.btn-icon`: square, for icon-only buttons
- **Form controls:** `select` and `input` share one style, with a focus ring from `--color-primary` at low opacity.

Replace off-palette gradients (`#667eea`/`#764ba2`, `#8b5cf6`) with flat slate or primary colours. Keep gradients only where they carry meaning, such as a progress bar.

## Pitfalls

- **Horizontal nav leftovers:** remove `margin-left: auto` rules, the `::after` underline, and any `nav-container` padding tuned for a top bar.
- **Hardcoded top offsets:** any `top: 70px` or similar comes from the old nav height. Find and replace them.
- **Dropdowns in the sidebar:** they must open upward or to the right. Downward menus clip.
- **Z-index:** the sidebar (`--z-sidebar`) must stay below dropdowns (1000) and modals (1000/2000). Test a modal opened from the sidebar footer.
- **Wide grids:** a grid with a large `minmax()` minimum (for example 450px) gets cramped once the sidebar takes 240px. Lower the minimum or use `auto-fit` with a smaller floor.
- **Max-width containers:** a `max-width` plus `margin: 0 auto` on the page wrapper is fine, but on the sidebar it is not. Apply it only to `.content-inner`.
- **i18n:** every new nav or UI string needs a key in every locale file. Add `nav.reports` to both `en` and `ja`. A missing key falls back to the raw key name, which looks broken.
- **Data and API:** do not change request params, response handling or the task merge logic while restyling.
- **Unrouted views:** check the router before touching a view. A file that is not routed (for example `Backlog.vue` in this project) is not part of the nav and should not get nav treatment.

## Phase 6: Verify

1. `npm run build` in `client/` completes with no errors.
2. Playwright screenshots of every route at 1440px and 390px. Compare them with the baseline from Phase 0.
3. Browser console has no errors on any route (`browser_console_messages`).
4. Filters still change the data on Dashboard, Inventory and Orders.
5. The profile and language dropdowns open fully visible from the sidebar footer.
6. A modal opened from the sidebar footer (Profile details, Tasks) renders above the sidebar.
7. Below 768px, the drawer opens from the toggle, closes on backdrop click, closes on Escape, and closes after navigation.
8. Run `code-reviewer` over the changed files.

## Repo Notes (this project only)

These apply to the Factory Inventory Management app and are a checklist, not general rules:

- `client/src/App.vue`: the shell and global CSS. Holds the top nav, `.main-content`, and all shared classes (`.page-header`, `.card`, `.stat-card`, `.table-container`, `.badge*`).
- `client/src/components/FilterBar.vue`: sticky at `top: 70px`. Move into the content column and set `top: 0`.
- `client/src/components/ProfileMenu.vue` and `LanguageSwitcher.vue`: dropdowns open downward. Flip them upward for the sidebar footer.
- `client/src/locales/en.js` and `client/src/locales/ja.js`: add `nav.reports`. The Reports link is currently hardcoded English.
- `client/src/views/Reports.vue`, `Inventory.vue`, `Dashboard.vue`: redefine shared classes in scoped blocks (`.card`, `.stat-card`, `.badge`, `.page-header`). Delete the copies.
- `client/src/components/TasksModal.vue` and `Dashboard.vue`: off-palette purple gradient (`#667eea`/`#764ba2`). Replace it.
- `client/src/views/Backlog.vue`: not routed and not in the nav. Leave it out of the redesign.
- The `client/CLAUDE.md` guidance asks for scoped styles and CSS variables. The global `:root` tokens and scoped view styles satisfy both.

## Report Format

When finished, report:

- What changed: shell, tokens, primitives, drawer, icons.
- Files touched, with a note on which were delegated to `vue-expert`.
- Screenshots compared (before and after, both widths).
- Any follow-ups not done, for example an accessibility pass (ARIA on nav, `aria-current`, focus-visible styles) or a collapsible desktop icon rail.
