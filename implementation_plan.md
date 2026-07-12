# TimeSync — Implementation Plan

A full-stack web app for distributed teams to coordinate across time zones. Users set their IANA time zone once, and every time they enter is auto-converted for whoever is viewing — teammates, meeting invitees, or anyone with a shared link.

---

## Senior Dev Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **App type** | Full-stack web app | Shareable links, team rosters, real-time clocks all need a persistent backend. Browser extension is a stretch feature. |
| **Frontend** | React 19 + Vite | Fast dev server, excellent ecosystem, easy to add routing and state management |
| **Backend** | Node.js + Express (modular services) | NestJS adds ceremony for MVP. Express with clean service separation gives us the same architecture without the boilerplate. Easy to migrate to NestJS later if needed. |
| **ORM** | Prisma | Type-safe, great PostgreSQL support, auto-migrations, `DateTime` maps to `timestamptz` natively |
| **Time engine** | Luxon (both client & server) | Wraps IANA tzdata correctly, handles DST, half-hour offsets, and date-line crossovers. Shared across the stack for consistency. |
| **Auth (MVP)** | JWT with email/password | Google OAuth is ideal but adds OAuth app setup overhead. MVP uses bcrypt + JWT. OAuth is a fast follow. |
| **Real-time** | Socket.IO | Battle-tested WebSocket lib, handles reconnection, works behind proxies, built-in room support for team channels |
| **Styling** | Vanilla CSS, dark-mode-first | Premium glassmorphism aesthetic, smooth animations, no framework bloat |
| **Monorepo** | Single repo, `/client` + `/server` | Simple, one `npm run dev` starts both. Can split later. |

---

## User Review Required

> [!IMPORTANT]
> **Auth strategy**: MVP uses email/password + JWT for speed. Google/Microsoft OAuth is planned as a fast-follow. This avoids blocking on OAuth app registration and consent screen setup. Approve?

> [!IMPORTANT]
> **Database**: This plan assumes you have PostgreSQL and Redis available locally (or via Docker). I'll include a `docker-compose.yml` to spin them up. Confirm you have Docker installed, or I'll provide SQLite fallback for local dev.

> [!IMPORTANT]
> **Deployment**: MVP is local-first. No cloud deployment in Phase 1. We'll containerize and add deployment config in a later phase. OK?

---

## Open Questions

> [!NOTE]
> **Working hours default**: The schema has `work_start_local` / `work_end_local`. Should the default be 9:00–17:00, or should we detect from locale?

> [!NOTE]
> **Shared link expiry**: Architecture mentions "optionally expire after N days." Should MVP links expire (e.g., 30 days), or live forever?

---

## Project Structure

```
timesync/
├── client/                          # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/                  # Icons, images
│   │   ├── components/              # Reusable UI components
│   │   │   ├── Layout/              # App shell, nav, sidebar
│   │   │   ├── TimeConverter/       # Core converter widget
│   │   │   ├── TeamRoster/          # Team overview with live clocks
│   │   │   ├── MeetingFinder/       # Overlap window picker
│   │   │   ├── SharedTime/          # Shareable time link view
│   │   │   └── common/              # Buttons, inputs, modals, toasts
│   │   ├── contexts/                # Auth, Theme, Socket contexts
│   │   ├── hooks/                   # useAuth, useSocket, useTimezone
│   │   ├── pages/                   # Route-level page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── TeamView.jsx
│   │   │   ├── SharedTimePage.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Signup.jsx
│   │   ├── services/                # API client (axios/fetch wrappers)
│   │   ├── utils/                   # Time formatting, tz helpers
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css                # Design system, global styles
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── server/                          # Node.js + Express backend
│   ├── prisma/
│   │   └── schema.prisma            # Database schema
│   ├── src/
│   │   ├── services/                # Business logic layer
│   │   │   ├── userService.js
│   │   │   ├── conversionService.js # Core tz logic (stateless)
│   │   │   ├── teamService.js
│   │   │   └── sharedTimeService.js
│   │   ├── routes/                  # Express route handlers
│   │   │   ├── userRoutes.js
│   │   │   ├── conversionRoutes.js
│   │   │   ├── teamRoutes.js
│   │   │   └── sharedTimeRoutes.js
│   │   ├── middleware/              # Auth, error handling, rate limiting
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── socket/                  # Socket.IO event handlers
│   │   │   └── teamClock.js
│   │   ├── utils/                   # Helpers
│   │   │   └── timezone.js
│   │   └── index.js                 # Express app entry point
│   ├── package.json
│   └── .env.example
│
├── docker-compose.yml               # PostgreSQL + Redis
├── .gitignore
└── README.md
```

