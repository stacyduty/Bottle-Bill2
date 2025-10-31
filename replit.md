# BottleBill.app

## Overview

BottleBill.app is a mobile-first Progressive Web Application (PWA) designed for California beverage container recycling centers. The system provides CalRecycle-compliant management tools for tracking customer transactions, managing materials inventory, processing payments, and generating audit-ready reports. The application follows a workflow-based design with distinct user roles (Buyer, Cashier, Manager, Owner) and emphasizes bilingual support (English/Spanish) with offline capabilities for outdoor/yard use scenarios.

**Core Purpose:** Streamline recycling center operations while maintaining full compliance with California's beverage container redemption regulations (14 CCR §2530-§2550, PRC §14573.5).

**Key Features:**
- Customer ID scanning and data capture
- Weight-based and container-count transaction processing
- Digital signature capture for compliance
- Parked ticket workflow (Buyer → Cashier)
- Audit trail with manager-level void controls
- CalRecycle report generation (DR-6, DR-14, Receipt Logs)
- AI-powered audit assistance
- Bilingual UI (English/Spanish toggle)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Technology Stack

**Frontend:**
- React 18 with TypeScript
- Vite for build tooling and development
- Wouter for client-side routing
- TanStack Query (React Query) for server state management
- Tailwind CSS with shadcn/ui component library
- PWA-enabled with offline support

**Backend:**
- Node.js with Express
- TypeScript throughout the stack
- RESTful API architecture
- Session-based authentication with bcrypt password hashing

**Database:**
- PostgreSQL via Neon serverless
- Drizzle ORM for type-safe database queries
- Schema-first design with migrations support

### Design System

**UI Framework:** Custom-themed shadcn/ui components with "New York" style variant, featuring:
- Custom color system with HSL-based theming
- Neutral base colors (0° hue, 0% saturation)
- Primary accent: Yellow/gold (45° hue, 100% saturation, 51% lightness)
- Support for light/dark modes via CSS custom properties
- Custom border radius: 9px (lg), 6px (md), 3px (sm)

**Typography Hierarchy:**
- Primary: Inter (400, 600, 700, 900 weights)
- Accent: Poppins (700, 800 for headers and big buttons)
- Monospace: JetBrains Mono (500 for weights/amounts/ticket numbers)
- Additional fonts loaded: Architects Daughter, DM Sans, Fira Code, Geist Mono

**Layout Strategy:**
- Mobile-first responsive design
- Minimum touch targets: 56px (h-14)
- Spacing units: 4, 6, 8, 12 (Tailwind scale)
- Single-column focus for workflows (max-w-2xl)
- Multi-column grids for dashboards (up to 3 columns on desktop)
- Bottom navigation for mobile, sidebar for desktop

**Internationalization:**
- Context-based i18n provider
- JSON translation files (en.json, es.json)
- LocalStorage persistence of language preference
- Real-time language switching without page reload

### Database Schema

**Multi-tenant Architecture:**
- `tenants` table: Recycling center organizations with RC numbers
- All transactional tables include `tenantId` for data isolation

**User Management:**
- Role-based access control: saas_admin, rc_owner, rc_manager, rc_buyer, rc_cashier
- Manager PIN for void operations
- Bcrypt-hashed passwords

**Core Entities:**
- `customers`: Driver license scans, address info, transaction history linkage
- `materials`: Material codes (PETE, HDPE, ALUM, etc.) with rates and basis types (SW/SC/SP)
- `tickets`: Transaction records with status workflow (parked → completed → voided)
- `ticketLines`: Line items linking materials, weights, containers, and amounts
- `shipments`: Shipping records for processor submissions
- `auditTrail`: Comprehensive audit logging for CalRecycle compliance

**Material Basis Types:**
- SW (Scrap Weight): Weight-based pricing
- SC (Small/Large Container): Count-based with $0.05/$0.10 CRV rates
- SP (Special Processing): $0 rate for non-standard materials

### API Architecture

**Authentication:**
- POST `/api/auth/login`: Username/password validation, returns user object
- Session-based (no JWT) with secure cookie handling

