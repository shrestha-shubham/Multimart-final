import type { Category, CategorySlug, Product, Store } from "./types";

const u = (id: string, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export const IMG = {
  headphones: "photo-1505740420928-5e560c06d30e",
  watch: "photo-1523275335684-37898b6baf30",
  sneakers: "photo-1542291026-7eecbc4a8d2b",
  camera: "photo-1526170375885-4d8ecf77b99f",
  perfume: "photo-1541643600914-78b084683601",
  sunglasses: "photo-1572635196237-14b3f281503f",
  backpack: "photo-1553062407-98eeb64c6a62",
  laptop: "photo-1496181133206-80ce9b88a853",
  phone: "photo-1511707171634-5f897ff02aa9",
  tshirt: "photo-1521572163474-6864f9cf17ab",
  jacket: "photo-1551028719-00167b16eac5",
  plant: "photo-1485955900006-10f4d324d411",
  chair: "photo-1567538096630-e0c55bd6374c",
  mug: "photo-1514228742587-6b1558fcca3d",
  skincare: "photo-1556228578-8c89e6adf883",
  lipstick: "photo-1586495777744-4413f21062fa",
  veg: "photo-1540420773420-3366772f4999",
  coffee: "photo-1559056199-641a0ac8b55e",
  football: "photo-1579952363873-27f3bade9f55",
  yoga: "photo-1601925260368-ae2f83cf8b7f",
  dumbbell: "photo-1583454110551-21f2fa2afe61",
  honey: "photo-1587049352846-4a222e784d38",
  keyboard: "photo-1587829741301-dc798b83add3",
  kitchen: "photo-1556909114-f6e7ad7d3136",
} as const;
type ImgKey = keyof typeof IMG;

export const categories: Category[] = [
  { slug: "electronics", name: "Electronics", image: u(IMG.headphones, 500), blurb: "Phones, audio & gadgets" },
  { slug: "fashion", name: "Fashion", image: u(IMG.jacket, 500), blurb: "Clothing & accessories" },
  { slug: "home-living", name: "Home & Living", image: u(IMG.plant, 500), blurb: "Decor, furniture, kitchen" },
  { slug: "beauty", name: "Beauty", image: u(IMG.skincare, 500), blurb: "Skincare & makeup" },
  { slug: "grocery", name: "Grocery", image: u(IMG.veg, 500), blurb: "Fresh & pantry staples" },
  { slug: "sports", name: "Sports", image: u(IMG.football, 500), blurb: "Fitness & outdoor" },
];

export const categoryName = (slug: CategorySlug) => categories.find((c) => c.slug === slug)?.name ?? slug;

export const stores: Store[] = [
  { id: "demo-electronics", name: "Demo Electronics", category: "electronics", description: "Trusted electronics retailer in New Road with genuine warranty products.", city: "Kathmandu", since: 2012, rating: 4.6, initials: "DE", hue: 230, shape: "square" },
  { id: "techworld", name: "TechWorld", category: "electronics", description: "Laptops, keyboards and computer accessories for work and play.", city: "Lalitpur", since: 2016, rating: 4.7, initials: "TW", hue: 200, shape: "circle" },
  { id: "gadget-zone", name: "Gadget Zone", category: "electronics", description: "Smartphones, smartwatches and the latest gadgets at fair prices.", city: "Pokhara", since: 2018, rating: 4.4, initials: "GZ", hue: 280, shape: "squircle" },
  { id: "click-studio", name: "Click Studio", category: "electronics", description: "Cameras and photography gear for creators across Nepal.", city: "Kathmandu", since: 2015, rating: 4.8, initials: "CS", hue: 15, shape: "circle" },
  { id: "fashion-corner", name: "Fashion Corner", category: "fashion", description: "Everyday fashion for men and women, curated in Durbarmarg.", city: "Kathmandu", since: 2014, rating: 4.5, initials: "FC", hue: 340, shape: "squircle" },
  { id: "urban-wear", name: "Urban Wear", category: "fashion", description: "Streetwear, jackets and sneakers for the city.", city: "Kathmandu", since: 2019, rating: 4.3, initials: "UW", hue: 260, shape: "square" },
  { id: "himal-threads", name: "Himal Threads", category: "fashion", description: "Locally made cotton tees and hemp backpacks.", city: "Bhaktapur", since: 2011, rating: 4.7, initials: "HT", hue: 140, shape: "circle" },
  { id: "shades-co", name: "Shades & Co.", category: "fashion", description: "Sunglasses and watches with style and UV protection.", city: "Pokhara", since: 2020, rating: 4.2, initials: "S&", hue: 60, shape: "square" },
  { id: "home-essentials", name: "Home Essentials", category: "home-living", description: "Furniture and decor to make your home feel complete.", city: "Lalitpur", since: 2013, rating: 4.6, initials: "HE", hue: 90, shape: "squircle" },
  { id: "kitchen-hub", name: "Kitchen Hub", category: "home-living", description: "Cookware and ceramics for the modern Nepali kitchen.", city: "Kathmandu", since: 2017, rating: 4.5, initials: "KH", hue: 30, shape: "circle" },
  { id: "green-nest", name: "Green Nest", category: "home-living", description: "Indoor plants and planters delivered within the valley.", city: "Kirtipur", since: 2021, rating: 4.8, initials: "GN", hue: 150, shape: "squircle" },
  { id: "beauty-basket", name: "Beauty Basket", category: "beauty", description: "Authentic skincare and makeup brands, sourced directly.", city: "Kathmandu", since: 2016, rating: 4.6, initials: "BB", hue: 0, shape: "circle" },
  { id: "glow-lab", name: "Glow Lab", category: "beauty", description: "Fragrances and serums for your daily ritual.", city: "Biratnagar", since: 2019, rating: 4.4, initials: "GL", hue: 320, shape: "square" },
  { id: "herbal-nepal", name: "Herbal Nepal", category: "beauty", description: "Natural, Himalayan herb-based personal care.", city: "Dhulikhel", since: 2010, rating: 4.7, initials: "HN", hue: 120, shape: "squircle" },
  { id: "fresh-mart", name: "Fresh Mart", category: "grocery", description: "Farm-fresh vegetables and daily groceries, delivered.", city: "Kathmandu", since: 2015, rating: 4.5, initials: "FM", hue: 135, shape: "square" },
  { id: "himalayan-pantry", name: "Himalayan Pantry", category: "grocery", description: "Wild honey, coffee and specialty foods from the hills.", city: "Ilam", since: 2012, rating: 4.9, initials: "HP", hue: 70, shape: "circle" },
  { id: "bhatbhateni-local", name: "Valley Grocers", category: "grocery", description: "Neighbourhood grocer with pantry staples at honest prices.", city: "Bhaktapur", since: 2009, rating: 4.3, initials: "VG", hue: 45, shape: "squircle" },
  { id: "sports-central", name: "Sports Central", category: "sports", description: "Football, cricket and fitness gear for every athlete.", city: "Kathmandu", since: 2014, rating: 4.6, initials: "SC", hue: 25, shape: "square" },
  { id: "peak-fitness", name: "Peak Fitness", category: "sports", description: "Home gym equipment, dumbbells and yoga essentials.", city: "Pokhara", since: 2018, rating: 4.5, initials: "PF", hue: 190, shape: "circle" },
  { id: "trek-gear", name: "Trek Gear Nepal", category: "sports", description: "Trekking backpacks, jackets and outdoor gear in Thamel.", city: "Kathmandu", since: 2008, rating: 4.8, initials: "TG", hue: 160, shape: "squircle" },
];

export const storeById = (id: string) => stores.find((s) => s.id === id);

type Seed = [name: string, storeId: string, img: ImgKey, price: number, stock: number, rating?: number, alt?: ImgKey];

const seeds: Seed[] = [
  ["Sony WH-1000XM5 Wireless Headphones", "demo-electronics", "headphones", 48500, 7, 4.8, "keyboard"],
  ["JBL Tune 520BT On-Ear Headphones", "demo-electronics", "headphones", 6999, 22, 4.4],
  ["Dell Inspiron 15 Laptop (i5, 16GB)", "techworld", "laptop", 98000, 4, 4.6, "keyboard"],
  ["Keychron K2 Mechanical Keyboard", "techworld", "keyboard", 13500, 12, 4.7, "laptop"],
  ["Samsung Galaxy A55 5G (8/256GB)", "gadget-zone", "phone", 54999, 9, 4.5],
  ["Amazfit GTS 4 Smartwatch", "gadget-zone", "watch", 21500, 15, 4.3],
  ["Canon EOS 200D II DSLR Kit", "click-studio", "camera", 89500, 3, 4.9, "laptop"],
  ["Fujifilm Instax Mini Camera", "click-studio", "camera", 12800, 0, 4.6],
  ["Classic Cotton Crew T-Shirt", "fashion-corner", "tshirt", 1290, 60, 4.2],
  ["Women's Denim Jacket", "fashion-corner", "jacket", 4500, 18, 4.5],
  ["Urban Bomber Jacket", "urban-wear", "jacket", 5800, 10, 4.4, "tshirt"],
  ["Street Runner Sneakers", "urban-wear", "sneakers", 7200, 14, 4.6],
  ["Handloom Organic Cotton Tee", "himal-threads", "tshirt", 1650, 40, 4.8],
  ["Hemp Everyday Backpack", "himal-threads", "backpack", 3800, 25, 4.7],
  ["Polarized Aviator Sunglasses", "shades-co", "sunglasses", 2499, 30, 4.1],
  ["Minimal Analog Wrist Watch", "shades-co", "watch", 6500, 8, 4.4],
  ["Teak Lounge Accent Chair", "home-essentials", "chair", 24500, 5, 4.6, "plant"],
  ["Ceramic Table Planter Set", "home-essentials", "plant", 2200, 20, 4.3],
  ["Handmade Ceramic Mug Set (4)", "kitchen-hub", "mug", 1850, 35, 4.7],
  ["Stainless Cookware Starter Kit", "kitchen-hub", "kitchen", 11500, 6, 4.5],
  ["Monstera Deliciosa (Medium)", "green-nest", "plant", 1800, 12, 4.9],
  ["Hydrating Daily Moisturizer 50ml", "beauty-basket", "skincare", 1650, 45, 4.6],
  ["Matte Velvet Lipstick", "beauty-basket", "lipstick", 990, 80, 4.4],
  ["Signature Eau de Parfum 100ml", "glow-lab", "perfume", 6800, 11, 4.5],
  ["Vitamin C Brightening Serum", "glow-lab", "skincare", 2400, 0, 4.3],
  ["Himalayan Herbal Face Care Kit", "herbal-nepal", "skincare", 2950, 16, 4.8, "honey"],
  ["Fresh Seasonal Vegetable Box (5kg)", "fresh-mart", "veg", 950, 50, 4.5],
  ["Ilam Organic Coffee Beans 500g", "himalayan-pantry", "coffee", 1450, 28, 4.9],
  ["Wild Himalayan Honey 1kg", "himalayan-pantry", "honey", 1800, 19, 4.8],
  ["Pantry Essentials Veg Pack", "bhatbhateni-local", "veg", 1250, 33, 4.2],
  ["Pro Match Football (Size 5)", "sports-central", "football", 3200, 24, 4.6],
  ["Training Running Shoes", "sports-central", "sneakers", 6400, 9, 4.4],
  ["Adjustable Dumbbell Pair 10kg", "peak-fitness", "dumbbell", 8900, 7, 4.7],
  ["Non-Slip Yoga Mat 6mm", "peak-fitness", "yoga", 2600, 30, 4.5],
  ["Trekking Backpack 45L", "trek-gear", "backpack", 9500, 13, 4.8],
  ["Windproof Trekking Jacket", "trek-gear", "jacket", 12500, 6, 4.7, "backpack"],
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const products: Product[] = seeds.map(([name, storeId, img, price, stock, rating, alt], i) => {
  const store = storeById(storeId)!;
  const day = new Date(Date.UTC(2026, 9, 15) - i * 86400000 * 2);
  return {
    id: slugify(name),
    name,
    storeId,
    category: store.category,
    price,
    comparePrice: i % 3 === 0 ? Math.round((price * 1.15) / 10) * 10 : undefined,
    stock,
    rating,
    reviews: rating ? 12 + ((i * 37) % 240) : undefined,
    images: [u(IMG[img]), u(IMG[alt ?? img], 801), u(IMG[img], 802)],
    description: `${name} from ${store.name}, ${store.city}. Carefully selected for quality and value, with genuine sourcing and local after-sales support. Delivery available across Nepal; inside the valley usually within 1–2 days.`,
    createdAt: day.toISOString(),
  };
});

export const productById = (id: string) => products.find((p) => p.id === id);
export const productsByStore = (storeId: string) => products.filter((p) => p.storeId === storeId);
export const formatNPR = (n: number) => `Rs. ${n.toLocaleString("en-IN")}`;
