import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Info } from "lucide-react";
import { formatNPR } from "@/data/catalog";
import { useCartLines } from "@/lib/cart-lines";
import { useApp } from "@/lib/store-context";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — MultiMart" },
      { name: "description", content: "Enter your contact and Nepal delivery address to place your MultiMart order." },
      { property: "og:title", content: "Checkout — MultiMart" },
      { property: "og:description", content: "Secure checkout for MultiMart orders." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checkout,
});

export const PROVINCES = ["Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.string().trim().regex(/^(\+977)?9[78]\d{8}$/, "Enter a valid Nepali mobile number, e.g. 98XXXXXXXX"),
  email: z.string().trim().email("Enter a valid email").max(255),
  province: z.string().refine((v) => PROVINCES.includes(v), "Select a province"),
  district: z.string().trim().min(2, "Enter your district").max(60),
  municipality: z.string().trim().min(2, "Enter municipality / rural municipality").max(80),
  ward: z.coerce.number({ invalid_type_error: "Enter ward number" }).int().min(1, "Ward must be 1–35").max(35, "Ward must be 1–35"),
  street: z.string().trim().min(2, "Enter street or tole").max(120),
  landmark: z.string().trim().max(120).optional(),
});

function Checkout() {
  const { lines, subtotal } = useCartLines();
  const { user } = useApp();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState(false);
  const delivery = subtotal > 0 ? 150 : 0;

  if (!lines.length)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="font-display text-xl font-semibold">Nothing to check out</h1>
        <Link to="/shop" className="mt-4 inline-block text-primary underline">Continue shopping</Link>
      </div>
    );

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = checkoutSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => { errs[String(i.path[0])] = i.message; });
      setErrors(errs);
      setNotice(false);
      return;
    }
    setErrors({});
    setNotice(true);
  };

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={name} name={name} aria-invalid={!!errors[name]} aria-describedby={`${name}-err`} className={`h-11 w-full rounded-lg border bg-card px-3 text-sm ${errors[name] ? "border-destructive" : "border-input"}`} {...props} />
      {errors[name] && <p id={`${name}-err`} className="mt-1 text-xs text-destructive">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Checkout</h1>
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-semibold">Contact information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("fullName", "Full name", { defaultValue: user?.name, autoComplete: "name" })}
              {field("phone", "Mobile number", { placeholder: "98XXXXXXXX", inputMode: "tel", autoComplete: "tel" })}
              <div className="sm:col-span-2">{field("email", "Email", { type: "email", defaultValue: user?.email, autoComplete: "email" })}</div>
            </div>
          </section>
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 font-semibold">Delivery address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="province" className="mb-1 block text-sm font-medium">Province</label>
                <select id="province" name="province" defaultValue="" className={`h-11 w-full rounded-lg border bg-card px-3 text-sm ${errors["province"] ? "border-destructive" : "border-input"}`}>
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
            <div className="flex justify-between"><dt>Delivery (estimate)</dt><dd>{formatNPR(delivery)}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatNPR(subtotal + delivery)}</dd></div>
          </dl>
          <button type="submit" className="mt-5 h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85">Place Order</button>
          {notice && (
            <div role="status" className="mt-4 flex gap-2 rounded-lg border border-border bg-secondary p-3 text-xs">
              <Info className="h-4 w-4 shrink-0 text-accent" />
              Your details are valid. Order placement will be enabled once the order service is connected — no order has been created and nothing was charged.
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}