---

## Proposed Changes — Phased Build

### Phase 1: Foundation & Infrastructure

#### [NEW] `docker-compose.yml`
- PostgreSQL 16 container on port 5432
- Redis 7 container on port 6379
- Persistent volumes for data

---

#### [NEW] `server/package.json`
- Dependencies: `express`, `prisma`, `@prisma/client`, `luxon`, `socket.io`, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`, `express-rate-limit`, `uuid`
- Dev dependencies: `nodemon`, `prisma`

#### [NEW] `server/prisma/schema.prisma`
Database schema matching your architecture doc:
```prisma
model User {
  id            String   @id @default(uuid())
  name          String
  email         String   @unique
  passwordHash  String
  homeTimezone  String   // IANA name e.g. 'Europe/Berlin'
  workStartLocal String  @default("09:00")  // TIME as string
  workEndLocal   String  @default("17:00")
  createdAt     DateTime @default(now())
  teams         TeamMember[]
  ownedTeams    Team[]
  sharedTimes   SharedTime[]
}

model Team {
  id       String       @id @default(uuid())
  name     String
  ownerId  String
  owner    User         @relation(fields: [ownerId], references: [id])
  members  TeamMember[]
}

model TeamMember {
  teamId String
  userId String
  role   String   @default("member")
  team   Team     @relation(fields: [teamId], references: [id])
  user   User     @relation(fields: [userId], references: [id])
  @@id([teamId, userId])
}

