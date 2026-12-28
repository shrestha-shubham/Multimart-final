export type CategorySlug = "electronics" | "fashion" | "home-living" | "beauty" | "grocery" | "sports";

export interface Category {
  slug: CategorySlug;
  name: string;
  image: string;
  blurb: string;
}

export interface Store {
  id: string;
  name: string;
  category: CategorySlug;
  description: string;
  city: string;
  since: number;
  rating: number;
  initials: string;
  /** oklch hue for the store's own brand color */
  hue: number;
  shape: "circle" | "square" | "squircle";
}

export interface Product {
  id: string;
  name: string;
  storeId: string;
  category: CategorySlug;
  price: number;
  comparePrice?: number | undefined;
  stock: number;
  rating?: number | undefined;
  reviews?: number | undefined;
  images: string[];
  description: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export type Role = "customer" | "seller";
export type LoginRole = Role | "admin";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string;
  storeId?: string | undefined;
  /** True only when a row exists in the protected admin_users table for this account. */
  isAdmin: boolean;
}
