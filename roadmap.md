# Login repair
- [x] Connect real sign-in, registration and saved user profiles.
- [x] Replace demo sessions, secure customer/seller access, and support sign-out.
- [x] Add password recovery and verify real customer/seller registration, login, profile persistence, and sign-out.

Verification limits: social-provider round trips and delivery/completion of emailed password-reset links were not exercised; recovery entry and invalid-link handling were checked.

# Admin navigation
- [x] Show the /admin link in the top menu and mobile menu only for admin accounts, read through the protected admin table.
- [x] Verify as admin (link opens the store-links page) and as a signed-out visitor and a signed-in customer (link absent, /admin bounces away).

# Checkout address check
- [ ] Check Nepal delivery addresses through Google Maps and require map confirmation before payment.
- [ ] Enforce verified destinations when placing orders and save coordinates with orders.
- [ ] Test validation and security rules; verify non-Maps checkout behavior. Live Maps validation requires an authorized deployed origin.