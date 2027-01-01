# Login repair
- [x] Repair Google session validation against the current Cloud connection; use managed Google sign-in on every host and show verification errors.

Google repair verification: 79 offline tests passed; browser checked the authenticated Google-return state, current Cloud identity validation, admin dashboard access and persistence after reload. The external Google account-selection round trip was not exercised.

- [x] Connect real sign-in, registration and saved user profiles.
- [x] Replace demo sessions, secure customer/seller access, and support sign-out.
- [x] Add password recovery and verify real customer/seller registration, login, profile persistence, and sign-out.

Verification limits: social-provider round trips and delivery/completion of emailed password-reset links were not exercised; recovery entry and invalid-link handling were checked.

# eSewa test setup
- [x] Configure official eSewa test credentials securely and select the test environment.
- [x] Verify the configured payment helper generates an eSewa test form without submitting a payment.

Verification limit: the checkout-to-eSewa browser round trip and payment completion were not exercised.

# Admin navigation
- [x] Show the /admin link in the top menu and mobile menu only for admin accounts, read through the protected admin table.
- [x] Verify as admin (link opens the store-links page) and as a signed-out visitor and a signed-in customer (link absent, /admin bounces away).

# Free delivery location replacement
- [x] Replace Google rendering and geocoding with Leaflet, OSM tiles and policy-compliant submit-only Nominatim.
- [x] Preserve manual address validation and signed mapping status; store snapshots and coordinates.
- [x] Allow seller purchases from other stores and block own-store purchases on the server.
- [x] Run offline automated tests and browser checkout checks.
- [ ] Remove the Google connection — disconnection was declined; unused managed keys remain linked.

Verification: 54 offline tests passed. Browser checks exercised required fields, missing pin, pin selection, confirmation/payment/review, edit invalidation, mobile layout, and actual OSM tile loading. No Google Maps requests occurred. Live order creation and live seller purchases were tested only with offline server mocks, not by creating real orders.

# Seller and admin authentication
- [x] Offer Google sign-in to seller and admin accounts with role-aware returns.
- [x] Return Google sign-in through the allowed site root for local hosting.
- [x] Route admins to their own seller-management dashboard.
- [ ] Replace confirmation links with emailed one-time codes — waiting for a verified sender domain.
- [x] Give sulaevshrestha@gmail.com protected admin access and verify its dashboard.

Verification: 62 offline tests passed. Browser checks exercised all three login choices, required-email validation, mobile layout, and the owner admin dashboard after reload. Live Google provider round trips remain unverified. Local hosting uses http://127.0.0.1:8080 (already allowed); other ports require an allowed redirect address in authentication settings. OTP replacement remains blocked on a verified sender domain; confirmation links remain active meanwhile.

# Marketplace management and graphs
- [ ] Show every public store and registered seller in admin seller management.
- [ ] Add admin store/category and assignment graphs.
- [ ] Replace seller example sales graph with actual order data.
- [ ] Verify management lists and graphs on desktop and mobile.
