import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Banknote, Building2, Check, Loader2, MapPin, Smartphone, Wallet } from "lucide-react";
import { toast } from "sonner";
import { RequireRole } from "@/components/site/DashboardShell";
import { formatNPR } from "@/data/catalog";
import { useCartLines } from "@/lib/cart-lines";
import { addressSchema, DELIVERY_FEE, PAYMENT_LABEL, PROVINCES, type Address, type PaymentMethod } from "@/lib/checkout";
import { placeOrder } from "@/lib/orders.functions";
import { requireRole } from "@/lib/route-guards";
import { useApp } from "@/lib/store-context";
import { Button } from "@/components/ui/button";
import { DeliveryMap } from "@/components/site/DeliveryMap";
import { checkDeliveryLocation, searchDeliveryLocations } from "@/lib/delivery-location.functions";
import { coordinatesSchema, type Coordinates, type DeliveryLocation, type LocationChoice } from "@/lib/delivery-location";

export const Route = createFileRoute("/_authenticated/checkout")({
  beforeLoad: () => requireRole("buyer"),
  head: () => ({
    meta: [
      { title: "Checkout — MultiMart" },
      { name: "description", content: "Enter your Nepal delivery address, review your order and pay with eSewa, Khalti, bank transfer or cash on delivery." },
      { property: "og:title", content: "Checkout — MultiMart" },
      { property: "og:description", content: "Secure checkout for MultiMart orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RequireRole role="buyer"><Checkout /></RequireRole>,
});

const METHODS: { id: PaymentMethod; icon: typeof Wallet; note: string }[] = [
  { id: "cod", icon: Banknote, note: "Pay in cash when your order arrives." },
  { id: "esewa", icon: Wallet, note: "Pay securely with your eSewa wallet." },
  { id: "khalti", icon: Smartphone, note: "Pay with Khalti wallet, mobile banking or cards." },
  { id: "bank", icon: Building2, note: "Transfer to our bank account or scan the QR; we confirm manually." },
];
const STEPS = ["Delivery", "Payment", "Review"];

function Checkout() {
  const { lines, subtotal } = useCartLines();
  const { user, cart, clear } = useApp();
  const navigate = useNavigate();
  const place = useServerFn(placeOrder);
  const checkLocation = useServerFn(checkDeliveryLocation);
  const searchLocation = useServerFn(searchDeliveryLocations);
  const [step, setStep] = useState(0);
  const [address, setAddress] = useState<Address | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("cod");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [choices, setChoices] = useState<DeliveryLocation[]>([]);
  const [pin, setPin] = useState<Coordinates | null>(null);
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [confirmedLocation, setConfirmedLocation] = useState<LocationChoice | null>(null);

  const [locationError, setLocationError] = useState("");
  const total = subtotal + DELIVERY_FEE;

  if (!lines.length)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-xl font-semibold">Nothing to check out</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary underline">Continue shopping</Link>
      </div>
    );

  const onDelivery = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (checking) return;
    const r = addressSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => { errs[String(i.path[0])] = i.message; });
      setErrors(errs);
      return;
    }
    setErrors({}); setAddress(r.data); setLocationError("");
    if (!pin || !coordinatesSchema.safeParse(pin).success) { setLocationError("Select a delivery location on the map or from search results."); return; }
    setChecking(true); setConfirmedLocation(null);
    try {
      const result = await checkLocation({ data: { address: r.data, coordinates: pin } });
      setConfirmedLocation(result); setStep(1);
    } catch (error) {
      setLocationError(error instanceof Error ? error.message : "We couldn't check your location. Please try again.");
    } finally { setChecking(false); }
  };

  const invalidateLocation = () => { setConfirmedLocation(null); setLocationError(""); };
  const selectPin = (value: Coordinates) => { if (checking) return; setPin(value); invalidateLocation(); };
  const onSearch = async () => {
    if (searching || checking) return;
    if (searchText.trim().length < 3) { setLocationError("Enter at least 3 characters to search Nepal locations."); return; }
    setSearching(true); setLocationError(""); setChoices([]);
    try {
      const result = await searchLocation({ data: { query: searchText.trim() } });
      setChoices(result.locations);
      if (result.error || !result.locations.length) setLocationError(result.error || "No Nepal locations found. Select a pin on the map and complete your manual address.");
    } catch { setLocationError("Location search is unavailable. Select a pin on the map and complete your manual address."); }
    finally { setSearching(false); }
  };

  const onPlace = async () => {
    if (!address || !confirmedLocation) return setStep(0);
    setBusy(true);
    try {
      const res = await place({ data: { address, deliveryProof: confirmedLocation.proof, method, items: cart } });
      clear();
      if ("esewa" in res && res.esewa) {
        const form = document.createElement("form");
        form.method = "POST"; form.action = res.esewa.url;
        Object.entries(res.esewa.fields).forEach(([k, v]) => { const i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = v; form.appendChild(i); });
        document.body.appendChild(form); form.submit(); return;
      }
      if ("redirectUrl" in res && res.redirectUrl) { window.location.href = res.redirectUrl; return; }
      if ("paymentError" in res && res.paymentError) toast.error(res.paymentError);
      await navigate({ to: "/orders/$orderId", params: { orderId: res.orderId }, search: { payment: undefined, pidx: undefined } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't place your order.");
      setBusy(false);
    }
  };

  const v = address ?? { fullName: user?.name ?? "", phone: user?.phone ?? "", email: user?.email ?? "" } as Partial<Address>;
  const field = (name: keyof Address, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={name} name={name} disabled={checking} defaultValue={v[name] as string | number | undefined} aria-invalid={!!errors[name]} className={`h-11 w-full rounded-lg border bg-card px-3 text-sm ${errors[name] ? "border-destructive" : "border-input"}`} {...props} />
      {errors[name] && <p className="mt-1 text-xs text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Checkout</h1>
      <ol className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="Checkout steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <Button type="button" variant="ghost" disabled={busy || i > step || (i > 0 && !confirmedLocation)} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
              className={`flex h-9 items-center gap-2 rounded-full border px-3 ${i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "border-border bg-secondary" : "border-border text-muted-foreground"}`}>
              {i < step ? <Check className="h-4 w-4" /> : <span>{i + 1}</span>} {s}
            </Button>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div>
          {step === 0 && (
            <form onSubmit={onDelivery} onChange={invalidateLocation} noValidate className="space-y-6">
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-4 font-semibold">Contact information</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("fullName", "Full name", { autoComplete: "name" })}
                  {field("phone", "Mobile number", { placeholder: "98XXXXXXXX", inputMode: "tel", autoComplete: "tel" })}
                  <div className="sm:col-span-2">{field("email", "Email", { type: "email", autoComplete: "email" })}</div>
                </div>
              </section>
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-4 font-semibold">Delivery address</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="province" className="mb-1 block text-sm font-medium">Province</label>
                    <select id="province" name="province" disabled={checking} defaultValue={v.province ?? ""} aria-invalid={!!errors["province"]} className={`h-11 w-full rounded-lg border bg-card px-3 text-sm ${errors["province"] ? "border-destructive" : "border-input"}`}>
                      <option value="" disabled>Select province</option>
                      {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                    </select>
                    {errors["province"] && <p className="mt-1 text-xs text-destructive">{errors["province"]}</p>}
                  </div>
                  {field("district", "District", { placeholder: "e.g. Kathmandu" })}
                  {field("municipality", "Municipality / Rural municipality", { placeholder: "e.g. Kathmandu Metropolitan City" })}
                  {field("ward", "Ward no.", { type: "number", min: 1, max: 35 })}
                  {field("street", "Street / Tole", { placeholder: "e.g. Baneshwor, Shantinagar Marg" })}
                  {field("landmark", "Landmark (optional)", { placeholder: "Near …" })}
                </div>
              </section>
              <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold">Delivery location</h2>
                <p className="text-sm text-muted-foreground">Keep your manual address complete. A mapped location is not a verified deliverable address and does not prove residence.</p>
                <div className="flex flex-wrap gap-2">
                  <div className="min-w-0 flex-1"><label htmlFor="location-search" className="mb-1 block text-sm font-medium">Search Nepal locations</label>
                    <input id="location-search" value={searchText} disabled={searching || checking} onChange={(e) => setSearchText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void onSearch(); } }} className="h-11 w-full rounded-lg border border-input bg-card px-3 text-sm" placeholder="e.g. Baneshwor, Kathmandu" />
                  </div>
                  <Button type="button" disabled={searching || checking} onClick={() => void onSearch()} className="mt-6 h-11">{searching ? "Searching…" : "Search location"}</Button>
                </div>
                {choices.length > 0 && <div aria-label="Matching delivery locations" className="space-y-2">
                  {choices.map((choice, i) => <Button key={`${choice.lat}-${choice.lng}-${i}`} type="button" variant="outline" disabled={checking} className="h-auto w-full justify-start whitespace-normal py-3 text-left" onClick={() => selectPin({ lat: choice.lat, lng: choice.lng })}><MapPin />{choice.label}</Button>)}
                </div>}
                <DeliveryMap location={pin} onSelect={selectPin} />
                {pin && <p role="status" className="text-sm">Selected pin: {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>}
                <p className="text-xs text-muted-foreground">Search happens only when you submit. Results © <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap contributors</a> via Nominatim. This free public service has limited capacity and no guaranteed uptime.</p>
              </section>
              <Button type="submit" disabled={checking || searching} className="min-h-11 h-auto whitespace-normal px-6 py-3">
                {checking ? <Loader2 className="animate-spin" /> : <MapPin />}{checking ? "Checking location…" : "Confirm location & continue"}
              </Button>
              {locationError && <p role="alert" className="text-sm text-destructive">{locationError}</p>}
            </form>
          )}

          {step === 1 && (
            <section className="rounded-xl border border-border bg-card p-5">
              {confirmedLocation && <p role="status" className="mb-4 text-sm">{confirmedLocation.status === "geocoded" ? `OpenStreetMap location matched: ${confirmedLocation.label}. Deliverability is not verified.` : confirmedLocation.warning || "Mapped pin only. Deliverability is not verified."}</p>}
              <h2 className="mb-4 font-semibold">Payment method</h2>
              <div role="radiogroup" aria-label="Payment method" className="grid gap-3 sm:grid-cols-2">
                {METHODS.map(({ id, icon: Icon, note }) => (
                  <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)}
                    className={`flex gap-3 rounded-lg border p-4 text-left ${method === id ? "border-primary ring-2 ring-primary/30" : "border-input hover:bg-secondary"}`}>
                    <Icon className="h-5 w-5 shrink-0 text-accent" />
                    <span><span className="block text-sm font-semibold">{PAYMENT_LABEL[id]}</span><span className="text-xs text-muted-foreground">{note}</span></span>
                  </button>
                ))}
              </div>
              <div className="mt-5 flex gap-2">
                <button type="button" onClick={() => setStep(0)} className="h-11 rounded-lg border border-input px-5 text-sm font-medium hover:bg-secondary">Back</button>
                <button type="button" onClick={() => setStep(2)} className="h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/85">Review order</button>
              </div>
            </section>
          )}

          {step === 2 && address && (
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold">Review your order</h2>
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-lg bg-secondary p-3">
                  <div className="flex justify-between"><p className="font-medium">Deliver to</p><button onClick={() => setStep(0)} className="text-xs underline">Edit</button></div>
                  <p className="mt-1">{address.fullName} · {address.phone}</p>
                  <p className="text-muted-foreground">{address.street}, Ward {address.ward}, {address.municipality}, {address.district}, {address.province}{address.landmark ? ` (${address.landmark})` : ""}</p>
                   {confirmedLocation && <p className="mt-2 flex items-start gap-1 text-xs text-primary"><MapPin className="h-4 w-4 shrink-0" />{confirmedLocation.status === "geocoded" ? "OSM location matched" : "Mapped pin only"}: {confirmedLocation.label || `${confirmedLocation.lat.toFixed(5)}, ${confirmedLocation.lng.toFixed(5)}`} — deliverability not verified</p>}
                </div>
                <div className="rounded-lg bg-secondary p-3">
                  <div className="flex justify-between"><p className="font-medium">Payment</p><button onClick={() => setStep(1)} className="text-xs underline">Edit</button></div>
                  <p className="mt-1">{PAYMENT_LABEL[method]}</p>
                  <p className="text-muted-foreground">{method === "cod" ? `Keep ${formatNPR(total)} ready at delivery.` : method === "bank" ? "Bank details appear after you place the order." : `You'll be sent to ${PAYMENT_LABEL[method]} to pay ${formatNPR(total)}.`}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep(1)} className="h-11 rounded-lg border border-input px-5 text-sm font-medium hover:bg-secondary">Back</button>
                <button type="button" disabled={busy} onClick={onPlace} className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-60">
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}{method === "cod" || method === "bank" ? "Place order" : `Place order & pay with ${PAYMENT_LABEL[method]}`}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Order summary</h2>
          <ul className="mt-4 space-y-3">
            {lines.map(({ product: p, store, quantity }) => (
              <li key={p.id} className="flex gap-3 text-sm">
                <img src={p.images[0]} alt="" className="h-12 w-12 rounded-md object-cover" />
                <div className="min-w-0 flex-1"><p className="line-clamp-1">{p.name}</p><p className="text-xs text-muted-foreground">{store.name} · ×{quantity}</p></div>
                <span>{formatNPR(p.price * quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatNPR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatNPR(DELIVERY_FEE)}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatNPR(total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
