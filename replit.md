# BottleBill.app

## Overview

BottleBill.app is a mobile-first Progressive Web Application (PWA) designed for California beverage container recycling centers. Its core purpose is to streamline recycling center operations while ensuring full compliance with California's beverage container redemption regulations (14 CCR §2530-§2550, PRC §14573.5). The application provides CalRecycle-compliant management tools for tracking customer transactions, managing materials inventory, processing payments, and generating audit-ready reports. It features a workflow-based design with distinct user roles and emphasizes bilingual support (English/Spanish) with offline capabilities. Key capabilities include customer ID scanning, weight-based and container-count transaction processing, digital signature capture, a parked ticket workflow, an audit trail with manager-level void controls, and AI-powered audit assistance.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Technology Stack

**Frontend:** React 18 (TypeScript), Vite, Wouter, TanStack Query, Tailwind CSS with shadcn/ui, PWA-enabled.
**Backend:** Node.js with Express (TypeScript), RESTful API, session-based authentication.
**Database:** PostgreSQL (Neon serverless), Drizzle ORM.

### Design System

**UI Framework:** Tablet-optimized high-visibility interface with pure black backgrounds and bright yellow borders/text for outdoor sun readability. Large touch-friendly buttons (minimum 60px targets) optimized for tablet operation.
**Color System:** Pure black (#000000) backgrounds, bright yellow (#FFD700) borders/accents, high-contrast text for full-sun visibility. All containers wrapped in yellow borders.
**Typography:** Large bold numbers (48px+) for weights/amounts, medium (24px) for labels, Inter/Poppins/JetBrains Mono fonts.
**Layout:** Tablet-first responsive design with role-based home screens (Owner/Manager 4x4 grid, Buyer/Cashier 3x2 grid, Buyer 2x2 grid). Hybrid navigation: desktop sidebar + tablet/mobile bottom nav. Two-panel ticket interface (65% line items, 35% material selection/number pad).
**Internationalization:** Context-based i18n provider with JSON translation files (en.json, es.json), LocalStorage persistence, and real-time language switching.

### Database Schema

**Multi-tenant Architecture:** `tenants` table for organizations, `tenantId` in all transactional tables.
**User Management:** Role-based access control (saas_admin, rc_owner, rc_manager, rc_buyer, rc_cashier) with manager PIN for void operations, bcrypt-hashed passwords, and concurrent login prevention (activeSessionId tracking). Sessions enforced via device fingerprinting with WebSocket-based logout notifications.
**Core Entities:** `customers`, `materials` (CalRecycle 2025 catalog, 44 materials grouped by category), `tickets` (transaction workflow with PayPal/Venmo payment tracking), `ticketLines`, `shipments`, `auditTrail`, `paymentSettings` (e-payment configuration), `printerSettings` (Star Micronics MC3 BT pairing).
**Materials Catalog:** 44 CalRecycle 2025 materials covering plastics, metals, glass, and WDS. Materials have basis types (SW for Scrap Weight, SC for Small/Large Container, SP for Special Processing). Role-based editing (rc_owner/rc_manager only) with audit logging.

### API Architecture

**Authentication:** POST `/api/auth/login` for session-based login.
**Resource Endpoints:** `/api/customers`, `/api/materials`, `/api/tickets` (lifecycle, parked queue), `/api/reports/*`, `/api/dashboard/stats`, `/api/audit/chat` (AI assistant).
**Validation:** Zod schemas for runtime type checking, aligned with Drizzle.

### Workflow Design

**Buyer Station:** Customer ID scanning, grouped material selection (category → product → number pad entry), AI-powered material detection via camera, sequential weight entry (Gross → Tare → Net auto-calc), on-screen number pad (no tablet keyboard), digital signature, parked ticket creation.
**Cashier Terminal:** Review and complete parked tickets, signature verification, multi-payment options (Cash, PayPal Payouts, manual Venmo confirmation), e-payment threshold logic, manager PIN for voids.
**Audit Preparation:** Date range selection, multi-report export (DR-6, DR-14, Receipt Log, Shipping), AI chat assistant for guidance, PDF/CSV export.

### State Management

**Server State:** TanStack Query for API interactions, background refetching, optimistic updates, query invalidation.
**Local State:** React hooks for UI state, LocalStorage for session/language.
**Real-time Updates:** Polling for dashboards and cashier terminal.

### Compliance Features

**CalRecycle Audit:** 3-year record retention, signature capture for transactions >$100, manager-only voids, immutable audit log, DR-6/DR-14 report matching.
**Security:** Manager PIN, audit trail, session-based auth, role-based access control, no client-side credential storage beyond session.

### Build and Deployment

**Development:** `npm run dev` (Vite + Express), TypeScript checking, Drizzle Kit for migrations.
**Production:** `npm run build` (Vite + esbuild), `npm start` (serves production build).
**Hosting:** Designed for Replit deployment with Replit-specific plugins and environment variable injection via Secrets.

## External Dependencies

**Database:** Neon Serverless PostgreSQL.
**AI Integration:** Replit AI Integrations service (GPT-5 vision model for material detection from scale photos).
**Payment Processing:** PayPal Payouts API (`@paypal/payouts-sdk`) for customer e-payments, manual Venmo confirmation workflow.
**Printer Integration:** Star Micronics WebPRNT SDK (browser-to-printer via StarWebPRNT Browser app) + CloudPRNT fallback (server-to-printer polling).
**Real-time Communication:** WebSocket (`ws`) for concurrent login prevention and session management.
**UI Component Libraries:** Radix UI primitives, shadcn/ui, Lucide React (iconography).
**Form and Validation:** React Hook Form with Zod resolvers, Drizzle-Zod.
**Styling:** Tailwind CSS (black/yellow high-vis theme), PostCSS, Class Variance Authority.
**Development Tools:** tsx, esbuild, Drizzle Kit.