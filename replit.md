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

**UI Framework:** Custom-themed shadcn/ui components ("New York" style) with a custom HSL-based color system (yellow/gold accent), light/dark modes, and custom border radii.
**Typography:** Primary (Inter), Accent (Poppins), Monospace (JetBrains Mono).
**Layout:** Mobile-first responsive design with minimum touch targets, specific spacing units, single-column focus for workflows, and multi-column grids for dashboards. Bottom navigation for mobile, sidebar for desktop.
**Internationalization:** Context-based i18n provider with JSON translation files (en.json, es.json), LocalStorage persistence, and real-time language switching.

### Database Schema

**Multi-tenant Architecture:** `tenants` table for organizations, `tenantId` in all transactional tables.
**User Management:** Role-based access control (saas_admin, rc_owner, rc_manager, rc_buyer, rc_cashier) with manager PIN for void operations and bcrypt-hashed passwords.
**Core Entities:** `customers`, `materials` (CalRecycle 2025 catalog, 44 materials), `tickets` (transaction workflow), `ticketLines`, `shipments`, `auditTrail`.
**Materials Catalog:** 44 CalRecycle 2025 materials covering plastics, metals, glass, and WDS. Materials have basis types (SW for Scrap Weight, SC for Small/Large Container, SP for Special Processing). Role-based editing (rc_owner/rc_manager only) with audit logging.

### API Architecture

**Authentication:** POST `/api/auth/login` for session-based login.
**Resource Endpoints:** `/api/customers`, `/api/materials`, `/api/tickets` (lifecycle, parked queue), `/api/reports/*`, `/api/dashboard/stats`, `/api/audit/chat` (AI assistant).
**Validation:** Zod schemas for runtime type checking, aligned with Drizzle.

### Workflow Design

**Buyer Station:** Customer ID scanning, material entry (weight/count), digital signature, parked ticket creation.
**Cashier Terminal:** Review and complete parked tickets, signature verification, payment processing, manager PIN for voids.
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
**AI Integration:** Replit AI Integrations service (OpenAI-compatible API, GPT-5 model).
**UI Component Libraries:** Radix UI primitives, shadcn/ui, Lucide React (iconography).
**Form and Validation:** React Hook Form with Zod resolvers, Drizzle-Zod.
**Styling:** Tailwind CSS, PostCSS, Class Variance Authority.
**Development Tools:** tsx, esbuild, Drizzle Kit.