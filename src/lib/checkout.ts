import { z } from "zod";
import { productById } from "@/data/catalog";
import type { CartItem } from "@/data/types";

export const PROVINCES = ["Koshi", "Madhesh", "Bagmati", "Gandaki", "Lumbini", "Karnali", "Sudurpashchim"];
export const DELIVERY_FEE = 150;

export const PAYMENT_METHODS = ["cod", "esewa", "khalti", "bank"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  esewa: "eSewa",
  khalti: "Khalti",
  bank: "Bank transfer / QR",
};

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  phone: z.string().trim().regex(/^(\+977)?9[78]\d{8}$/, "Enter a valid Nepali mobile number, e.g. 98XXXXXXXX"),
  email: z.string().trim().email("Enter a valid email").max(255),
  province: z.string({ required_error: "Select a province", invalid_type_error: "Select a province" }).refine((v) => PROVINCES.includes(v), "Select a province"),
  district: z.string().trim().min(2, "Enter your district").max(60),
  municipality: z.string().trim().min(2, "Enter municipality / rural municipality").max(80),
  ward: z.coerce.number({ invalid_type_error: "Enter ward number" }).int().min(1, "Ward must be 1–35").max(35, "Ward must be 1–35"),
  street: z.string().trim().min(2, "Enter street or tole").max(120),
  landmark: z.string().trim().max(120).optional(),
});
export type Address = z.infer<typeof addressSchema>;

export interface OrderLine { productId: string; storeId: string; name: string; image: string; unitPrice: number; quantity: number }

/** Prices come from the catalog, never from the browser; quantities must fit in stock. */
export function priceCart(items: CartItem[]) {
  if (!items.length || items.length > 50) throw new Error("Your cart is empty.");
  const merged = new Map<string, number>();
  for (const i of items) {
    if (!Number.isInteger(i.quantity) || i.quantity < 1) throw new Error("Invalid quantity in cart.");
    merged.set(i.productId, (merged.get(i.productId) ?? 0) + i.quantity);
  }
  const lines: OrderLine[] = [...merged].map(([id, quantity]) => {
    const p = productById(id);
    if (!p) throw new Error("An item in your cart is no longer available.");
    if (quantity > p.stock) throw new Error(`Only ${p.stock} of "${p.name}" in stock.`);
    return { productId: p.id, storeId: p.storeId, name: p.name, image: p.images[0] ?? "", unitPrice: p.price, quantity };
  });
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  return { lines, subtotal, delivery: DELIVERY_FEE, total: subtotal + DELIVERY_FEE };
}

/** Server callers must supply ownership read through the caller's protected store_owners rows. */
export function assertCanPurchase(lines: OrderLine[], ownedStoreIds: string[]) {
  if (lines.some((line) => ownedStoreIds.includes(line.storeId))) throw new Error("You cannot purchase products from your own store. Remove them from your cart.");
}
