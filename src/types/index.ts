export interface Category {
  id: number;
  nameBn: string;
  nameEn: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
  isArchived: boolean;
}

export interface ProductImage {
  id: number;
  productId: number;
  imageUrl: string;
  altText: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVariant {
  id: number;
  productId: number;
  size: string;
  colorName: string;
  colorHex: string;
  sku: string;
  priceOverrideBdt: number | null;
  isActive: boolean;
  stockQuantity: number | null;
  reservedQuantity: number | null;
  lowStockThreshold: number | null;
  availableStock: number;
}

export interface Product {
  id: number;
  categoryId: number;
  category: Category | null;
  nameBn: string;
  nameEn: string;
  slug: string;
  descriptionBn: string;
  descriptionEn: string;
  sku: string;
  priceBdt: number;
  originalPriceBdt: number | null;
  discountPercent: number;
  isFeatured: boolean;
  isOffer: boolean;
  isActive: boolean;
  isArchived: boolean;
  sortOrder: number;
  salesCount: number;
  primaryImage: string;
  images: ProductImage[];
  variants: ProductVariant[];
  totalStock: number;
  createdAt: string;
}

export interface HeroSlide {
  id: number;
  subtitle: string;
  title: string;
  description: string;
  badgeText: string;
  ctaText: string;
  ctaLink: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  focalPointX: number;
  focalPointY: number;
  sortOrder: number;
  isActive: boolean;
}

export interface TrustFeature {
  id: number;
  title: string;
  subtitle: string;
  iconName: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BrandingSettings {
  brandName: string;
  taglineBn: string;
  logoUrl: string | null;
  faviconUrl: string | null;
}

export interface DeliverySettings {
  dhakaChargeBdt: number;
  outsideDhakaChargeBdt: number;
  freeDeliveryThresholdBdt: number;
  estimatedDhakaDays: string;
  estimatedOutsideDays: string;
}

export interface CheckoutSettings {
  instructionsBn: string;
  codNoticeBn: string;
  supportPhone: string;
  confirmationMessageBn: string;
  fieldLabels?: {
    fullName?: string;
    phone?: string;
    district?: string;
    thana?: string;
    address?: string;
    note?: string;
  };
}

export interface ContentSettings {
  categoryHeadingBn: string;
  popularHeadingBn: string;
  offersHeadingBn: string;
  aboutTitleBn: string;
  aboutBodyBn: string;
  contactTitleBn: string;
  contactSubtitleBn: string;
  contactEmail: string;
  contactAddressBn: string;
  footerTextBn: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
  };
}

export interface StorefrontData {
  branding: BrandingSettings;
  delivery: DeliverySettings;
  checkout: CheckoutSettings;
  content: ContentSettings;
  heroSlides: HeroSlide[];
  trustFeatures: TrustFeature[];
  categories: Category[];
  products: Product[];
}

export interface CartItem {
  id: number;
  productId: number;
  variantId: number;
  productNameBn: string;
  productNameEn: string;
  productSlug: string;
  imageUrl: string;
  size: string;
  colorName: string;
  colorHex: string;
  sku: string;
  unitPriceBdt: number;
  originalPriceBdt: number | null;
  quantity: number;
  availableStock: number;
  subtotalBdt: number;
}

export interface CartState {
  items: CartItem[];
  totalQuantity: number;
  subtotalBdt: number;
  estimatedDeliveryBdt: number;
  grandTotalBdt: number;
  deliverySettings: DeliverySettings;
}

export interface AdminUser {
  id: number;
  username: string;
  fullName: string;
  email: string | null;
  role: string;
  mustChangePassword: boolean;
}
