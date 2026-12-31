# LocalMart Connect

# MultiMart — Multi-Vendor E-Commerce Marketplace

Build a modern, responsive, professional multi-vendor e-commerce marketplace named **MultiMart**, designed for local businesses in Nepal. The concept is similar to a simplified Daraz, where multiple independent stores can sell their products through one common marketplace.

**Tagline:** YOUR LOCAL MULTI-STORE MARKETPLACE

## 1. Design and Visual Identity

Create a premium, clean, trustworthy e-commerce interface inspired by modern shopping websites such as Casmart.

- Primary color: Deep teal `#0D1C1E`
- Background: Warm off-white `#FAF9F6`
- Secondary color: Light beige and muted gray
- Accent color: Soft teal or restrained warm orange
- Use modern typography, generous whitespace, subtle borders, rounded corners, and consistent spacing.
- Use high-quality product photography and realistic Nepalese Rupee prices (Rs.).
- Keep the interface elegant, fast, accessible, and easy to navigate.
- Use subtle hover effects and smooth transitions without excessive animations.
- Ensure the design works perfectly on desktop, tablet, and mobile.

Avoid generic AI-generated landing-page designs, excessive gradients, oversized headings, unnecessary animations, and excessive empty space.

## 2. Navigation Bar

Create a professional, responsive navigation system containing:

- MultiMart logo and brand name.
- Search bar with product-oriented search functionality.
- Home
- Shop
- Categories dropdown
- Stores
- Cart icon with a dynamic item count.
- Login / Register buttons or a user profile menu.

Navigation requirements:
- **Home:** Opens the homepage.
- **Shop:** Opens a separate page displaying all available products.
- **Categories:** Displays a dropdown of product categories such as Electronics, Fashion, Home & Living, Beauty, Grocery, and Sports.
- **Stores:** Opens a dedicated page listing registered stores, with store search and category filters.
- **Cart:** Opens the shopping cart page.

On desktop, use a clean horizontal navigation bar. On mobile, use a compact menu with accessible touch targets.

## 3. Homepage

Create a complete marketplace homepage with the following sections in order:

1. **Hero Section**
   - Headline: “Everything You Need, All in One Marketplace.”
   - Supporting text explaining that customers can discover products from multiple local stores in one place.
   - Primary CTA: “Shop Now”
   - Secondary CTA: “Explore Stores”
   - Use an attractive e-commerce image or a thoughtfully composed product collage.

2. **Shop by Category**
   - Display attractive category cards with images or icons.
   - Categories should be visually distinct and clickable.
   - Clicking a category opens the Shop page with the selected category applied.

3. **Featured Stores**
   - Display store cards with logos, store names, short descriptions, and a “Visit Store” link.
   - Include a “View All Stores” link.
   - Each store must have its own identity and product collection.

4. **Featured Products**
   - Display a responsive product grid with product images, names, prices in NPR, store names, ratings where available, and Add to Cart buttons.
   - Use consistent product-card dimensions and attractive image presentation.
   - Include a “View All Products” link.

5. **Why Choose MultiMart?**
   - Shop from multiple local businesses.
   - Discover a wide variety of products.
   - Convenient centralized shopping.
   - Support local stores.

6. **Become a Seller**
   - A dedicated section inviting local businesses to register their stores.
   - CTA: “Start Selling”
   - Explain that sellers can manage their own stores and products.

7. **Footer**
   - Brand description.
   - Shop links and categories.
   - Customer support links.
   - Seller registration link.
   - Contact information placeholders.
   - Privacy policy and terms links.

## 4. Shop Page

Create a dedicated product listing page at `/shop`.

Include:
- Product grid with consistent cards.
- Search by product name.
- Category filters.
- Price range filter.
- Store filter.
- Sorting by newest, price low-to-high, and price high-to-low.
- Pagination or a Load More option.
- Clear filters button.
- Loading, empty, and error states.

Changing filters should update the visible products. Clicking a product opens its individual detail page.

## 5. Stores Page

Create a dedicated stores directory at `/stores`.

Include:
- Page heading: “Discover Local Stores.”
- Search stores by name.
- Store category filters.
- Responsive store cards with unique logos, names, descriptions, and product counts where available.
- A “Visit Store” button on every card.
- Pagination or Load More functionality.

Each store should have a separate detail page displaying its identity, description, available products, and relevant store information.

Do not make all stores look identical. Use different store names, logos, and visual identities while maintaining consistent card layouts.

## 6. Product Details Page

Each product should have its own detail page containing:
- Product image gallery.
- Product name and price in NPR.
- Description and available quantity.
- Store name with a link to the corresponding store.
- Quantity selector.
- Add to Cart button.
- Related products.

Display stock availability clearly and prevent customers from adding quantities exceeding available stock.

