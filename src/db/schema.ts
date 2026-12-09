import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Storefront Customer Users (Firebase Auth UID)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  phone: text('phone'),
  defaultDistrict: text('default_district'),
  defaultThana: text('default_thana'),
  defaultAddress: text('default_address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Admin Users (Argon2id password hashing)
export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email'),
  fullName: text('full_name').default('MenStyle Admin').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').default('super_admin').notNull(),
  mustChangePassword: boolean('must_change_password').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. Admin Sessions (HttpOnly Cookie + CSRF token)
export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: serial('id').primaryKey(),
    sessionTokenHash: text('session_token_hash').notNull().unique(),
    adminUserId: integer('admin_user_id')
      .references(() => adminUsers.id, { onDelete: 'cascade' })
      .notNull(),
    csrfToken: text('csrf_token').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at').notNull(),
    revokedAt: timestamp('revoked_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('admin_sessions_admin_idx').on(table.adminUserId)]
);

// 4. Site Settings (Branding, Checkout, Delivery, Content, Footer, Socials)
export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. Hero Slides
export const heroSlides = pgTable('hero_slides', {
  id: serial('id').primaryKey(),
  subtitle: text('subtitle').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  badgeText: text('badge_text').default('নতুন কালেকশন').notNull(),
  ctaText: text('cta_text').notNull(),
  ctaLink: text('cta_link').notNull(),
  desktopImageUrl: text('desktop_image_url').notNull(),
  mobileImageUrl: text('mobile_image_url').notNull(),
  focalPointX: integer('focal_point_x').default(72).notNull(),
  focalPointY: integer('focal_point_y').default(30).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 6. Homepage Trust Features
export const homepageFeatures = pgTable('homepage_features', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle').default('').notNull(),
  iconName: text('icon_name').default('ShieldCheck').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. Categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  nameBn: text('name_bn').notNull(),
  nameEn: text('name_en').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').default('').notNull(),
  imageUrl: text('image_url').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  isArchived: boolean('is_archived').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 8. Products
export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    nameBn: text('name_bn').notNull(),
    nameEn: text('name_en').notNull(),
    slug: text('slug').notNull().unique(),
    descriptionBn: text('description_bn').notNull(),
    descriptionEn: text('description_en').default('').notNull(),
    sku: text('sku').notNull().unique(),
    priceBdt: integer('price_bdt').notNull(),
    originalPriceBdt: integer('original_price_bdt'),
    discountPercent: integer('discount_percent').default(0).notNull(),
    isFeatured: boolean('is_featured').default(false).notNull(),
    isOffer: boolean('is_offer').default(false).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    isArchived: boolean('is_archived').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    salesCount: integer('sales_count').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_active_idx').on(table.isActive, table.isArchived),
  ]
);

// 9. Product Images
export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    imageUrl: text('image_url').notNull(),
    altText: text('alt_text').default('').notNull(),
    isPrimary: boolean('is_primary').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('product_images_product_idx').on(table.productId)]
);

// 10. Product Variants (Size + Color)
export const productVariants = pgTable(
  'product_variants',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    size: text('size').notNull(),
    colorName: text('color_name').notNull(),
    colorHex: text('color_hex').default('#173568').notNull(),
    sku: text('sku').notNull().unique(),
    priceOverrideBdt: integer('price_override_bdt'),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('product_variants_unique_combo_idx').on(
      table.productId,
      table.size,
      table.colorName
    ),
    index('product_variants_product_idx').on(table.productId),
  ]
);

