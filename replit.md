# BizControl - Business Management SaaS

## Overview

BizControl is a mobile-first SaaS web application designed for small shop owners to manage daily business operations. The app provides a simple, beginner-friendly interface for tracking sales, expenses, invoices, and daily cash reconciliation. The focus is on simplicity over complexity - this is not an ERP system, but a practical tool for basic shop management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Forms**: React Hook Form with Zod validation
- **PDF Generation**: jsPDF with jspdf-autotable for invoice PDFs

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript (ES modules)
- **Authentication**: Passport.js with local strategy, session-based auth using express-session
- **Password Hashing**: Node.js crypto module (scrypt)
- **API Design**: RESTful endpoints defined in shared route schemas with Zod validation

### Data Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Session Store**: connect-pg-simple for PostgreSQL session storage
- **Schema Location**: `shared/schema.ts` contains all table definitions

### Project Structure
```
├── client/           # React frontend
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── pages/        # Page components
│   │   └── lib/          # Utilities
├── server/           # Express backend
│   ├── auth.ts       # Authentication setup
│   ├── db.ts         # Database connection
│   ├── routes.ts     # API route handlers
│   └── storage.ts    # Data access layer
├── shared/           # Shared code between client/server
│   ├── schema.ts     # Drizzle database schema
│   └── routes.ts     # API route definitions with Zod schemas
```

### Build System
- **Development**: Vite dev server with HMR, tsx for running TypeScript
- **Production**: Vite builds frontend to `dist/public`, esbuild bundles server to `dist/index.cjs`
- **Database Migrations**: Drizzle Kit with `db:push` command

### Core Features
1. **Authentication**: User registration, login, logout with session management
2. **Dashboard**: Daily sales, expenses, profit summary with quick action buttons
3. **Transactions**: Record sales and expenses with descriptions and dates
4. **Invoices**: Create invoices with line items, track payment status, generate PDFs
5. **Daily Closing**: Cash reconciliation with expected vs actual cash tracking

## External Dependencies

### Database
- **PostgreSQL**: Primary database (connection via `DATABASE_URL` environment variable)
- **connect-pg-simple**: Session storage in PostgreSQL

### Third-Party Libraries
- **Radix UI**: Accessible component primitives for shadcn/ui
- **TanStack React Query**: Data fetching and caching
- **Drizzle ORM**: Type-safe database queries
- **jsPDF**: Client-side PDF generation for invoices
- **date-fns**: Date formatting and manipulation

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session encryption (defaults to fallback in development)

### Replit-Specific Integrations
- `@replit/vite-plugin-runtime-error-modal`: Error overlay in development
- `@replit/vite-plugin-cartographer`: Development tooling
- `@replit/vite-plugin-dev-banner`: Development banner