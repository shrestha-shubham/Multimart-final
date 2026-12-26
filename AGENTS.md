<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- AppProvider owns the single root-mounted auth subscriber; revalidate identity with getUser and read profiles/account types through RLS so browser demo state cannot grant access.
- Store immutable customer/seller account types in user_roles, separate from editable profiles; signup accepts only these public registration types and never grants catalog-store ownership.
- Keep account and seller routes under the client-only _authenticated layout; public auth and reset routes stay outside it to support email and OAuth returns.
- Orders are created only by server functions that re-price carts from the catalog and write with the admin client; customers get read-only RLS access, and online payments are marked paid only after server-side eSewa/Khalti verification — browser totals and return params are never trusted.
- Store ownership lives in admin-assigned store_owners rows (sellers cannot self-claim); seller order reads and fulfillment updates go through server functions that verify ownership, then touch only that store's order lines.
- Admins are rows in protected public.admin_users (granted only via the database, never from the app); admin server functions check that row through the caller's RLS client before using the admin client.
- Delivery mapping uses Leaflet/OSM and authenticated submit-only Nominatim with a database-wide request reservation and persistent cache; server-signed mapping status is bound to buyer and manual destination, never proof of residence or deliverability.
- Buyers include customers and sellers; server order creation checks protected store ownership and rejects any own-store line before writing the order.
