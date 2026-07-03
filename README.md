# Last-Mile Delivery Tracker

A full-stack MERN application for managing last-mile logistics with auto-calculated pricing, intelligent agent assignment, and real-time order tracking.

---

## 🚀 Setup Guide

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- Gmail account with App Password (for email notifications)

### 1. Clone & Install

```bash
git clone https://github.com/your-username/delivery-tracker
cd delivery-tracker

# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 2. Configure Environment

**Backend** — copy `server/.env.example` to `server/.env` and fill in:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/delivery-tracker
JWT_SECRET=your_long_random_secret_here
EMAIL_SERVICE=gmail
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
```

**Frontend** — copy `client/.env.example` to `client/.env`:
```
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Seed the Database

```bash
cd server
npm run seed
```

This creates:
- Admin user: `admin@example.com` / `admin123`
- Agent user: `agent1@example.com` / `agent123` (assigned to Zone A)
- Zones: Zone A, Zone B, Zone C
- Sample pincodes mapped to each zone
- Default rate cards and COD config

### 4. Run the App

```bash
# Terminal 1 — backend
cd backend && npm run dev

# Terminal 2 — frontend
cd frontend && npm run dev
```

App runs at `http://localhost:5173`

---

## 📁 Project Structure

```
delivery-tracker/
├── backend/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── models/
│   │   ├── User.js                # customer / agent / admin
│   │   ├── Zone.js                # logical delivery zones
│   │   ├── Area.js                # pincode → zone mapping
│   │   ├── RateCard.js            # pricing per (orderType, zoneRelation)
│   │   ├── CODConfig.js           # COD surcharge config
│   │   ├── Agent.js               # agent profile + availability
│   │   ├── Order.js               # core order document
│   │   └── OrderStatusHistory.js  # immutable status change log
│   ├── controllers/
│   │   ├── authController.js      # register, login, me
│   │   ├── adminController.js     # zone/area/rate/cod/agent management
│   │   └── orderController.js     # order CRUD, assignment, status, reschedule
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── adminRoutes.js
│   │   └── orderRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT protect + requireRole
│   │   └── errorHandler.js
│   ├── services/
│   │   ├── zoneService.js         # pincode → zone resolution
│   │   ├── rateEngine.js          # core charge calculation
│   │   ├── assignmentEngine.js    # nearest-agent logic (Haversine)
│   │   ├── statusService.js       # central status change + history write
│   │   └── notifyService.js       # email notifications via Nodemailer
│   ├── utils/
│   │   └── seed.js                # DB seeder
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── axios.js           # Axios instance with auth interceptor
    │   ├── context/
    │   │   └── AuthContext.jsx    # JWT auth state
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── StatusBadge.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Orders.jsx          # role-scoped order list
    │   │   ├── NewOrder.jsx        # quote + confirm flow
    │   │   ├── OrderDetail.jsx     # tracking timeline + reschedule
    │   │   ├── AdminPanel.jsx      # zones, rate cards, agents
    │   │   └── AgentDashboard.jsx  # agent status updates
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register customer or agent |
| POST | `/api/auth/login` | No | Login, returns JWT |
| GET | `/api/auth/me` | JWT | Get logged-in user |

### Admin (role: admin)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/admin/zones` | Create zone |
| GET | `/api/admin/zones` | List all zones |
| POST | `/api/admin/areas` | Map pincode to zone |
| GET | `/api/admin/areas` | List all area mappings |
| POST | `/api/admin/rate-cards` | Upsert rate card (B2B/B2C × intra/inter) |
| GET | `/api/admin/rate-cards` | List all rate cards |
| POST | `/api/admin/cod-config` | Upsert COD surcharge config |
| GET | `/api/admin/cod-config` | List COD configs |
| GET | `/api/admin/agents` | List all agents |
| PATCH | `/api/admin/agents/:id` | Update agent zone/availability |