## 7. Authentication

Create polished Login and Register pages.

Support the following intended roles:
- Customer
- Seller

Include:
- Email and password fields.
- Form validation and helpful error messages.
- Show/hide password controls.
- Continue with Google button as a UI element ready for OAuth integration.
- Links between login and registration.

Do not assume that showing a Google button automatically implements Google authentication.

After successful authentication, customers should access the customer dashboard and sellers should access the seller dashboard according to their assigned role.

## 8. Customer Dashboard

Create a customer dashboard with:
- Profile information.
- Order history.
- Order details.
- Saved delivery address information.
- Account settings.

Use a clean sidebar on desktop and an appropriate mobile layout.

## 9. Seller Dashboard

Create a professional seller dashboard inspired by modern seller-management platforms.

Include:
- Overview cards for total products, orders, sales, and pending orders.
- Product management table.
- Add Product and Edit Product forms.
- Product image upload UI.
- Stock and price management.
- Order management.
- Store profile and store information management.
- Sales summary and simple charts.

A seller must only manage their own store and products. Do not expose other sellers' private management information.

## 10. Shopping Cart and Checkout

Create a dedicated cart page with:
- Product image, name, store, price, quantity, and subtotal.
- Increase and decrease quantity controls.
- Remove item option.
- Order subtotal and total.
- Continue Shopping and Proceed to Checkout buttons.

Create a checkout page with:
- Customer contact information.
- Delivery address form suitable for Nepal.
- Province, district, municipality, ward number, street/tole, and optional landmark fields.
- Order summary.
- Place Order button.

Make the UI ready for backend validation and order creation. Do not simulate successful payments or real orders without an implemented backend.

## 11. Sample Marketplace Data

Use realistic demo content for the UI, including approximately 20 distinct local-style stores and products across multiple categories.

Example stores:
- Demo Electronics
- TechWorld
- Gadget Zone
- Fashion Corner
- Urban Wear
- Home Essentials
- Kitchen Hub
- Beauty Basket
- Fresh Mart
- Sports Central

Each store should have its own collection of products. Product cards must display the correct store name so customers can identify the seller.

Use believable product names, images, prices in NPR, and stock quantities. Keep the demo data organized so it can later be replaced by API responses.

## 12. Technical Requirements

Build the frontend with modular reusable components, clean TypeScript data models, semantic HTML, responsive layouts, and accessible controls. Keep product, store, cart, and user interface elements modular so they can readily map to backend API endpoints.

## 13. Functional Expectations

Implement working frontend interactions for:
- Navigation between pages.
- Product search and filters.
- Category selection.
- Store search and filtering.
- Product detail navigation.
- Cart quantity updates and item removal.
- Login and registration form validation.
- Dashboard navigation.
- Responsive mobile navigation.
- Clear feedback for loading, empty, and error states.

Use mock data organized by store and category to make it easy to connect to backend APIs.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/311967d1-50e5-4396-aaba-cda91322114e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Google OAuth in local development

Lovable Preview continues to use its OAuth broker. Other hosts, including local
development, use Supabase Auth directly. Enable Google under Supabase Auth
providers and add the exact origin printed by `npm run dev` to the Supabase Auth
redirect URL allowlist. If you use a LAN address instead of `localhost`, allow
that origin too. In Google Cloud, the authorized redirect URI must be your
Supabase project's Auth callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`).

### eSewa sandbox payments

Copy `.env.example` values into the server's local environment (for example,
`.env.local`) or deployment secret manager. Set `ESEWA_MERCHANT_CODE` and
`ESEWA_SECRET_KEY` to the sandbox values from the [official eSewa ePay v2
documentation](https://developer.esewa.com.np/pages/Epay), and set
`ESEWA_ENVIRONMENT=sandbox`. Never prefix these secrets with `VITE_` or expose
them to the browser. Use the production merchant credentials and
`ESEWA_ENVIRONMENT=production` only after eSewa enables your live merchant.

Apply `drizzle/migrations/0009_esewa_payment.sql` to the connected Supabase
Postgres database before deploying this version. Existing order RLS keeps
payment details readable only by the order owner; payment writes are performed
by authenticated server handlers using the service role key.

Checkout calculates the amount from server-side catalog prices, stores a
pending order and UUID, and signs the ePay form on the server. After returning
from eSewa, the order page checks the transaction UUID, merchant code, amount,
and completion status using eSewa's server-side status API. A browser redirect
or query parameter alone never marks an order paid. Sandbox environments must
allow outbound HTTPS to eSewa's sandbox endpoints and configure the app's
public URL so eSewa can return to the order page. Run `npm test -- esewa.test.ts`
for local signature, response-validation, and API failure tests; complete an
end-to-end payment using the sandbox merchant/account details from eSewa's
documentation.
