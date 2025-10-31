# BottleBill.app Design Guidelines

## Design Approach

**Reference-Based with Custom Theming**: Drawing inspiration from modern POS systems (Square, Toast) and utility-focused mobile apps (Uber Driver, DoorDash Merchant), combined with a distinctive bumblebee aesthetic to create a memorable, approachable interface for middle-age Hispanic operators.

**Core Design Principles:**
- Maximum touch-target clarity for outdoor/yard use
- Single-action simplicity ("tap once, it works")
- Visual feedback at every interaction
- Bilingual-first (not translated-second)
- Offline-ready visual states

---

## Typography

**Font Families:**
- Primary: Inter (weights: 400, 600, 700, 900)
- Accent/Headers: Poppins (weights: 700, 800) for section titles and big buttons
- Monospace: JetBrains Mono (500) for weights, dollar amounts, ticket numbers

**Hierarchy:**
- Hero Numbers (weights/amounts): text-5xl to text-7xl font-black (Poppins)
- Primary Actions: text-2xl font-bold (Poppins) - "COMPLETAR PAGO" / "COMPLETE PAYMENT"
- Section Headers: text-xl font-semibold (Inter)
- Body/Labels: text-base font-normal (Inter)
- Data Tables: text-sm font-mono (JetBrains Mono)
- Help Text: text-sm font-normal italic

---

## Layout System

**Spacing Primitives:** Tailwind units of **4, 6, 8, 12** (p-4, gap-6, my-8, px-12)
- Minimum touch targets: 56px (h-14 or min-h-14)
- Card padding: p-6 to p-8
- Section spacing: py-12 on mobile, py-16 on tablet+
- Gutter spacing: px-4 on mobile, px-6 on tablet, px-8 on desktop

**Grid Structure:**
- Mobile (base): Single column, full-width cards with gap-4
- Tablet (md:): Two-column for dashboards (grid-cols-2 gap-6)
- Desktop (lg:): Three-column max for reports (grid-cols-3 gap-8)
- Workflow screens: Always single-column focus (max-w-2xl mx-auto)

**Container Strategy:**
- Workflow screens (Buyer/Cashier): max-w-2xl mx-auto px-4
- Dashboards: max-w-7xl mx-auto px-6
- Reports/Tables: Full-width with horizontal scroll on mobile

---

## Component Library

### Primary Actions (Big Yellow Buttons)
- Height: min-h-16 on mobile, min-h-20 on tablet
- Full-width on mobile, max-w-md mx-auto on tablet+
- Rounded: rounded-xl
- Shadow: shadow-lg with hover:shadow-xl
- Text: text-2xl font-bold uppercase
- Icon + Text layout (icon size: 32px)