### Orders
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/orders/quote` | JWT | Preview charge (no DB write) |
| POST | `/api/orders` | JWT | Create order |
| GET | `/api/orders` | JWT | List orders (role-scoped) |
| GET | `/api/orders/:id` | JWT | Order detail + tracking history |
| POST | `/api/orders/:id/assign` | admin | Manually assign agent |
| POST | `/api/orders/:id/auto-assign` | admin | Auto-assign nearest available agent |
| PATCH | `/api/orders/:id/status` | agent/admin | Update order status |
| POST | `/api/orders/:id/reschedule` | customer/admin | Reschedule after failed delivery |

---

## 🗄️ Database Schema

### Users
```
{ name, email, password (bcrypt), phone, role: [customer|agent|admin] }
```

### Zones
```
{ name, description }
```

### Areas
```
{ pincode, areaName, zone: ref(Zone) }
```

### RateCards
```
{ orderType: [B2B|B2C], zoneRelation: [intra|inter], baseCharge, ratePerKg }
Unique index: (orderType, zoneRelation)
```

### CODConfig
```
{ orderType: [B2B|B2C], surchargeType: [flat|percent], surchargeValue }
Unique index: (orderType)
```

### Agents
```
{ user: ref(User), assignedZone: ref(Zone), currentLocation: {lat, lng}, isAvailable }
```

### Orders
```
{ customer, createdByAdmin, pickupAddress, dropAddress, pickupZone, dropZone,
  dimensions: {l,b,h}, actualWeight, volumetricWeight, billableWeight,
  orderType, paymentType, chargeBreakdown: {baseCharge, weightCharge, codSurcharge, totalCharge},
  currentStatus, agent, rescheduleDate, failureReason }
```

### OrderStatusHistory (append-only)
```
{ order: ref(Order), status, actor: ref(User), actorRole, note, timestamp }
Index: (order, timestamp)
```

---

## ⚙️ Rate Calculation Engine

The engine (`server/services/rateEngine.js`) is a pure function — no hardcoded values, everything pulled from DB config.

**Steps:**

1. **Zone Detection** — Look up pickup & drop pincodes in the `Areas` collection to resolve their zones. Throws a clear error if a pincode isn't mapped.

2. **Volumetric Weight** — `(L × B × H) ÷ 5000` where L, B, H are in cm. Industry-standard divisor.

3. **Billable Weight** — `Math.max(actualWeight, volumetricWeight)`. The customer is billed on whichever is higher.

4. **Zone Relation** — `intra` if pickup zone === drop zone; `inter` otherwise.

5. **Rate Card Lookup** — Query `RateCards` collection for `{ orderType, zoneRelation }`. The rate card holds `baseCharge` and `ratePerKg`. Throws if not configured.

6. **Charge Calculation** — `totalCharge = baseCharge + (billableWeight × ratePerKg)`

7. **COD Surcharge** — If `paymentType === 'COD'`, look up `CODConfig` for the order type. Supports flat (₹ fixed amount) or percent (% of base+weight charge). Added to total.

**Example:**
```
Pickup: 110001 (Zone A) → Drop: 400001 (Zone B) → inter-zone
Dimensions: 20×15×10 cm, Actual weight: 2 kg
Volumetric weight: (20×15×10) / 5000 = 0.6 kg
Billable weight: max(2, 0.6) = 2 kg
B2C inter rate: base ₹50, ₹18/kg → 50 + 2×18 = ₹86
COD (flat ₹25): ₹86 + ₹25 = ₹111
```

---

## 🔄 Auto-Assignment Logic

`server/services/assignmentEngine.js`

1. Filter agents by `assignedZone === order.pickupZone` AND `isAvailable === true`
2. If `pickupCoords` are provided (lat/lng), sort by Haversine distance and pick the nearest
3. Fallback: if no coordinates, take the first available agent in the zone
4. Throws `409` if no agents are available (stays in "Created" state; admin retries manually)

---

## 📋 Order Status Lifecycle

```
Created → Assigned → Picked Up → In Transit → Out for Delivery → Delivered
                                                              ↘ Failed → Rescheduled → Assigned → ...
```

Every status change goes through `statusService.updateOrderStatus()`, which:
- Inserts an immutable row into `OrderStatusHistory`
- Updates `Order.currentStatus`
- Fires an email notification (non-blocking)

Admin can override any status at any point.

---

## 🚢 Deployment

### Backend (Render)
1. Push code to GitHub
2. Create a new Web Service on Render
3. Root directory: `server`, build: `npm install`, start: `npm start`
4. Add environment variables from `.env.example`

### Frontend (Vercel)
1. Create a new project on Vercel
2. Root directory: `client`
3. Set `VITE_API_BASE_URL` to your Render backend URL
