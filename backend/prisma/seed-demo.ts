import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_CATEGORIES = [
  {
    slug: 'sweets',
    name: 'Sweets & Mithai',
    description: 'Pure ghee Mysore Pak, Kaju Katli, Motichoor Ladoo and handcrafted festive mithai.',
    imageUrl: '/images/cat-sweets.jpg',
    aspectRatio: '1:1',
    sortOrder: 1,
  },
  {
    slug: 'vegetables',
    name: 'Fresh Vegetables',
    description: 'Farm-fresh daily vegetables, leafy greens and crisp local produce delivered same day.',
    imageUrl: '/images/cat-vegetables.jpg',
    aspectRatio: '1:1',
    sortOrder: 2,
  },
  {
    slug: 'fashion',
    name: 'Clothes & Fashion',
    description: 'Breathable linen shirts, handloom-inspired kurtas and everyday wardrobe essentials.',
    imageUrl: '/images/cat-clothes.jpg',
    aspectRatio: '4:5',
    sortOrder: 3,
  },
  {
    slug: 'groceries',
    name: 'Grocery & Staples',
    description: 'Single-origin spices, cold-pressed groundnut oil, unpolished dals and daily essentials.',
    imageUrl: '/images/cat-grocery.jpg',
    aspectRatio: '1:1',
    sortOrder: 4,
  },
  {
    slug: 'electronics',
    name: 'Electronics & Audio',
    description: 'Wireless audio, fast chargers, smart wearables and everyday tech built to last.',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    aspectRatio: '1:1',
    sortOrder: 5,
  },
  {
    slug: 'home-kitchen',
    name: 'Home & Kitchen',
    description: 'Tri-ply cookware, smart appliances, cotton bedding and storage crafted for Indian homes.',
    imageUrl: 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
    aspectRatio: '4:5',
    sortOrder: 6,
  },
  {
    slug: 'personal-care',
    name: 'Personal Care',
    description: 'Dermatologically tested cleansers, mineral sunscreens and herbal hair oils.',
    imageUrl: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
    aspectRatio: '4:5',
    sortOrder: 7,
  },
  {
    slug: 'home-services',
    name: 'Home Services',
    description: 'AC servicing, RO water purifier checkup and appliance installation at transparent rates.',
    imageUrl: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=800&q=80',
    aspectRatio: '1:1',
    sortOrder: 8,
  },
];