### Ticket Cards
- Rounded: rounded-2xl
- Padding: p-6
- Border: border-2 with state-dependent styling
- Shadow: shadow-md
- Three-section layout: Header (ticket #/time) | Body (line items) | Footer (totals/actions)

### Input Fields (Scale Weights)
- Height: h-20 on mobile for easy tapping
- Text size: text-3xl font-mono for entered values
- Rounded: rounded-lg
- Border: border-2
- Label above (text-sm font-semibold mb-2)
- Read-only fields (NET weight): Distinct styling with locked icon

### Navigation
- Bottom tab bar on mobile (5 icons max, h-16)
- Side drawer for role-specific menus on tablet+
- Role badge always visible (top-right corner)
- Language toggle prominent (flag icons)

### Data Tables (Reports)
- Sticky headers: sticky top-0
- Alternating row treatment for readability
- Horizontal scroll on mobile with scroll indicator
- Monospace for numeric columns (text-right)
- Export button fixed at top-right

### Signature Capture
- Canvas: Full-width, aspect-ratio-[3/2]
- Clear border: border-2 border-dashed
- Action buttons below: "Clear" (secondary) | "Confirm" (primary)
- Preview thumbnail shown after capture

### Modal/Overlays
- Full-screen on mobile
- Centered card (max-w-lg) on tablet+
- Backdrop: backdrop-blur-sm
- Close button: Top-right (size: 48px tap target)

### Alert/Notification Toasts
- Position: Fixed top-4 right-4 (mobile: top-0 left-0 right-0)
- Auto-dismiss: 5 seconds with progress bar
- Types: Success (checkmark) | Warning (exclamation) | Error (X)

### Loading States
- Bumblebee spinner animation (rotating hexagon with stripes)
- Skeleton screens for data tables
- Progress bars for uploads/sync (with percentage)

---

## Bumblebee Theme Aesthetic

**Character:**
- Friendly, industrious, organized
- Hexagonal patterns as accent elements (honeycomb borders, dividers)
- Stripe patterns for loading states and progress indicators
- Buzzing micro-animations (very subtle, 200ms max)

**Visual Motifs:**
- Hexagon icons for categories (ALUM, PET, GLASS)
- Honeycomb grid pattern for dashboard stat cards
- Animated bee path for successful transactions (flies across screen)
- Striped borders for "in-progress" states (parking, syncing)

**Imagery:**
- Illustrative bee character for empty states ("No tickets yet - start scanning!")
- Bee with clipboard for audit preparation screens
- Small bee icon for help tooltips

---

## Mobile-First Workflow Screens

### Buyer Screen (Ticket Creation)
- Camera viewfinder: Full-width hero (aspect-ratio-[4/3]) for ID scanning
- Auto-populated customer info: Large card below camera
- Material selection: Grid of large square buttons (grid-cols-2 gap-4, each min-h-24)
- Scale input: Dominant number pad interface
- Signature canvas: Full-width, prominent
- "PARK TICKET": Full-width yellow button at bottom (fixed position)

### Cashier Screen (Payment)
- Parked tickets: Vertical list of cards with swipe actions
- Selected ticket: Expanded card view (full details)
- Payment type toggles: Large radio-style buttons (Cash/Check)
- Signature verify: Side-by-side comparison (saved vs. new)
- "COMPLETE PAYMENT": Fixed bottom button (green variant)
- Void action: Secondary destructive button (requires manager PIN modal)

### Manager Dashboard
- Top metrics: Grid of honeycomb stat cards (today's total, pending, completed)
- Quick actions: Large icon buttons (4-up grid)
- Recent activity: Timeline view with timestamps
- Reports: List with PDF/email icons

### Audit Prep Screen
- Date range picker: Calendar interface (large touch targets)
- Report checklist: List with toggle switches (DR-6, DR-14, etc.)
- Preview: Scrollable report thumbnails
- "EXPORT PACKET": Primary action
- AI Chat: Floating action button (bottom-right, bee icon)

---

## Responsive Behavior

**Breakpoints:**
- Mobile: base (< 640px) - Single column, bottom nav, full-width actions
- Tablet: md (640px - 1024px) - Two-column dashboards, side nav option
- Desktop: lg (> 1024px) - Three-column reports, persistent side nav

**Touch vs. Click:**
- All interactive elements: min-h-12 minimum (48px)
- Primary actions on mobile: min-h-16 (64px)
- Hover states: Only on tablet+ (no hover on mobile)

---

## Accessibility & i18n

**Bilingual Design:**
- All buttons show both languages: "PARK / ESTACIONAR" (English primary, Spanish secondary smaller)
- Toggle allows flipping (Spanish primary)
- Icons universal (no language needed)

**Contrast:**
- Text on buttons meets WCAG AAA (4.5:1 minimum)
- Focus indicators: 3px outline with high contrast
- Error states: Icon + text (not color alone)

**Voice Feedback (optional enhancement):**
- Successful actions: Brief audio cue (cash register "cha-ching")
- Errors: Alert beep

---

## Animation Guidelines

**Micro-interactions (use sparingly):**
- Button press: Scale down (95%) on active state (100ms)
- Successful action: Checkmark fade-in with scale (300ms ease-out)
- Page transitions: Slide (200ms) for workflow progression
- Loading: Rotating hexagon (1s loop)

**No distracting animations:**
- Avoid auto-playing content
- No parallax scrolling
- No continuous animations (except loading states)

---

## Images

**Functional Images Only:**
- Customer ID scans: Displayed in ticket cards (thumbnail, 80px square)
- Material icons: SVG illustrations of bottles/cans (96px square)
- Empty states: Illustrated bee character (256px)
- Help/Tutorial: Step-by-step screenshots with annotations

**No Hero Images:**
- Application is utility-focused, not marketing
- Launch directly to login/workflow screen
- Backgrounds are solid or subtle hex pattern

---

## Offline States

**Visual Indicators:**
- Status bar: "Offline" badge (amber, top of screen)
- Sync queue: Counter badge on sync icon (shows pending items)
- Synced items: Checkmark indicator
- Pending items: Clock icon with amber highlight
- Failed items: Red X with retry button