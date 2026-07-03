System Design Write-Up — Last-Mile Delivery Tracker

Overview

The platform is a MERN-stack application with three roles (customer, delivery agent, admin) built around four core concerns: accurate charge calculation, zone-aware agent assignment, immutable order tracking, and graceful failed-delivery handling. Each concern is isolated into its own service module so the logic is independently testable and not tangled into route handlers.


1. Rate Calculation Engine

Location: server/services/rateEngine.js

The engine is a pure async function — it takes structured order input, reads configuration from the database, and returns a full charge breakdown. Nothing is hardcoded; every rate value is admin-configurable at runtime.

Calculation steps:

Step 1 — Zone Detection. The pickup and drop pincodes are resolved to their respective zones by querying the Areas collection. If a pincode has no zone mapping, the engine throws a descriptive error before any charge is computed, preventing silent miscalculations.

Step 2 — Volumetric Weight. Computed as (L × B × H) / 5000, where dimensions are in centimetres. This is the industry-standard divisor used by major couriers.

Step 3 — Billable Weight. Math.max(actualWeight, volumetricWeight). The customer is billed on whichever is higher — this is the standard dimensional-weight pricing model.

Step 4 — Zone Relation. If the pickup zone ID equals the drop zone ID, the relation is intra; otherwise inter. This single flag drives the rate card lookup.

Step 5 — Rate Card Lookup. The RateCards collection is queried for { orderType, zoneRelation }. Each combination (B2B/intra, B2B/inter, B2C/intra, B2C/inter) has its own baseCharge and ratePerKg. The charge is: baseCharge + (billableWeight × ratePerKg).

Step 6 — COD Surcharge. If paymentType === 'COD', the CODConfig collection is queried for the order type. Surcharge can be flat (₹ fixed) or percent (% of subtotal) — both modes are supported. The final total is returned alongside a full breakdown so the customer sees exactly what they're being charged before confirming.

The quote endpoint (POST /api/orders/quote) calls this engine without writing anything to the database, giving customers a live preview. Order creation calls the same engine, ensuring the stored charge always matches what was shown.


2. Zone Detection Approach

Location: server/services/zoneService.js

Zones are admin-defined logical groupings (e.g. "Zone A", "North Zone"). Pincodes are mapped to zones via the Areas collection — a simple lookup table with a unique index on pincode.

On order creation, both the pickup and drop pincodes are resolved using Area.findOne({ pincode }) with zone populated. This approach keeps zone management fully admin-controlled: adding a new city or remapping a pincode requires no code changes, only a new Area document.

The intra/inter distinction is resolved by comparing the two resolved zone ObjectIds. No fuzzy matching or geospatial queries are needed — the pincode-to-zone mapping is the single source of truth.


3. Auto-Assignment Logic

Location: server/services/assignmentEngine.js

When an admin triggers auto-assignment, the engine:


Queries the Agents collection for agents where assignedZone === order.pickupZone AND isAvailable === true. Zone-matching ensures the assigned agent is already operating in the right area.
If pickup coordinates are provided, candidates are sorted by Haversine distance from the pickup point. Haversine computes great-circle distance between two lat/lng pairs — accurate enough for city-scale logistics without requiring a mapping API.
If no coordinates are available, the first available agent in the zone is selected (zone-match fallback).
If no agents are available, the engine throws a 409 error. The order stays in Created state and the admin is notified to assign manually.


Agent availability (isAvailable) is a boolean the admin can toggle. After assignment, the agent's availability is not automatically set to false — this is intentional, as agents can handle multiple orders in the same zone concurrently. This can be made stricter via admin configuration.


4. Failed Delivery Handling

Location: server/controllers/orderController.js → reschedule, and server/services/statusService.js

When an agent marks an order as Failed, the statusService.updateOrderStatus() function logs the failure reason in the immutable OrderStatusHistory collection and fires an email notification to the customer.

The customer then hits the reschedule endpoint (POST /api/orders/:id/reschedule) with a new date. The system:


Validates that the order is in Failed state — only failed orders can be rescheduled.
Stores the rescheduleDate on the order document.
Logs a Rescheduled status entry in OrderStatusHistory.
Immediately re-triggers auto-assignment to find the nearest available agent for the new attempt.
If no agent is available at reschedule time, the order stays Rescheduled and the admin can manually assign before the new date.


Every status change — including failure and reschedule — is written to OrderStatusHistory as an append-only document (no updates or deletes). The Order.currentStatus field is a denormalised cache for fast querying; the history collection is the true audit trail. This guarantees the full delivery journey is always reconstructable regardless of what the current status shows.