model SharedTime {
  id             String   @id @default(uuid())
  createdById    String
  createdBy      User     @relation(fields: [createdById], references: [id])
  utcDatetime    DateTime // The single source of truth
  sourceTimezone String   // For display context
  label          String?
  createdAt      DateTime @default(now())
}
```

> [!NOTE]
> No table stores "converted" times — conversions are always computed on read from `utcDatetime`, so they're always correct even if tz rules change.

#### [NEW] `server/src/index.js`
- Express app setup with CORS, JSON parsing, rate limiting
- Socket.IO server attached to HTTP server
- Route mounting for all service endpoints
- Error handling middleware

#### [NEW] `server/src/middleware/auth.js`
- JWT verification middleware
- Extracts user ID from token, attaches to `req.user`

#### [NEW] `server/src/middleware/errorHandler.js`
- Centralized error handler with proper status codes

---

### Phase 2: Core Services (Backend)

#### [NEW] `server/src/services/conversionService.js`
**The heart of the app.** Stateless, pure functions:
- `convertTime(datetime, fromTz, toTzList)` → array of converted times with zone info
- `getCurrentTimeInZone(ianaZone)` → current local time
- `getUtcFromLocal(datetime, zone)` → UTC timestamp
- All conversions use Luxon's `DateTime.fromISO(..., { zone })` — never manual offset math
- Handles half-hour zones (India +5:30, Nepal +5:45), date-line crossovers, DST transitions

#### [NEW] `server/src/services/userService.js`
- `createUser(name, email, password, timezone)` — hash password, store profile
- `authenticateUser(email, password)` — verify, return JWT
- `getUserProfile(id)` — return profile with current local time
- `updateTimezone(id, newTimezone)` — validate IANA zone name before saving

#### [NEW] `server/src/services/teamService.js`
- `createTeam(name, ownerId)` — create team, auto-add owner
- `addMember(teamId, email, role)` — look up user by email, add to team
- `removeMember(teamId, userId)` — remove from team
- `getTeamOverview(teamId)` — all members with their current local time/day (computed live)
- `findOverlapWindows(teamId, durationMinutes)` — the meeting finder algorithm:
  1. For each member, get their working hours in UTC for the target day
  2. Find intersection of all UTC working-hour intervals
  3. Return overlap windows ≥ `durationMinutes`, converted back to each member's local time

#### [NEW] `server/src/services/sharedTimeService.js`
- `createSharedTime(userId, datetime, sourceTz, label)` — normalize to UTC, store
- `resolveSharedTime(id, viewerTz)` — convert stored UTC to viewer's zone, include source context

#### [NEW] Route files (`server/src/routes/*.js`)
Mapping to the API endpoints from the architecture doc:

| Method | Endpoint | Handler |
|--------|----------|---------|
| `POST` | `/api/auth/signup` | Create user + return JWT |
| `POST` | `/api/auth/login` | Authenticate + return JWT |
| `GET` | `/api/users/me` | Get own profile |
| `PUT` | `/api/users/me` | Update profile/timezone |
| `GET` | `/api/users/:id/local-time` | Current local time for a user |
| `POST` | `/api/convert` | `{ datetime, from_tz, to_tz[] }` → converted times |
| `POST` | `/api/shared-times` | Create shareable time link |
| `GET` | `/api/shared-times/:id` | Resolve shared time (accepts `?tz=` query param) |
| `POST` | `/api/teams` | Create team |
| `GET` | `/api/teams` | List user's teams |
| `POST` | `/api/teams/:id/members` | Add member by email |
| `DELETE` | `/api/teams/:id/members/:userId` | Remove member |
| `GET` | `/api/teams/:id/overview` | All members' current local time/day |
| `POST` | `/api/teams/:id/find-overlap` | Suggested meeting windows |

---

### Phase 3: Real-Time Layer

#### [NEW] `server/src/socket/teamClock.js`
- On connection, client joins a room per team ID
- Server broadcasts a UTC tick every 60 seconds to each active team room
- Client receives tick and computes local display time per member using Luxon (client-side)
- This avoids N conversions per tick server-side — keeps bandwidth trivial
- On team membership or timezone change, emit an update event so clients refresh roster data

---

### Phase 4: Frontend

#### [NEW] `client/package.json`
- Dependencies: `react`, `react-dom`, `react-router-dom`, `luxon`, `socket.io-client`, `axios`

#### [NEW] `client/src/index.css` — Design System
Premium dark-mode-first design:
- **Color palette**: Deep navy (#0a0e1a) background, electric blue (#3b82f6) and cyan (#06b6d4) accents, warm amber (#f59e0b) for alerts
- **Typography**: Inter font from Google Fonts, fluid type scale
- **Glassmorphism**: Cards with `backdrop-filter: blur()`, subtle borders, layered depth
- **Animations**: Smooth transitions on hover, page transitions, pulse effects on live clocks
- **CSS custom properties** for all tokens (colors, spacing, radii, shadows)

#### [NEW] `client/src/contexts/AuthContext.jsx`
- React context for auth state (user, token, login, logout, signup)
- Persists JWT in localStorage
- Auto-fetches user profile on mount

#### [NEW] `client/src/contexts/SocketContext.jsx`
- React context wrapping Socket.IO client
- Auto-connects on auth, disconnects on logout
- Provides `useSocket()` hook for components

#### [NEW] `client/src/hooks/useTimezone.js`
- Detects browser timezone via `Intl.DateTimeFormat().resolvedOptions().timeZone`
- Provides formatting helpers using Luxon

#### [NEW] `client/src/components/` — UI Components

| Component | Purpose |
|-----------|---------|
| `Layout/AppShell` | Sidebar nav + top bar + main content area |
| `TimeConverter/Converter` | Input time + date, select source zone, see conversions for multiple target zones |
| `TeamRoster/RosterCard` | Shows a teammate's name, zone, current local time (ticking), working-hours indicator (green/amber/red) |
| `TeamRoster/RosterGrid` | Grid of all RosterCards for a team |
| `MeetingFinder/OverlapFinder` | Select teammates, set meeting duration, see suggested windows as a visual timeline |
| `SharedTime/CreateLink` | Form to create a shareable time link with optional label |
| `SharedTime/ResolvedView` | Public page showing the resolved time in the viewer's zone |
| `common/Button` | Styled button with variants (primary, secondary, ghost) |
| `common/Input` | Styled input with label, error state |
| `common/Modal` | Glassmorphism modal overlay |
| `common/TimezoneSelect` | Searchable IANA timezone dropdown |
| `common/LiveClock` | Animated clock display that ticks every second client-side |

#### [NEW] `client/src/pages/` — Pages

| Page | Route | Description |
|------|-------|-------------|
| `Login` | `/login` | Email/password login form |
| `Signup` | `/signup` | Registration with auto-detected timezone |
| `Dashboard` | `/` | Time converter + quick actions + user's teams list |
| `TeamView` | `/teams/:id` | Team roster with live clocks + meeting finder |
| `SharedTimePage` | `/s/:id` | Public page for shared time links (no auth required) |

---

### Phase 5: Polish & Integration

#### Visual polish
- Micro-animations: clock tick transitions, card hover lifts, page route transitions
- Responsive layout: mobile-first grid, collapsible sidebar
- Toast notifications for actions (team created, member added, link copied)
- Loading skeletons for async data

#### Edge case handling
- Date-line crossover display: always show both date and time ("Tue 9:00 AM" not just "9:00 AM")
- DST transition warnings on shared links near a DST boundary
- Half-hour zone visual indicators (India, Nepal, Newfoundland)
- Graceful offline state for Socket.IO disconnections

---

## Verification Plan

### Automated Tests
```bash
# Backend: conversion service unit tests (core logic)
cd server && npm test

# Key test cases:
# - Standard conversion (NYC → London)
# - Half-hour offset (NYC → Mumbai +5:30)
# - 45-minute offset (NYC → Kathmandu +5:45)
# - Date-line crossover (LA → Tokyo, where the day changes)
# - DST transition boundary (March/November for US zones)
# - Meeting overlap finder with mixed zones
```

### Manual Verification
- Run `docker-compose up` to start PostgreSQL + Redis
- Run `npm run dev` from root to start both client and server
- Test full user flow: signup → create team → add members → convert time → create shared link → find meeting overlap
- Verify live clocks tick correctly across timezone changes
- Test shared link in incognito (no auth, auto-detect timezone)
- Test with half-hour offset zones (set profile to `Asia/Kolkata`)

---

## Implementation Order

```mermaid
gantt
    title TimeSync MVP Build Order
    dateFormat X
    axisFormat %s

    section Infrastructure
    Docker + DB Schema           :a1, 0, 1
    Express Server + Auth        :a2, 1, 2

    section Backend Services
    Conversion Service (core)    :b1, 2, 3
    User Service + Routes        :b2, 2, 3
    Team Service + Routes        :b3, 3, 4
    Shared Time Service          :b4, 3, 4
    Socket.IO Real-time          :b5, 4, 5

    section Frontend
    Design System + Layout       :c1, 3, 4
    Auth Pages + Context         :c2, 4, 5
    Dashboard + Converter        :c3, 5, 6
    Team Roster + Live Clocks    :c4, 6, 7
    Meeting Finder               :c5, 7, 8
    Shared Time Links            :c6, 7, 8

    section Polish
    Animations + Responsive      :d1, 8, 9
    Edge Cases + Testing         :d2, 8, 9
```

> [!TIP]
> The Conversion Service is built first because it's the heart of the app — every other feature depends on it. It's also stateless and independently testable.
