# Free delivery mapping report

## Stack and scope
The existing app is React/TanStack Start with Lovable Cloud, not Django. No Django, Node server, Redis or additional framework was introduced. Existing authentication, catalog pricing, cart, payments and manual address fields remain. Seller buyer access was added because it was previously customer-only.

## Services and limits
- Leaflet 1.9.4 renders the map; `tile.openstreetmap.org` supplies standard OSM tiles with visible attribution. Browser HTTP caching is retained; no bulk download or prefetch is implemented.
- Public Nominatim supplies authenticated server-side submit-only search (`countrycodes=np`, up to five results) and reverse lookup only on location confirmation. No typing-triggered requests.
- A database-wide atomic reservation serializes uncached requests and holds at least 1.1 seconds after completion before another is allowed. Busy requests fall back without calling the provider. Responses are cached for seven days.
- The provider URL can be changed in the private `geocoding_settings` row without a software update. Only server access is granted.
- Public Nominatim is suitable only for moderate application traffic; the entire app must remain below one request per second. Public OSM tiles and search have no uptime guarantee and can block inappropriate usage. More traffic requires another compliant provider or self-hosting.
- Required manual province, district, municipality, ward, street/tole and optional landmark remain. Coordinates must be finite numeric values within the Nepal bounding box. This is not a Nepal polygon check. A successful nearby Nepal reverse result is labeled geocoded, not deliverable or residence-verified. Missing/busy/failed geocoding is mapped-only; explicit foreign results are rejected.
- The server signs the mapping result bound to buyer and manual destination. Order creation verifies it and uses its coordinates/status rather than trusting a browser's claimed verification. Manual text remains buyer-supplied, not evidence of address existence.

Policy sources: https://operations.osmfoundation.org/policies/nominatim/ and https://operations.osmfoundation.org/policies/tiles/.

## Google removal
Removed Google Maps JavaScript loading, Google Geocoding gateway calls, Google-specific result matching and required Place IDs, and `@types/google.maps`. Deprecated historical `delivery_place_id` and `delivery_verified_at` columns remain to preserve old orders. Stopped the former Google-coordinate expiry task. Google sign-in was preserved because it is unrelated.
The requested disconnect was declined: the unused Google Maps connection and its managed API/browser/tracking keys remain. No application code depends on them. `LOVABLE_API_KEY` remains for existing app features and mapping signatures; it is not a Google credential.

## Changed files
- `package.json`, `bun.lock`
- `src/components/site/DeliveryMap.tsx`
- `src/components/site/DashboardShell.tsx`
- `src/lib/delivery-location.ts`
- `src/lib/delivery-location.functions.ts`
- `src/lib/delivery-proof.server.ts`
- `src/lib/geocoding.server.ts` (new)
- `src/lib/checkout.ts`
- `src/lib/orders.functions.ts`
- `src/lib/route-guards.ts`
- `src/lib/store-context.tsx`
- `src/routes/_authenticated/checkout.tsx`
- `src/routes/_authenticated/orders.$orderId.tsx`
- `src/test/delivery-location.test.ts`
- `src/test/order-mapping.test.ts` (new)
- `src/test/account-auth.test.ts`
- `drizzle/migrations/0008_free_delivery_mapping.sql` and generated migration metadata
- `src/integrations/supabase/types.ts` (generated)
- `AGENTS.md`, `roadmap.md`, this report
- Project memory `features/checkout.md`

## Verification
54 tests passed across eight files. Offline provider mocks cover valid Nepal coordinates, missing fields/location, out-of-bounds and malformed coordinates, outages/HTTP failures, missing ward/tole manual completion, foreign and distant reverse results, caching and busy reservation. Offline server order tests check snapshot persistence, COD checkout, seller other-store purchase, own-store rejection before writes, invalid manual fields and forged attestation. Existing account, payment-related fulfillment, pricing and routing tests remain green.
Browser checks passed for Leaflet initialization, actual OSM tile images (HTTP 200), pin selection, required manual fields, missing pin blocking, confirmation/payment/review, address edit invalidation and mobile overflow. No Google Maps requests or page errors occurred. No real orders were placed; live payments and live seller purchases were not exercised. Live search-result quality is not certified by the offline tests.