const DEMO_PRODUCTS = [
  {
    slug: 'kaveri-anc-wireless-headphones',
    sku: 'BO-EL-101',
    name: 'Studio Quiet ANC Wireless Headphones (45h Battery)',
    brand: 'Kaveri Sound',
    categorySlug: 'electronics',
    shortSummary: 'Active noise cancellation, dual-device Bluetooth 5.3 and soft memory-foam earcups.',
    description:
      'Engineered for clear calls in busy Indian cities and distraction-free focus at home. Features 40mm dynamic drivers, USB-C fast charging (10 minutes gives 5 hours of playback), and a foldable travel hinge.',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 3999,
    salePrice: 2999,
    dealHours: 18,
    ratingAvg: 4.7,
    ratingCount: 318,
    stockQty: 24,
    freeDelivery: true,
    codAvailable: true,
    isTrending: true,
    isBestSeller: true,
    isFeatured: true,
    returnWindowDays: 7,
    returnShippingNote: 'Free pickup for defective or wrong items',
    warrantySummary: '1 Year Manufacturer Warranty across India',
    countryOfOrigin: 'India',
    variants: [
      { sku: 'BO-EL-101-NAVY', title: 'Midnight Navy', colorName: 'Midnight Navy', colorHex: '#14213D', price: 3999, salePrice: 2999, stockQty: 14 },
      { sku: 'BO-EL-101-SAND', title: 'Warm Sand', colorName: 'Warm Sand', colorHex: '#D6C7B2', price: 3999, salePrice: 2999, stockQty: 10 },
      { sku: 'BO-EL-101-SLATE', title: 'Slate Black', colorName: 'Slate Black', colorHex: '#2B303A', price: 3999, salePrice: 3199, stockQty: 0 },
    ],
    specs: [
      { label: 'Driver Size', value: '40 mm Neodymium' },
      { label: 'Playback Time', value: 'Up to 45 Hours (ANC Off)' },
      { label: 'Charging Port', value: 'USB Type-C Fast Charge' },
      { label: 'Weight', value: '245 g' },
    ],
    faqs: [
      { q: 'Does it work with both Android and iPhone?', a: 'Yes, Bluetooth 5.3 works with all Android phones, iPhones, and laptops, plus 3.5mm AUX.' },
    ],
  },
  {
    slug: 'triply-stainless-kadai-26cm',
    sku: 'BO-HK-204',
    name: 'Tri-Ply Stainless Steel Deep Kadai with Glass Lid (26 cm)',
    brand: 'Deccan Hearth',
    categorySlug: 'home-kitchen',
    shortSummary: 'Heavy-gauge 3-layer body for even heating on gas and induction stoves.',
    description:
      'Food-grade 304 stainless steel interior bonded with an aluminium core and induction-ready 430 steel base. Prevents hot spots so curries and stir-fries cook evenly with less oil.',
    images: [
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1584990347449-a5d9f800a783?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 2190,
    salePrice: 1649,
    dealHours: 18,
    ratingAvg: 4.8,
    ratingCount: 412,
    stockQty: 19,
    freeDelivery: true,
    codAvailable: true,
    isTrending: true,
    isBestSeller: true,
    returnWindowDays: 10,
    returnShippingNote: 'Free return within 10 days if unused',
    warrantySummary: '5 Year Warranty against base delamination',
    countryOfOrigin: 'India',
    variants: [
      { sku: 'BO-HK-204-24', title: '24 cm (2.5 L)', size: '24 cm', price: 1890, salePrice: 1449, stockQty: 9 },
      { sku: 'BO-HK-204-26', title: '26 cm (3.2 L)', size: '26 cm', price: 2190, salePrice: 1649, stockQty: 19 },
      { sku: 'BO-HK-204-28', title: '28 cm (4.0 L)', size: '28 cm', price: 2490, salePrice: 1999, stockQty: 6 },
    ],
    specs: [
      { label: 'Material', value: 'SS 304 Inner / Aluminium Core / SS 430 Outer' },
      { label: 'Thickness', value: '2.6 mm Heavy Gauge' },
      { label: 'Stove Compatibility', value: 'Gas, Induction, Ceramic' },
    ],
    faqs: [],
  },
  {
    slug: 'ilkal-cotton-everyday-kurta',
    sku: 'BO-FA-302',
    name: 'Pure Breathable Cotton Straight Kurta — Handloom Weave',
    brand: 'Hampi Looms',
    categorySlug: 'fashion',
    shortSummary: 'Pre-washed 100% combed cotton with side pockets and soft Mandarin collar.',
    description:
      'Tailored for warm Indian afternoons. Pre-shrunk breathable cotton fabric that softens with every wash, finished with reinforced seams and deep utility pockets.',
    images: [
      'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 1199,
    salePrice: 899,
    ratingAvg: 4.6,
    ratingCount: 189,
    stockQty: 35,
    freeDelivery: false,
    codAvailable: true,
    isNewArrival: true,
    isFeatured: true,
    returnWindowDays: 14,
    returnShippingNote: 'Free size exchange & easy 14-day return',
    warrantySummary: 'Quality guarantee against colour bleed',
    countryOfOrigin: 'India',
    variants: [
      { sku: 'BO-FA-302-S', title: 'S / Indigo', size: 'S', colorName: 'Indigo', colorHex: '#1E3A5F', price: 1199, salePrice: 899, stockQty: 8 },
      { sku: 'BO-FA-302-M', title: 'M / Indigo', size: 'M', colorName: 'Indigo', colorHex: '#1E3A5F', price: 1199, salePrice: 899, stockQty: 14 },
      { sku: 'BO-FA-302-L', title: 'L / Indigo', size: 'L', colorName: 'Indigo', colorHex: '#1E3A5F', price: 1199, salePrice: 899, stockQty: 13 },
      { sku: 'BO-FA-302-XL', title: 'XL / Indigo', size: 'XL', colorName: 'Indigo', colorHex: '#1E3A5F', price: 1199, salePrice: 899, stockQty: 0 },
    ],
    specs: [
      { label: 'Fabric', value: '100% Pre-washed Cotton' },
      { label: 'Fit', value: 'Regular Comfort Fit' },
    ],
    faqs: [],
  },
  {
    slug: 'cold-pressed-groundnut-oil-5l',
    sku: 'BO-GR-401',
    name: 'Wood-Pressed (Chekku) Groundnut Oil — 5 Litre Tin',
    brand: 'Tungabhadra Farms',
    categorySlug: 'groceries',
    shortSummary: 'Single-filtered, unrefined groundnut oil pressed below 45°C from local farms.',
    description:
      'Sourced from Ballari & Chitradurga groundnut harvests. Cold-pressed in traditional wooden ghani units without hexane, bleaching agents or artificial preservatives.',
    images: [
      'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 1320,
    salePrice: 1180,
    ratingAvg: 4.9,
    ratingCount: 540,
    stockQty: 42,
    freeDelivery: true,
    codAvailable: true,
    isBestSeller: true,
    isTrending: true,
    returnWindowDays: 3,
    returnShippingNote: 'Instant replacement if seal is tampered on arrival',
    warrantySummary: 'FSSAI Certified — Fresh Batch',
    countryOfOrigin: 'India',
    variants: [],
    specs: [
      { label: 'Net Quantity', value: '5 Litres (4.55 kg)' },
      { label: 'Extraction Method', value: 'Wood-Pressed (Lakdi Ghani)' },
    ],
    faqs: [],
  },
  {
    slug: 'gan-65w-fast-charger-3-port',
    sku: 'BO-EL-109',
    name: '65W GaN 3-Port Fast Charger (Laptop + Phone USB-C)',
    brand: 'VoltEdge India',
    categorySlug: 'electronics',
    shortSummary: 'BIS-certified compact charger with surge protection for Indian voltage.',
    description:
      'Charge a laptop and two phones simultaneously from a single Indian socket. Built-in temperature monitoring and surge protection.',
    images: [
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 2299,
    salePrice: 1799,
    dealHours: 18,
    ratingAvg: 4.5,
    ratingCount: 126,
    stockQty: 15,
    freeDelivery: true,
    codAvailable: true,
    isNewArrival: true,
    returnWindowDays: 7,
    returnShippingNote: '7-day easy replacement',
    warrantySummary: '18 Months Replacement Warranty',
    countryOfOrigin: 'India',
    variants: [],
    specs: [
      { label: 'Total Output', value: '65W Max (PD 3.0 + PPS)' },
      { label: 'Ports', value: '2x USB-C, 1x USB-A' },
    ],
    faqs: [],
  },
  {
    slug: 'cushioned-walking-sneakers',
    sku: 'BO-FA-310',
    name: 'CloudWalk Breathable Mesh Walking Shoes',
    brand: 'StrideWell',
    categorySlug: 'fashion',
    shortSummary: 'Lightweight EVA midsole with slip-resistant rubber grip for daily walks.',
    description:
      'Designed for 10,000+ daily steps on Indian pavements. Breathable engineered knit upper keeps feet cool while the arch-support insole reduces heel fatigue.',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 2699,
    salePrice: 1999,
    dealHours: 18,
    ratingAvg: 4.6,
    ratingCount: 205,
    stockQty: 18,
    freeDelivery: true,
    codAvailable: true,
    isBestSeller: true,
    isFeatured: true,
    returnWindowDays: 14,
    returnShippingNote: 'Free size exchange within 14 days',
    warrantySummary: '90 Days Sole & Stitching Warranty',
    countryOfOrigin: 'Vietnam',
    importerDetails: 'Bellary Online Retail Pvt. Ltd., Ballari, Karnataka',
    variants: [
      { sku: 'BO-FA-310-7', title: 'UK 7', size: 'UK 7', price: 2699, salePrice: 1999, stockQty: 5 },
      { sku: 'BO-FA-310-8', title: 'UK 8', size: 'UK 8', price: 2699, salePrice: 1999, stockQty: 7 },
      { sku: 'BO-FA-310-9', title: 'UK 9', size: 'UK 9', price: 2699, salePrice: 1999, stockQty: 6 },
      { sku: 'BO-FA-310-10', title: 'UK 10', size: 'UK 10', price: 2699, salePrice: 1999, stockQty: 0 },
    ],
    specs: [
      { label: 'Upper', value: 'Engineered Knit Mesh' },
      { label: 'Sole', value: 'Dual-Density EVA + Rubber Grip' },
    ],
    faqs: [],
  },
  {
    slug: 'mineral-sunscreen-spf50-pa4',
    sku: 'BO-PC-501',
    name: 'Daily Barrier Mineral Sunscreen SPF 50 PA++++ (No White Cast)',
    brand: 'VedaPure',
    categorySlug: 'personal-care',
    shortSummary: 'Fragrance-free, sweat-resistant broad-spectrum protection for Indian skin tones.',
    description:
      'Formulated with non-nano zinc oxide, niacinamide and ceramides. Absorbs cleanly in 20 seconds without greasiness or white cast.',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 599,
    salePrice: 499,
    ratingAvg: 4.8,
    ratingCount: 287,
    stockQty: 50,
    freeDelivery: false,
    codAvailable: true,
    isNewArrival: true,
    isTrending: true,
    returnWindowDays: 7,
    returnShippingNote: 'Returnable if seal is unopened',
    warrantySummary: 'Dermatologically Tested • Paraben & Fragrance Free',
    countryOfOrigin: 'India',
    variants: [],
    specs: [
      { label: 'Volume', value: '50 g' },
      { label: 'Protection', value: 'SPF 50 PA++++ (UVA + UVB)' },
    ],
    faqs: [],
  },
  {
    slug: 'copper-bottom-pressure-cooker-3l',
    sku: 'BO-HK-212',
    name: 'Hard-Anodised Outer Lid Pressure Cooker (3 Litre)',
    brand: 'Deccan Hearth',
    categorySlug: 'home-kitchen',
    shortSummary: 'ISI certified safety valve, cool-touch handles and fast heat retention.',
    description:
      'Ideal for families of 3–4. Thick 4mm base prevents scorching of dal and rice while saving cooking gas.',
    images: [
      'https://images.unsplash.com/photo-1584990347449-a5d9f800a783?auto=format&fit=crop&w=900&q=80',
    ],
    basePrice: 2250,
    salePrice: 1890,
    ratingAvg: 4.7,
    ratingCount: 164,
    stockQty: 11,
    freeDelivery: true,
    codAvailable: true,
    isFeatured: true,
    returnWindowDays: 10,
    returnShippingNote: '10-day return if unused',
    warrantySummary: '5 Year Warranty • ISI Certified',
    countryOfOrigin: 'India',
    variants: [],
    specs: [
      { label: 'Capacity', value: '3 Litres' },
      { label: 'Body', value: 'Hard-Anodised Aluminium' },
    ],
    faqs: [],
  },
  {
    slug: 'bellary-ghee-mysore-pak-500g',
    sku: 'BO-SW-101',
    name: 'Pure Ghee Mysore Pak & Festive Mithai Box (500 g)',
    brand: 'Bellary Mithai House',
    categorySlug: 'sweets',
    shortSummary: 'Freshly prepared pure cow-ghee Mysore Pak, Kaju Katli & Motichoor Ladoo.',
    description:
      'Handcrafted daily in small batches using A2 cow ghee, premium cashews and cardamom. Packed in food-grade tamper-proof boxes for gifting and family celebrations.',
    images: ['/images/cat-sweets.jpg'],
    basePrice: 420,
    salePrice: 349,
    dealHours: 24,
    ratingAvg: 4.9,
    ratingCount: 284,
    stockQty: 40,
    freeDelivery: true,
    codAvailable: true,
    isTrending: true,
    isBestSeller: true,
    isFeatured: true,
    returnWindowDays: 2,
    returnShippingNote: 'Instant replacement for damaged or tampered seal',
    warrantySummary: 'Freshly prepared same day',
    countryOfOrigin: 'India',
    variants: [
      { sku: 'BO-SW-101-500G', title: '500 g Assorted', price: 420, salePrice: 349, stockQty: 25 },
      { sku: 'BO-SW-101-1KG', title: '1 kg Family Box', price: 799, salePrice: 649, stockQty: 15 },
    ],
    specs: [
      { label: 'Shelf Life', value: '10 Days (Cool & Dry Place)' },
      { label: 'Key Ingredient', value: '100% Pure Cow Ghee & Cashews' },
    ],
    faqs: [],
  },
  {
    slug: 'farm-fresh-daily-veg-basket',
    sku: 'BO-VG-101',
    name: 'Farm-Fresh Daily Vegetables Basket (4 kg Combo)',
    brand: 'Ballari Farm Direct',
    categorySlug: 'vegetables',
    shortSummary: 'Morning-harvested tomatoes, onions, okra, carrots, capsicum & leafy greens.',
    description:
      'Picked early morning from local farms around Ballari, washed, graded and delivered in breathable eco-baskets the same day.',
    images: ['/images/cat-vegetables.jpg'],
    basePrice: 260,
    salePrice: 199,
    dealHours: 12,
    ratingAvg: 4.8,
    ratingCount: 392,
    stockQty: 60,
    freeDelivery: true,
    codAvailable: true,
    isTrending: true,
    isBestSeller: true,
    isFeatured: true,
    returnWindowDays: 1,
    returnShippingNote: 'No-questions freshness replacement at doorstep',
    warrantySummary: 'Same-day farm harvest guarantee',
    countryOfOrigin: 'India',
    variants: [
      { sku: 'BO-VG-101-4KG', title: '4 kg Family Pack', price: 260, salePrice: 199, stockQty: 35 },
      { sku: 'BO-VG-101-2KG', title: '2 kg Mini Pack', price: 145, salePrice: 115, stockQty: 25 },
    ],
    specs: [
      { label: 'Harvested', value: 'Same Morning' },
      { label: 'Includes', value: 'Tomatoes, Onions, Carrots, Capsicum, Okra, Spinach' },
    ],
    faqs: [],
  },
  {
    slug: 'bellary-linen-sky-shirt',
    sku: 'BO-CL-101',
    name: 'Breathable Sky-Blue Linen Shirt & Kurta Collection',
    brand: 'Hampi Looms',
    categorySlug: 'fashion',
    shortSummary: 'Pre-washed 100% cotton-linen blend tailored for all-day Indian comfort.',
    description:
      'Woven from breathable long-staple cotton and European flax linen. Softens with every wash and stays crisp from morning work to evening outings.',
    images: ['/images/cat-clothes.jpg'],
    basePrice: 1599,
    salePrice: 1199,
    dealHours: 36,
    ratingAvg: 4.7,
    ratingCount: 215,
    stockQty: 30,
    freeDelivery: true,
    codAvailable: true,
    isTrending: true,
    isNewArrival: true,
    isFeatured: true,
    returnWindowDays: 10,
    returnShippingNote: 'Free size exchange & doorstep pickup',
    warrantySummary: 'Colorfast & pre-shrunk fabric guarantee',
    countryOfOrigin: 'India',
    variants: [
      { sku: 'BO-CL-101-M', title: 'Sky Blue • M', size: 'M', colorName: 'Sky Blue', colorHex: '#7DD3FC', price: 1599, salePrice: 1199, stockQty: 12 },
      { sku: 'BO-CL-101-L', title: 'Sky Blue • L', size: 'L', colorName: 'Sky Blue', colorHex: '#7DD3FC', price: 1599, salePrice: 1199, stockQty: 10 },
      { sku: 'BO-CL-101-XL', title: 'Olive Sage • XL', size: 'XL', colorName: 'Olive Sage', colorHex: '#6B7F6E', price: 1599, salePrice: 1199, stockQty: 8 },
    ],
    specs: [
      { label: 'Fabric', value: '60% Cotton, 40% Linen' },
      { label: 'Fit', value: 'Tailored Regular Fit' },
    ],
    faqs: [],
  },
];

const DEMO_HOME_ADS = [
  {
    slot: 'spotlight',
    tag: 'Fresh Harvest Today',
    title: 'Farm-Fresh Vegetables Basket (4 kg)',
    subtitle: 'Morning-picked tomatoes, greens, carrots & staples • Same-day Ballari delivery',
    price: 199,
    compareAtPrice: 260,
    discountBadge: '24% OFF',
    imageUrl: '/images/cat-vegetables.jpg',
    ctaText: 'Shop Fresh',
    linkType: 'category',
    linkValue: 'vegetables',
    isSponsored: false,
    sortOrder: 1,
  },
  {
    slot: 'side',
    tag: 'Festive Sweets',
    title: 'Pure Ghee Mysore Pak & Mithai',
    subtitle: 'Fresh daily batch • Kaju Katli & Ladoo',
    price: 349,
    compareAtPrice: 420,
    discountBadge: '17% OFF',
    imageUrl: '/images/cat-sweets.jpg',
    ctaText: 'Order Sweets',
    linkType: 'category',
    linkValue: 'sweets',
    isSponsored: true,
    sortOrder: 1,
  },
  {
    slot: 'side',
    tag: 'New Season Clothes',
    title: 'Linen Shirts & Cotton Kurtas',
    subtitle: 'Pre-washed breathable styles • Free exchange',
    price: 899,
    compareAtPrice: 1199,
    discountBadge: '25% OFF',
    imageUrl: '/images/cat-clothes.jpg',
    ctaText: 'Shop Clothes',
    linkType: 'category',
    linkValue: 'fashion',
    isSponsored: false,
    sortOrder: 2,
  },
  {
    slot: 'mini',
    tag: 'Daily Grocery',
    title: 'Spices, Rice & Cold-Pressed Oil',
    subtitle: 'Pure kitchen staples',
    price: 299,
    pricePrefix: 'From',
    discountBadge: 'Fresh Stock',
    imageUrl: '/images/cat-grocery.jpg',
    ctaText: 'Shop',
    linkType: 'category',
    linkValue: 'groceries',
    isSponsored: false,
    sortOrder: 1,
  },
  {
    slot: 'mini',
    tag: 'Sweets Box',
    title: 'Assorted Ghee Mithai (500 g)',
    subtitle: 'Gift-ready festive pack',
    price: 349,
    compareAtPrice: 420,
    discountBadge: '17% OFF',
    imageUrl: '/images/cat-sweets.jpg',
    ctaText: 'Shop',
    linkType: 'product',
    linkValue: 'bellary-ghee-mysore-pak-500g',
    isSponsored: true,
    sortOrder: 2,
  },
  {
    slot: 'mini',
    tag: 'Fresh Vegetables',
    title: 'Daily Farm Veg Combo (4 kg)',
    subtitle: 'Zero-plastic eco basket',
    price: 199,
    compareAtPrice: 260,
    discountBadge: '24% OFF',
    imageUrl: '/images/cat-vegetables.jpg',
    ctaText: 'Shop',
    linkType: 'product',
    linkValue: 'farm-fresh-daily-veg-basket',
    isSponsored: false,
    sortOrder: 3,
  },
  {
    slot: 'mini',
    tag: 'Clothes Deal',
    title: 'Sky-Blue Linen Shirt',
    subtitle: 'Breathable cotton-linen',
    price: 1199,
    compareAtPrice: 1599,
    discountBadge: '25% OFF',
    imageUrl: '/images/cat-clothes.jpg',
    ctaText: 'Shop',
    linkType: 'product',
    linkValue: 'bellary-linen-sky-shirt',
    isSponsored: false,
    sortOrder: 4,
  },
];

async function main() {
  console.log('==========================================================');
  console.log('DEMO data — edit or delete from Admin Panel (/admin)');
  console.log('==========================================================');

  const catMap = new Map<string, string>();
  for (const cat of DEMO_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    catMap.set(cat.slug, saved.id);
  }

  for (const p of DEMO_PRODUCTS) {
    const categoryId = catMap.get(p.categorySlug)!;
    const saleEndsAt = p.dealHours ? new Date(Date.now() + p.dealHours * 3600 * 1000) : null;

    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (!existing) {
      const created = await prisma.product.create({
        data: {
          slug: p.slug,
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          categoryId,
          shortSummary: p.shortSummary,
          description: p.description,
          basePrice: p.basePrice,
          salePrice: p.salePrice,
          saleEndsAt,
          stockQty: p.stockQty,
          freeDelivery: p.freeDelivery,
          codAvailable: p.codAvailable,
          returnable: true,
          returnWindowDays: p.returnWindowDays,
          returnShippingNote: p.returnShippingNote,
          warrantySummary: p.warrantySummary,
          countryOfOrigin: p.countryOfOrigin,
          importerDetails: p.importerDetails ?? null,
          isTrending: Boolean(p.isTrending),
          isBestSeller: Boolean(p.isBestSeller),
          isNewArrival: Boolean(p.isNewArrival),
          isFeatured: Boolean(p.isFeatured),
          ratingAvg: p.ratingAvg,
          ratingCount: p.ratingCount,
          specs: p.specs,
          faqs: p.faqs,
          images: {
            create: p.images.map((url, idx) => ({ url, alt: p.name, sortOrder: idx })),
          },
          priceHistory: {
            create: [
              { price: p.basePrice, recordedAt: new Date(Date.now() - 5 * 86400000) },
              { price: p.salePrice ?? p.basePrice, recordedAt: new Date() },
            ],
          },
        },
      });

      for (const v of p.variants) {
        const createdVar = await prisma.productVariant.create({
          data: {
            productId: created.id,
            sku: v.sku,
            title: v.title,
            colorHex: 'colorHex' in v ? v.colorHex : null,
            attributes: {
              ...('size' in v && v.size ? { size: v.size } : {}),
              ...('colorName' in v && v.colorName ? { color: v.colorName } : {}),
              ...('colorHex' in v && v.colorHex ? { colorHex: v.colorHex } : {}),
            },
            price: v.price,
            salePrice: v.salePrice,
            stockQty: v.stockQty,
            isActive: true,
          },
        });
        await prisma.priceHistory.createMany({
          data: [
            { productId: created.id, variantId: createdVar.id, price: v.price, recordedAt: new Date(Date.now() - 5 * 86400000) },
            { productId: created.id, variantId: createdVar.id, price: v.salePrice ?? v.price, recordedAt: new Date() },
          ],
        });
      }
    } else {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          brand: p.brand,
          freeDelivery: p.freeDelivery,
          codAvailable: p.codAvailable,
          isBestSeller: Boolean(p.isBestSeller),
          saleEndsAt,
        },
      });
    }
  }

  // Offers
  const offers = [
    {
      code: 'BELLARY10',
      title: 'Weekend Home & Tech Savings (10% Off)',
      description: 'Flat 10% off your order with transparent pricing.',
      discountType: 'PERCENT',
      discountVal: 10,
      minOrderValue: 499,
      startsAt: new Date(Date.now() - 86400000),
      endsAt: new Date(Date.now() + 30 * 86400000),
      isActive: true,
    },
    {
      code: 'LOOM200',
      title: 'Winter Cotton & Footwear Fair',
      description: 'Extra ₹200 off orders above ₹1,999.',
      discountType: 'FLAT',
      discountVal: 200,
      minOrderValue: 1999,
      startsAt: new Date(Date.now() - 86400000),
      endsAt: new Date(Date.now() + 30 * 86400000),
      isActive: true,
    },
  ];
  for (const off of offers) {
    await prisma.offer.upsert({
      where: { code: off.code },
      update: {},
      create: off,
    });
  }

  // Home Ads (upgrade legacy default ads automatically, while preserving custom admin edits)
  const existingAdsCount = await prisma.homeAd.count();
  const hasLegacyHeadphoneAd = await prisma.homeAd.findFirst({
    where: { slot: 'spotlight', title: 'Studio Quiet ANC Headphones' },
  });
  if (existingAdsCount === 0 || hasLegacyHeadphoneAd) {
    if (hasLegacyHeadphoneAd) {
      await prisma.homeAd.deleteMany();
    }
    await prisma.homeAd.createMany({
      data: DEMO_HOME_ADS,
    });
  }

  console.log('[seed-demo] DEMO data — edit or delete from Admin complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
