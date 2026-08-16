# Hardware & Construction Retail POS System

A production-ready **Retail POS, Inventory, Customer Credit (Udhar), Supplier Management, and Business Management System** specifically designed for hardware and construction materials retail shops.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18 or later (v20/v22 recommended)
- **pnpm**: `npm install -g pnpm`

---

### 1. Database Setup & Seeding

The application comes pre-configured with SQLite for instant local zero-config running (or PostgreSQL connection via `.env`).

```bash
# Push schema and seed realistic hardware products, categories, units & staff logins
pnpm prisma:push
pnpm prisma:seed
```

---

### 2. Running the Application

You need to run the **Backend API** and the **Desktop Application**.

#### Option A: Running Backend & Desktop in separate terminals (Recommended)

**Terminal 1 — NestJS Backend API:**
```bash
pnpm dev:backend
```
> Backend runs at: `http://localhost:3001/api`  
> Swagger API Documentation: `http://localhost:3001/api/docs`

**Terminal 2 — Desktop POS Application:**
```bash
pnpm dev:desktop
```
> Desktop App runs at: `http://localhost:5173/`

---

### 🔑 Default Login Credentials

| Role | Email | Password |
|---|---|---|
| **Owner / Admin** | `admin@hardwarepos.com` | `admin123` |
| **Cashier** | `cashier@hardwarepos.com` | `cashier123` |

---

## 📱 Running the Mobile Owner App (Optional)

```bash
pnpm dev:mobile
```

---

## 🛠️ Monorepo Commands Reference

| Command | Description |
|---|---|
| `pnpm build` | Compiles shared packages, backend, and desktop application |
| `pnpm prisma:push` | Syncs database schema with Prisma |
| `pnpm prisma:seed` | Seeds hardware inventory, categories & staff accounts |
| `pnpm prisma:studio` | Opens interactive database GUI at `http://localhost:5555` |
| `pnpm dev:backend` | Starts NestJS API server with hot-reload |
| `pnpm dev:desktop` | Starts React + Vite + Electron POS terminal |

---

## 🏗️ Hardware Store Catalog Included in Seed
- **Cement**: UltraTech Cement 53 Grade (50kg Bag)
- **Steel**: Tata Tiscon TMT Bar Fe500D (8mm & 12mm variants by Ton/Kg)
- **Plumbing**: Supreme PVC Pipe 2" Schedule 40 (6m Pipe)
- **Power Tools**: Bosch GSB 13 RE Impact Drill (With Serial Number tracking)
- **Fasteners**: M10 Galvanized Hex Bolts
- **Contractors & Udhar**: Raj Builders & Developers (Opening balance ₹45,000)
