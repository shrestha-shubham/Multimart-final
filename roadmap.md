# Login repair
- [x] Connect real sign-in, registration and saved user profiles.
- [x] Replace demo sessions, secure customer/seller access, and support sign-out.
- [x] Add password recovery and verify real customer/seller registration, login, profile persistence, and sign-out.

Verification limits: social-provider round trips and delivery/completion of emailed password-reset links were not exercised; recovery entry and invalid-link handling were checked.

# Admin navigation
- [x] Show the /admin link in the top menu and mobile menu only for admin accounts, read through the protected admin table.
- [x] Verify as admin (link opens the store-links page) and as a signed-out visitor and a signed-in customer (link absent, /admin bounces away).

# Checkout address check
- [x] Check Nepal delivery addresses through Google Maps and require map confirmation before payment.
- [x] Enforce verified destinations when placing orders, save coordinates, and expire them within 30 days.
- [x] Test validation/security rules and non-Maps checkout behavior on desktop, tablet and phone.

Verification limit: Google Maps rendering and live address matching cannot be tested in the sandbox; check them in the Lovable preview.
# Free delivery location replacement
- [ ] Replace Google rendering and geocoding with Leaflet, OSM tiles and policy-compliant submit-only Nominatim.
- [ ] Preserve manual address validation and signed mapping status; store snapshots and coordinates.
- [ ] Allow seller purchases from other stores and block own-store purchases on the server.
- [ ] Run offline automated tests and browser checkout checks, then remove the Google connection.