**Resource Endpoints:**
- `/api/customers`: CRUD operations with driver license lookup
- `/api/materials`: Material catalog management
- `/api/tickets`: Ticket lifecycle (create, park, complete, void, clone)
- `/api/tickets/parked`: Real-time parked ticket queue for cashier
- `/api/reports/*`: Report generation endpoints
- `/api/dashboard/stats`: Real-time statistics aggregation
- `/api/audit/chat`: AI assistant integration for CalRecycle guidance

**Validation:**
- Zod schemas for runtime type checking
- Schema alignment with Drizzle database types

### Workflow Design

**Buyer Station Flow:**
1. Scan CA driver license → auto-populate customer data
2. Add material lines with gross/tare/net weights or container counts
3. Capture customer signature on-screen
4. Park ticket → sends to cashier queue with audit trail entry

**Cashier Terminal Flow:**
1. Review parked tickets (auto-refresh every 5 seconds)
2. Verify customer signature and line items
3. Capture cashier signature
4. Select payment method (cash/check) and complete transaction
5. Optional: Void with manager PIN, reason, and automatic cloning

**Audit Preparation:**
- Date range selection for report generation
- Multi-report export (DR-6, DR-14, Receipt Log, Shipping)
- AI chat assistant for CalRecycle audit process guidance
- PDF/CSV export capabilities

### State Management Strategy

**Server State:**
- TanStack Query for all API interactions
- Automatic background refetching for real-time data
- Optimistic updates with rollback on failure
- Query invalidation after mutations

**Local State:**
- React hooks (useState, useContext) for UI state
- LocalStorage for user session and language preference
- Form state managed per-component (no global form library)

**Real-time Updates:**
- Polling-based refresh (5-10 second intervals) for dashboard and cashier terminal
- No WebSocket implementation (intentional simplicity)

### Compliance Features

**CalRecycle Audit Requirements:**
- 3-year record retention (managed via database)
- Signature capture for all transactions >$100 (PRC §14573.5)
- Manager-only void operations with audit trail
- Immutable audit log entries (no post-edit capability)
- Export matching for DR-6/DR-14 reports

**Security Measures:**
- Manager PIN for sensitive operations
- Audit trail for all ticket state changes
- Session-based authentication
- Role-based access control
- No client-side credential storage beyond session token

### Build and Deployment

**Development:**
- `npm run dev`: Vite dev server with HMR + Express backend
- TypeScript type checking via `npm run check`
- Database migrations: `npm run db:push` (Drizzle Kit)

**Production:**
- `npm run build`: Vite frontend build + esbuild backend bundle
- `npm start`: Serves production build via Express
- Static assets served from `dist/public`
- Environment variables: DATABASE_URL, AI_INTEGRATIONS_OPENAI_API_KEY

**Hosting Platform:**
- Designed for Replit deployment
- Replit-specific plugins: cartographer, dev-banner, runtime error overlay
- Environment variable injection via Replit Secrets

## External Dependencies

**Database:**
- Neon Serverless PostgreSQL (via `@neondatabase/serverless`)
- WebSocket constructor override for serverless compatibility
- Connection pooling via `pg` Pool

**AI Integration:**
- Replit AI Integrations service (OpenAI-compatible API)
- GPT-5 model for CalRecycle audit assistance
- Environment variables: AI_INTEGRATIONS_OPENAI_BASE_URL, AI_INTEGRATIONS_OPENAI_API_KEY

**UI Component Libraries:**
- Radix UI primitives (26+ components: dialog, dropdown, select, etc.)
- shadcn/ui configuration with custom theming
- Lucide React for iconography

**Form and Validation:**
- React Hook Form with Zod resolvers
- Drizzle-Zod schema integration for type safety

**Styling:**
- Tailwind CSS with PostCSS
- Custom CSS variables for theming
- Class variance authority for component variants

**Third-party Services (Implied but not yet implemented):**
- Bluetooth thermal printing (mentioned in design docs)
- SendGrid email integration (mentioned for audit alerts)
- Camera API for barcode scanning (driver license)

**Development Tools:**
- tsx for TypeScript execution in development
- esbuild for production backend bundling
- Drizzle Kit for database migrations
- Vite plugins for Replit integration