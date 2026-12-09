import { count, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  adminUsers,
  categories,
  heroSlides,
  homepageFeatures,
  inventory,
  productImages,
  products,
  productVariants,
  siteSettings,
} from '../db/schema.ts';
import { hashPassword } from './auth.ts';

let seedPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runIdempotentSeed().catch((err) => {
      seedPromise = null;
      console.error('Seed failed:', err);
      throw err;
    });
  }
  return seedPromise;
}

export function isLocalDevEnv(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.ADMIN_DEV_SEED === 'true'
  );
}

async function upsertSetting(key: string, value: Record<string, unknown>) {
  await db
    .insert(siteSettings)
    .values({ key, value })
    .onConflictDoNothing({ target: siteSettings.key });
}

export async function runIdempotentSeed(): Promise<void> {
  // 1. Site Settings (only insert if missing so admin edits persist)
  await upsertSetting('branding', {
    brandName: 'MenStyle',
    taglineBn: 'পুরুষদের আধুনিক ও স্টাইলিশ পোশাক',
    logoUrl: null,
    faviconUrl: null,
  });

  await upsertSetting('delivery', {
    dhakaChargeBdt: 70,
    outsideDhakaChargeBdt: 130,
    freeDeliveryThresholdBdt: 3000,
    estimatedDhakaDays: '১-২ কার্যদিবস',
    estimatedOutsideDays: '২-৪ কার্যদিবস',
  });

  await upsertSetting('checkout', {
    instructionsBn:
      'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা। পণ্য হাতে পেয়ে ডেলিভারি প্রতিনিধির কাছে মূল্য পরিশোধ করুন।',
    codNoticeBn: 'ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে টাকা পরিশোধ)',
    supportPhone: '',
    confirmationMessageBn:
      'আপনার অর্ডারটি সফলভাবে গৃহীত হয়েছে। আমাদের প্রতিনিধি শীঘ্রই কল করে অর্ডারটি নিশ্চিত করবেন।',
    fieldLabels: {
      fullName: 'পূর্ণ নাম',
      phone: 'মোবাইল নম্বর',
      district: 'জেলা',
      thana: 'থানা / উপজেলা',
      address: 'সম্পূর্ণ ঠিকানা',
      note: 'অর্ডার নোট (ঐচ্ছিক)',
    },
  });

  await upsertSetting('content', {
    categoryHeadingBn: 'আমাদের ক্যাটাগরি',
    popularHeadingBn: 'জনপ্রিয় কালেকশন',
    offersHeadingBn: 'বিশেষ অফার কালেকশন',
    aboutTitleBn: 'আমাদের সম্পর্কে',
    aboutBodyBn:
      'MenStyle আধুনিক পুরুষদের জন্য রুচিশীল, আরামদায়ক এবং মানসম্মত পোশাকের একটি বিশ্বস্ত ফ্যাশন ব্র্যান্ড। প্রিমিয়াম ফেব্রিক, সূক্ষ্ম এমব্রয়ডারি এবং নিখুঁত সেলাইয়ের সমন্বয়ে আমরা তৈরি করি পাঞ্জাবি, শার্ট, টি-শার্ট, পোলো এবং প্যান্ট।',
    contactTitleBn: 'যোগাযোগ করুন',
    contactSubtitleBn:
      'পণ্য বা অর্ডার সম্পর্কিত যেকোনো সহায়তার জন্য আমাদের সাথে যোগাযোগ করুন।',
    contactEmail: '',
    contactAddressBn: 'ঢাকা, বাংলাদেশ',
    footerTextBn: 'পুরুষদের আধুনিক ও স্টাইলিশ পোশাক।',
    socialLinks: {
      facebook: '',
      instagram: '',
      youtube: '',
    },
  });

  // 2. Development-only Admin Account (never enabled in production unless ADMIN_DEV_SEED=true)
  if (isLocalDevEnv()) {
    const [{ total: adminCount }] = await db
      .select({ total: count() })
      .from(adminUsers);
    if (adminCount === 0) {
      const passwordHash = await hashPassword('admin');
      await db
        .insert(adminUsers)
        .values({
          username: 'admin',
          email: null,
          fullName: 'MenStyle Administrator',
          passwordHash,
          role: 'super_admin',
          mustChangePassword: true,
          isActive: true,
        })
        .onConflictDoNothing({ target: adminUsers.username });
    }
  }

  // 3. Trust Features
  const [{ total: featureCount }] = await db
    .select({ total: count() })
    .from(homepageFeatures);
  if (featureCount === 0) {
    await db.insert(homepageFeatures).values([
      {
        title: '১০০% কোয়ালিটি গ্যারান্টি',
        subtitle: 'বাছাইকৃত প্রিমিয়াম ফেব্রিক ও নিখুঁত সেলাই',
        iconName: 'ShieldCheck',
        sortOrder: 1,
        isActive: true,
      },
      {
        title: 'সারাদেশে দ্রুত ডেলিভারি',
        subtitle: 'ঢাকা ও সারাদেশে ক্যাশ অন ডেলিভারি',
        iconName: 'Truck',
        sortOrder: 2,
        isActive: true,
      },
      {
        title: 'নির্ভরযোগ্য কাস্টমার সাপোর্ট',
        subtitle: 'প্রতিদিন দ্রুত সহায়তা ও অর্ডার আপডেট',
        iconName: 'Headphones',
        sortOrder: 3,
        isActive: true,
      },
      {
        title: 'সহজ রিটার্ন ও এক্সচেঞ্জ',
        subtitle: 'সাইজ বা পণ্যে সমস্যায় ঝামেলামুক্ত এক্সচেঞ্জ',
        iconName: 'RefreshCw',
        sortOrder: 4,
        isActive: true,
      },
    ]);
  }

  // 4. Hero Slides
  const [{ total: heroCount }] = await db
    .select({ total: count() })
    .from(heroSlides);
  if (heroCount === 0) {
    await db.insert(heroSlides).values([
      {
        subtitle: 'আধুনিক পুরুষদের',
        title: 'স্টাইলিশ কালেকশন',
        description: 'পাঞ্জাবি, শার্ট, টি-শার্ট, পোলো ও আরো অনেক কিছু',
        badgeText: 'নতুন কালেকশন',
        ctaText: 'এখনই কিনুন',
        ctaLink: '/category/panjabi',
        desktopImageUrl:
          '/src/assets/images/hero_panjabi_navy_1795280859533.jpg',
        mobileImageUrl:
          '/src/assets/images/hero_panjabi_navy_1795280859533.jpg',
        focalPointX: 75,
        focalPointY: 25,
        sortOrder: 1,
        isActive: true,
      },
      {
        subtitle: 'প্রিমিয়াম ফ্যাশন',
        title: 'ক্যাজুয়াল শার্ট কালেকশন',
        description:
          'প্রতিদিনের অফিস ও আড্ডার জন্য আরামদায়ক কটন ও লিনেন শার্ট',
        badgeText: 'নতুন কালেকশন',
        ctaText: 'এখনই কিনুন',
        ctaLink: '/category/shirts',
        desktopImageUrl:
          '/src/assets/images/hero_casual_shirt_1795280859360.jpg',
        mobileImageUrl:
          '/src/assets/images/hero_casual_shirt_1795280859360.jpg',
        focalPointX: 76,
        focalPointY: 22,
        sortOrder: 2,
        isActive: true,
      },
      {
        subtitle: 'মডার্ন এসেনশিয়ালস',
        title: 'আধুনিক টি-শার্ট কালেকশন',
        description: 'সফট কম্বড কটন ও হেভিওয়েট মিনিমালিস্ট টি-শার্ট',
        badgeText: 'নতুন কালেকশন',
        ctaText: 'এখনই কিনুন',
        ctaLink: '/category/t-shirts',
        desktopImageUrl:
          '/src/assets/images/hero_modern_tshirt_1795280937363.jpg',
        mobileImageUrl:
          '/src/assets/images/hero_modern_tshirt_1795280937363.jpg',
        focalPointX: 78,
        focalPointY: 20,
        sortOrder: 3,
        isActive: true,
      },
    ]);
  }

  // 5. Six Categories
  const [{ total: catCount }] = await db
    .select({ total: count() })
    .from(categories);
  if (catCount === 0) {
    await db
      .insert(categories)
      .values([
        {
          nameBn: 'পাঞ্জাবি',
          nameEn: 'Panjabi',
          slug: 'panjabi',
          description: 'প্রিমিয়াম এমব্রয়ডারি পাঞ্জাবি ও জুব্বা কালেকশন',
          imageUrl:
            '/src/assets/images/prod_embroidered_panjabi_1795280859101.jpg',
          sortOrder: 1,
          isActive: true,
        },
        {
          nameBn: 'শার্ট',
          nameEn: 'Shirts',
          slug: 'shirts',
          description: 'ফরমাল ও ক্যাজুয়াল কটন শার্ট কালেকশন',
          imageUrl:
            '/src/assets/images/prod_casual_cotton_shirt_1795280864203.jpg',
          sortOrder: 2,
          isActive: true,
        },
        {
          nameBn: 'টি-শার্ট',
          nameEn: 'T-shirts',
          slug: 't-shirts',
          description: 'প্রিমিয়াম সলিড ও ওভারসাইজড টি-শার্ট',
          imageUrl: '/src/assets/images/prod_black_tshirt_1795280859489.jpg',
          sortOrder: 3,
          isActive: true,
        },
        {
          nameBn: 'পোলো',
          nameEn: 'Polo',
          slug: 'polo',
          description: 'ক্লাসিক পিকে কটন পোলো শার্ট',
          imageUrl: '/src/assets/images/prod_classic_polo_1795280859102.jpg',
          sortOrder: 4,
          isActive: true,
        },
        {
          nameBn: 'প্যান্ট',
          nameEn: 'Pants',
          slug: 'pants',
          description: 'স্লিম ফিট চিনো ও প্রিমিয়াম ডেনিম জিন্স',
          imageUrl: '/src/assets/images/prod_slim_chino_1795280860797.jpg',
          sortOrder: 5,
          isActive: true,
        },
        {
          nameBn: 'অফার কালেকশন',
          nameEn: 'Offers',
          slug: 'offers',
          description: 'বিশেষ ছাড়ে সেরা মেনসওয়্যার কালেকশন',
          imageUrl: '/src/assets/images/cat_offers_banner_1795280858921.jpg',
          sortOrder: 6,
          isActive: true,
        },
      ])
      .onConflictDoNothing({ target: categories.slug });
  }

  // 6. Ten Demonstration Products
  const [{ total: prodCount }] = await db
    .select({ total: count() })
    .from(products);
  if (prodCount === 0) {
    const allCats = await db.select().from(categories);
    const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

    const seedProducts = [
      {
        categorySlug: 'panjabi',
        nameBn: 'প্রিমিয়াম এমব্রয়ডারি পাঞ্জাবি',
        nameEn: 'Premium Embroidered Panjabi',
        slug: 'premium-embroidered-panjabi',
        descriptionBn:
          'উন্নত মানের সফট কটন ফেব্রিকে তৈরি প্রিমিয়াম নেভি-ব্লু এমব্রয়ডারি পাঞ্জাবি। কলার ও প্লেটে নিখুঁত সুতার কাজ, যা উৎসব ও বিশেষ অনুষ্ঠানের জন্য আদর্শ।',
        descriptionEn:
          'Crafted from breathable premium combed cotton with intricate tonal embroidery along the collar and placket.',
        sku: 'MS-PNJ-001',
        priceBdt: 1850,
        originalPriceBdt: 2450,
        isFeatured: true,
        isOffer: true,
        sortOrder: 1,
        salesCount: 142,
        imageUrl:
          '/src/assets/images/prod_embroidered_panjabi_1795280859101.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'নেভি ব্লু', hex: '#173568' },
          { name: 'ব্ল্যাক', hex: '#181818' },
        ],
      },
      {
        categorySlug: 'shirts',
        nameBn: 'ক্যাজুয়াল কটন শার্ট',
        nameEn: 'Casual Cotton Shirt',
        slug: 'casual-cotton-shirt',
        descriptionBn:
          '১০০% প্রিমিয়াম অক্সফোর্ড কটন দিয়ে তৈরি আরামদায়ক ক্যাজুয়াল শার্ট। সারাদিন সতেজ ও স্মার্ট লুকের জন্য পারফেক্ট ফিট।',
        descriptionEn:
          'Tailored 100% breathable Oxford cotton casual button-down shirt built for all-day comfort.',
        sku: 'MS-SHT-002',
        priceBdt: 1250,
        originalPriceBdt: 1650,
        isFeatured: true,
        isOffer: true,
        sortOrder: 2,
        salesCount: 118,
        imageUrl:
          '/src/assets/images/prod_casual_cotton_shirt_1795280864203.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'স্কাই ব্লু', hex: '#8CB4E0' },
          { name: 'নেভি ব্লু', hex: '#173568' },
        ],
      },
      {
        categorySlug: 't-shirts',
        nameBn: 'প্রিমিয়াম ব্ল্যাক টি-শার্ট',
        nameEn: 'Premium Black T-shirt',
        slug: 'premium-black-t-shirt',
        descriptionBn:
          '২২০ জিএসএম সুপার-সফট কম্বড কটন সিঙ্গেল জার্সি টি-শার্ট। কালার গ্যারান্টি ও নিখুঁত রাউন্ড নেক ফিনিশিং।',
        descriptionEn:
          '220 GSM heavyweight combed cotton crew-neck t-shirt with structured collar and clean silhouette.',
        sku: 'MS-TSH-003',
        priceBdt: 750,
        originalPriceBdt: 950,
        isFeatured: true,
        isOffer: true,
        sortOrder: 3,
        salesCount: 185,
        imageUrl: '/src/assets/images/prod_black_tshirt_1795280859489.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'ব্ল্যাক', hex: '#181818' },
          { name: 'নেভি ব্লু', hex: '#173568' },
        ],
      },
      {
        categorySlug: 'polo',
        nameBn: 'ক্লাসিক কটন পোলো শার্ট',
        nameEn: 'Classic Cotton Polo Shirt',
        slug: 'classic-cotton-polo-shirt',
        descriptionBn:
          'ব্রিদেবল পিকে কটন নিট ফেব্রিকের ক্লাসিক পোলো শার্ট। অফিস কিংবা উইকেন্ড আউটিংয়ে অভিজাত লুকের নিশ্চয়তা।',
        descriptionEn:
          'Classic breathable pique cotton polo featuring structured rib collar and two-button placket.',
        sku: 'MS-PLO-004',
        priceBdt: 950,
        originalPriceBdt: 1250,
        isFeatured: true,
        isOffer: true,
        sortOrder: 4,
        salesCount: 96,
        imageUrl: '/src/assets/images/prod_classic_polo_1795280859102.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'নেভি ব্লু', hex: '#173568' },
          { name: 'স্টিল ব্লু', hex: '#4C6E91' },
        ],
      },
      {
        categorySlug: 'pants',
        nameBn: 'স্লিম ফিট চিনো প্যান্ট',
        nameEn: 'Slim Fit Chino Pant',
        slug: 'slim-fit-chino-pant',
        descriptionBn:
          'হালকা স্ট্রেচেবল টুইল কটনের স্লিম ফিট চিনো প্যান্ট। শার্ট বা পোলোর সাথে ফরমাল ও ক্যাজুয়াল উভয় লুকেই মানানসই।',
        descriptionEn:
          'Stretch cotton twill chinos with a clean tapered leg and reinforced seams.',
        sku: 'MS-PNT-005',
        priceBdt: 1550,
        originalPriceBdt: 1950,
        isFeatured: true,
        isOffer: true,
        sortOrder: 5,
        salesCount: 109,
        imageUrl: '/src/assets/images/prod_slim_chino_1795280860797.jpg',
        sizes: ['30', '32', '34', '36'],
        colors: [
          { name: 'খাকি', hex: '#C2AE8D' },
          { name: 'নেভি ব্লু', hex: '#173568' },
        ],
      },
      {
        categorySlug: 'panjabi',
        nameBn: 'প্রিমিয়াম জুব্বা',
        nameEn: 'Premium Jubba',
        slug: 'premium-jubba',
        descriptionBn:
          'নরম ও আরামদায়ক প্রিমিয়াম কটন ব্লেন্ডে তৈরি মার্জিত জুব্বা। কলার ও কাফে সূক্ষ্ম নেভি-ব্লু পাইপিংয়ের পরিচ্ছন্ন ডিজাইন।',
        descriptionEn:
          'Tailored ivory cotton-blend Jubba finished with refined navy piping at the collar and cuffs.',
        sku: 'MS-JUB-006',
        priceBdt: 1650,
        originalPriceBdt: 2100,
        isFeatured: true,
        isOffer: false,
        sortOrder: 6,
        salesCount: 74,
        imageUrl: '/src/assets/images/prod_premium_jubba_1795280859077.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'আইভরি', hex: '#EFECE1' },
          { name: 'নেভি ব্লু', hex: '#173568' },
        ],
      },
      {
        categorySlug: 't-shirts',
        nameBn: 'ওভারসাইজড গ্রাফিক টি-শার্ট',
        nameEn: 'Oversized Graphic T-shirt',
        slug: 'oversized-graphic-t-shirt',
        descriptionBn:
          'ড্রপ-শোল্ডার মডার্ন ফিট এবং মিনিমালিস্ট জিওমেট্রিক প্রিন্টের ২৪০ জিএসএম হেভিওয়েট ওভারসাইজড টি-শার্ট।',
        descriptionEn:
          'Drop-shoulder 240 GSM heavyweight cotton t-shirt with minimalist geometric chest artwork.',
        sku: 'MS-TSH-007',
        priceBdt: 850,
        originalPriceBdt: 1100,
        isFeatured: false,
        isOffer: true,
        sortOrder: 7,
        salesCount: 131,
        imageUrl: '/src/assets/images/prod_oversized_tshirt_1795280859191.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'চারকোল', hex: '#4B4E54' },
          { name: 'ব্ল্যাক', hex: '#181818' },
        ],
      },
      {
        categorySlug: 'shirts',
        nameBn: 'ফরমাল ফুল স্লিভ শার্ট',
        nameEn: 'Formal Full Sleeve Shirt',
        slug: 'formal-full-sleeve-shirt',
        descriptionBn:
          'অফিস মিটিং ও ফরমাল ইভেন্টের জন্য প্রিমিয়াম ক্রিস্প কটন ড্রেস শার্ট। সহজে কুঁচকে না যাওয়া ইজি-কেয়ার ফিনিশ।',
        descriptionEn:
          'Crisp easy-care cotton poplin formal dress shirt tailored for sharp office and evening wear.',
        sku: 'MS-SHT-008',
        priceBdt: 1450,
        originalPriceBdt: 1850,
        isFeatured: true,
        isOffer: false,
        sortOrder: 8,
        salesCount: 89,
        imageUrl: '/src/assets/images/prod_formal_shirt_1795280936819.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'হোয়াইট', hex: '#F1F5F9' },
          { name: 'স্কাই ব্লু', hex: '#9EC5EB' },
        ],
      },
      {
        categorySlug: 'pants',
        nameBn: 'প্রিমিয়াম ডেনিম জিন্স',
        nameEn: 'Premium Denim Jeans',
        slug: 'premium-denim-jeans',
        descriptionBn:
          '১২ ওজ কম্ফোর্ট-স্ট্রেচ ডেনিম ফেব্রিকের স্লিম-টেপার্ড ইন্ডিগো জিন্স। মজবুত স্টিচিং ও সারাদিনের আরামদায়ক ফিট।',
        descriptionEn:
          '12oz comfort-stretch indigo selvedge-style denim with clean contrast stitching.',
        sku: 'MS-PNT-009',
        priceBdt: 1950,
        originalPriceBdt: 2450,
        isFeatured: true,
        isOffer: true,
        sortOrder: 9,
        salesCount: 152,
        imageUrl: '/src/assets/images/prod_denim_jeans_1795280859267.jpg',
        sizes: ['30', '32', '34', '36'],
        colors: [
          { name: 'ডার্ক ইন্ডিগো', hex: '#1D2B44' },
          { name: 'ব্ল্যাক', hex: '#1C1E22' },
        ],
      },
      {
        categorySlug: 'polo',
        nameBn: 'ক্যাজুয়াল প্রিমিয়াম পোলো',
        nameEn: 'Casual Premium Polo',
        slug: 'casual-premium-polo',
        descriptionBn:
          'কলার ও স্লিভে নেভি টিপিং সমৃদ্ধ স্টাইলিশ স্টিল-ব্লু কটন পোলো। গ্রীষ্মকালীন আবহাওয়ায় দারুণ আরামদায়ক।',
        descriptionEn:
          'Steel-blue cotton pique polo detailed with refined navy collar and cuff tipping.',
        sku: 'MS-PLO-010',
        priceBdt: 1050,
        originalPriceBdt: 1350,
        isFeatured: false,
        isOffer: false,
        sortOrder: 10,
        salesCount: 68,
        imageUrl: '/src/assets/images/prod_casual_polo_1795280859626.jpg',
        sizes: ['M', 'L', 'XL', 'XXL'],
        colors: [
          { name: 'স্টিল ব্লু', hex: '#4C6E91' },
          { name: 'নেভি ব্লু', hex: '#173568' },
        ],
      },
    ];

    for (const item of seedProducts) {
      const categoryId = catBySlug.get(item.categorySlug);
      if (!categoryId) continue;

      const discountPercent =
        item.originalPriceBdt && item.originalPriceBdt > item.priceBdt
          ? Math.round(
              ((item.originalPriceBdt - item.priceBdt) / item.originalPriceBdt) *
                100
            )
          : 0;

      const [insertedProduct] = await db
        .insert(products)
        .values({
          categoryId,
          nameBn: item.nameBn,
          nameEn: item.nameEn,
          slug: item.slug,
          descriptionBn: item.descriptionBn,
          descriptionEn: item.descriptionEn,
          sku: item.sku,
          priceBdt: item.priceBdt,
          originalPriceBdt: item.originalPriceBdt,
          discountPercent,
          isFeatured: item.isFeatured,
          isOffer: item.isOffer,
          isActive: true,
          isArchived: false,
          sortOrder: item.sortOrder,
          salesCount: item.salesCount,
        })
        .onConflictDoNothing({ target: products.slug })
        .returning();

      if (!insertedProduct) continue;

      await db.insert(productImages).values({
        productId: insertedProduct.id,
        imageUrl: item.imageUrl,
        altText: item.nameBn,
        isPrimary: true,
        sortOrder: 1,
      });

      for (let cIdx = 0; cIdx < item.colors.length; cIdx++) {
        const color = item.colors[cIdx];
        for (let sIdx = 0; sIdx < item.sizes.length; sIdx++) {
          const size = item.sizes[sIdx];
          const variantSku = `${item.sku}-${size}-${cIdx + 1}`;
          const [variant] = await db
            .insert(productVariants)
            .values({
              productId: insertedProduct.id,
              size,
              colorName: color.name,
              colorHex: color.hex,
              sku: variantSku,
              isActive: true,
            })
            .returning();

          if (variant) {
            await db.insert(inventory).values({
              variantId: variant.id,
              quantity: cIdx === 0 ? 18 : 10,
              reservedQuantity: 0,
              lowStockThreshold: 4,
            });
          }
        }
      }
    }
  }
}