// 11. Inventory (Per Variant)
export const inventory = pgTable('inventory', {
  id: serial('id').primaryKey(),
  variantId: integer('variant_id')
    .references(() => productVariants.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  quantity: integer('quantity').default(0).notNull(),
  reservedQuantity: integer('reserved_quantity').default(0).notNull(),
  lowStockThreshold: integer('low_stock_threshold').default(5).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Orders (Cash on Delivery)
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderReference: text('order_reference').notNull().unique(),
    idempotencyKey: text('idempotency_key').unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    district: text('district').notNull(),
    thana: text('thana').notNull(),
    fullAddress: text('full_address').notNull(),
    orderNote: text('order_note').default('').notNull(),
    subtotalBdt: integer('subtotal_bdt').notNull(),
    deliveryChargeBdt: integer('delivery_charge_bdt').notNull(),
    discountBdt: integer('discount_bdt').default(0).notNull(),
    grandTotalBdt: integer('grand_total_bdt').notNull(),
    paymentMethod: text('payment_method').default('COD').notNull(),
    paymentStatus: text('payment_status').default('UNPAID').notNull(),
    orderStatus: text('order_status').default('Pending').notNull(),
    internalNote: text('internal_note').default('').notNull(),
    collectedAt: timestamp('collected_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_phone_idx').on(table.customerPhone),
    index('orders_status_idx').on(table.orderStatus),
    index('orders_created_idx').on(table.createdAt),
  ]
);

// 13. Order Items (Historical Snapshots)
export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id').references(() => products.id, {
      onDelete: 'set null',
    }),
    variantId: integer('variant_id').references(() => productVariants.id, {
      onDelete: 'set null',
    }),
    productNameBn: text('product_name_bn').notNull(),
    productSlug: text('product_slug').notNull(),
    productImageUrl: text('product_image_url').notNull(),
    sku: text('sku').notNull(),
    size: text('size').notNull(),
    colorName: text('color_name').notNull(),
    colorHex: text('color_hex').notNull(),
    unitPriceBdt: integer('unit_price_bdt').notNull(),
    quantity: integer('quantity').notNull(),
    subtotalBdt: integer('subtotal_bdt').notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

// 14. Order Status History
export const orderStatusHistory = pgTable(
  'order_status_history',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    previousStatus: text('previous_status'),
    newStatus: text('new_status').notNull(),
    note: text('note').default('').notNull(),
    changedByAdminId: integer('changed_by_admin_id').references(
      () => adminUsers.id,
      { onDelete: 'set null' }
    ),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('order_status_history_order_idx').on(table.orderId)]
);

// 15. Admin Audit Logs
export const adminAuditLogs = pgTable(
  'admin_audit_logs',
  {
    id: serial('id').primaryKey(),
    adminUserId: integer('admin_user_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    details: jsonb('details'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('admin_audit_logs_created_idx').on(table.createdAt)]
);

// 16. Persistent Carts (PostgreSQL-backed across refreshes)
export const carts = pgTable('carts', {
  id: serial('id').primaryKey(),
  visitorToken: text('visitor_token').notNull().unique(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const cartItems = pgTable(
  'cart_items',
  {
    id: serial('id').primaryKey(),
    cartId: integer('cart_id')
      .references(() => carts.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    variantId: integer('variant_id')
      .references(() => productVariants.id, { onDelete: 'cascade' })
      .notNull(),
    quantity: integer('quantity').default(1).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('cart_items_unique_variant_idx').on(table.cartId, table.variantId),
  ]
);

// 17. Persistent Wishlists (PostgreSQL-backed)
export const wishlists = pgTable(
  'wishlists',
  {
    id: serial('id').primaryKey(),
    visitorToken: text('visitor_token').notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('wishlists_visitor_product_idx').on(
      table.visitorToken,
      table.productId
    ),
  ]
);

// 18. Uploaded Media Metadata
export const uploadedAssets = pgTable('uploaded_assets', {
  id: serial('id').primaryKey(),
  folder: text('folder').notNull(),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  width: integer('width'),
  height: integer('height'),
  sizeBytes: integer('size_bytes').notNull(),
  url: text('url').notNull(),
  uploadedByAdminId: integer('uploaded_by_admin_id').references(
    () => adminUsers.id,
    { onDelete: 'set null' }
  ),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
  variants: many(productVariants),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const productVariantsRelations = relations(
  productVariants,
  ({ one }) => ({
    product: one(products, {
      fields: [productVariants.productId],
      references: [products.id],
    }),
    inventory: one(inventory, {
      fields: [productVariants.id],
      references: [inventory.variantId],
    }),
  })
);

export const inventoryRelations = relations(inventory, ({ one }) => ({
  variant: one(productVariants, {
    fields: [inventory.variantId],
    references: [productVariants.id],
  }),
}));

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  statusHistory: many(orderStatusHistory),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const orderStatusHistoryRelations = relations(
  orderStatusHistory,
  ({ one }) => ({
    order: one(orders, {
      fields: [orderStatusHistory.orderId],
      references: [orders.id],
    }),
  })
);
