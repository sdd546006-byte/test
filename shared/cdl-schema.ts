/**
 * CDL (Custom Dynamic Link) Feature Schema
 * 
 * This file contains all database schemas for the CDL feature including:
 * - CDL Links (with points allocation)
 * - Customer Submissions
 * - Master Data (Themes, Cakes, Decorations)
 * - Coupons & Analytics
 * - Testimonials & Gallery
 */

import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, real, index } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { bookings, users } from "./schema";

// ========================================
// CDL Links - One unique link per booking
// ========================================
export const cdlLinks = sqliteTable("cdl_links", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  token: text("token").notNull().unique(), // 32-char random string for URL
  bookingId: text("booking_id").notNull().unique().references(() => bookings.id), // One link per booking
  
  // Points allocation (complementary credits in rupees)
  cakePoints: real("cake_points").notNull().default(0),
  themePoints: real("theme_points").notNull().default(0),
  decorationPoints: real("decoration_points").notNull().default(0),
  totalPoints: real("total_points").notNull().default(0), // Sum of all points
  
  status: text("status").notNull().default('active'), // active | completed | cancelled
  
  createdBy: text("created_by").references(() => users.id),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index("idx_cdl_links_token").on(table.token),
  index("idx_cdl_links_booking").on(table.bookingId),
]);

// ========================================
// CDL Themes - Master data
// ========================================
export const cdlThemes = sqliteTable("cdl_themes", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"), // Single image
  price: real("price").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  
  // Analytics
  selectionCount: integer("selection_count").notNull().default(0), // Track popularity
  
  createdBy: text("created_by").references(() => users.id),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
});

// ========================================
// CDL Cakes - Master data
// ========================================
export const cdlCakes = sqliteTable("cdl_cakes", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  name: text("name").notNull(),
  description: text("description"),
  images: text("images"), // JSON array ["url1", "url2", "url3"] - Legacy field
  imageUrl: text("image_url"), // Single image URL
  price: real("price").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  
  // Analytics
  selectionCount: integer("selection_count").notNull().default(0),
  
  createdBy: text("created_by").references(() => users.id),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
});

// ========================================
// CDL Decorations - Master data
// ========================================
export const cdlDecorations = sqliteTable("cdl_decorations", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  name: text("name").notNull(),
  category: text("category").notNull().default('other'), // balloons | lights | flowers | props | other
  description: text("description"),
  images: text("images"), // JSON array ["url1", "url2"]
  price: real("price").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  
  // Analytics
  selectionCount: integer("selection_count").notNull().default(0),
  
  createdBy: text("created_by").references(() => users.id),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
});

// ========================================
// CDL Submissions - Customer selections
// ========================================
export const cdlSubmissions = sqliteTable("cdl_submissions", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  cdlLinkId: text("cdl_link_id").notNull().references(() => cdlLinks.id),
  bookingId: text("booking_id").notNull().references(() => bookings.id),
  
  // Customer info
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  
  // Theme selection
  selectedThemeId: text("selected_theme_id").references(() => cdlThemes.id),
  selectedThemePrice: real("selected_theme_price").notNull().default(0),
  themePointsUsed: real("theme_points_used").notNull().default(0),
  
  // Cakes selection (JSON array)
  selectedCakes: text("selected_cakes"), // [{cdl_cake_id, name, price, qty, images}]
  cakesSubtotal: real("cakes_subtotal").notNull().default(0),
  cakePointsUsed: real("cake_points_used").notNull().default(0),
  
  // Decorations selection (JSON array)
  selectedDecorations: text("selected_decorations"), // [{cdl_decoration_id, name, price, qty}]
  decorationsSubtotal: real("decorations_subtotal").notNull().default(0),
  decorationPointsUsed: real("decoration_points_used").notNull().default(0),
  
  // Custom requests
  customRequests: text("custom_requests"),
  customImages: text("custom_images"), // JSON array ["url1", "url2"]
  
  // Financial breakdown
  totalPointsUsed: real("total_points_used").notNull().default(0),
  subtotalAmount: real("subtotal_amount").notNull().default(0), // Before points & coupon
  couponDiscount: real("coupon_discount").notNull().default(0),
  finalAmountToPay: real("final_amount_to_pay").notNull().default(0), // After points & coupon
  
  // Payment tracking
  paymentStatus: text("payment_status").notNull().default('pending'), // pending | completed | failed | free
  paymentId: text("payment_id"), // From gateway or UPI transaction ID
  paymentMethod: text("payment_method"), // online | cash | upi | gpay | phonepe | paytm
  paymentCompletedAt: text("payment_completed_at"),
  
  submittedAt: text("submitted_at").default(sql`(CURRENT_TIMESTAMP)`),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index("idx_cdl_submissions_booking").on(table.bookingId),
  index("idx_cdl_submissions_payment_status").on(table.paymentStatus),
]);

// ========================================
// CDL Coupons - Discount codes
// ========================================
export const cdlCoupons = sqliteTable("cdl_coupons", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  code: text("code").notNull().unique(), // SUMMER20, BIRTHDAY50
  discountType: text("discount_type").notNull().default('percentage'), // percentage | fixed
  discountValue: real("discount_value").notNull(), // 20 (for 20%) or 500 (for ₹500 off)
  minOrderAmount: real("min_order_amount"), // Minimum order value to apply
  maxDiscount: real("max_discount"), // Max discount cap for percentage type
  validFrom: text("valid_from").notNull(),
  validUntil: text("valid_until").notNull(),
  usageLimit: integer("usage_limit"), // null = unlimited
  usedCount: integer("used_count").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  
  createdBy: text("created_by").references(() => users.id),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
}, (table) => [
  index("idx_cdl_coupons_code").on(table.code),
]);

// ========================================
// CDL Coupon Usage Tracking
// ========================================
export const cdlCouponUsage = sqliteTable("cdl_coupon_usage", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  couponId: text("coupon_id").notNull().references(() => cdlCoupons.id),
  submissionId: text("submission_id").notNull().references(() => cdlSubmissions.id),
  bookingId: text("booking_id").notNull().references(() => bookings.id),
  discountApplied: real("discount_applied").notNull(),
  usedAt: text("used_at").default(sql`(CURRENT_TIMESTAMP)`),
});

// ========================================
// CDL Testimonials - Customer Reviews
// ========================================
export const cdlTestimonials = sqliteTable("cdl_testimonials", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  submissionId: text("submission_id").references(() => cdlSubmissions.id),
  bookingId: text("booking_id").notNull().references(() => bookings.id),
  
  // Customer info
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  
  // Ratings
  rating: integer("rating").notNull(), // Overall 1-5
  themeRating: integer("theme_rating"),
  cakeRating: integer("cake_rating"),
  decorationRating: integer("decoration_rating"),
  
  reviewText: text("review_text"),
  images: text("images"), // JSON array of customer photos
  
  // Moderation
  isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(false),
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  
  approvedBy: text("approved_by").references(() => users.id),
  approvedAt: text("approved_at"),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
});

// ========================================
// CDL Gallery - Inspiration Gallery
// ========================================
export const cdlGallery = sqliteTable("cdl_gallery", {
  id: text("id").primaryKey().default(
    sql`(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
         substr(hex(randomblob(2)),2) || '-' ||
         substr('89ab',abs(random()) % 4 + 1, 1) ||
         substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))`
  ),
  title: text("title").notNull(),
  description: text("description"),
  themeId: text("theme_id").references(() => cdlThemes.id),
  images: text("images").notNull(), // JSON array ["url1", "url2", "url3"]
  tags: text("tags"), // JSON array ["romantic", "birthday", "luxury"]
  
  isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  
  createdBy: text("created_by").references(() => users.id),
  createdAt: text("created_at").default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: text("updated_at").default(sql`(CURRENT_TIMESTAMP)`),
});

// ========================================
// Zod Schemas for Validation
// ========================================

// CDL Links
export const insertCdlLinkSchema = createInsertSchema(cdlLinks, {
  cakePoints: z.number().min(0),
  themePoints: z.number().min(0),
  decorationPoints: z.number().min(0),
  totalPoints: z.number().min(0),
});
export type InsertCdlLink = z.infer<typeof insertCdlLinkSchema>;
export type CdlLink = typeof cdlLinks.$inferSelect;

// CDL Themes
export const insertCdlThemeSchema = createInsertSchema(cdlThemes, {
  name: z.string().min(1).max(100),
  price: z.number().min(0),
});
export type InsertCdlTheme = z.infer<typeof insertCdlThemeSchema>;
export type CdlTheme = typeof cdlThemes.$inferSelect;

// CDL Cakes
export const insertCdlCakeSchema = createInsertSchema(cdlCakes, {
  name: z.string().min(1).max(100),
  price: z.number().min(0),
  images: z.string().optional(), // JSON string (legacy)
  imageUrl: z.string().optional(), // Single image URL
});
export type InsertCdlCake = z.infer<typeof insertCdlCakeSchema>;
export type CdlCake = typeof cdlCakes.$inferSelect;

// CDL Decorations
export const insertCdlDecorationSchema = createInsertSchema(cdlDecorations, {
  name: z.string().min(1).max(100),
  category: z.enum(['balloons', 'lights', 'flowers', 'props', 'other']),
  price: z.number().min(0),
  images: z.string().optional(), // JSON string (legacy)
  imageUrl: z.string().optional(), // Single image URL
});
export type InsertCdlDecoration = z.infer<typeof insertCdlDecorationSchema>;
export type CdlDecoration = typeof cdlDecorations.$inferSelect;

// CDL Submissions
export const insertCdlSubmissionSchema = createInsertSchema(cdlSubmissions, {
  customerName: z.string().min(1).max(100),
  customerPhone: z.string().min(10).max(15),
  finalAmountToPay: z.number().min(0),
});
export type InsertCdlSubmission = z.infer<typeof insertCdlSubmissionSchema>;
export type CdlSubmission = typeof cdlSubmissions.$inferSelect;

// CDL Coupons
export const insertCdlCouponSchema = createInsertSchema(cdlCoupons, {
  code: z.string().min(3).max(20).toUpperCase(),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().min(0),
});
export type InsertCdlCoupon = z.infer<typeof insertCdlCouponSchema>;
export type CdlCoupon = typeof cdlCoupons.$inferSelect;

// CDL Testimonials
export const insertCdlTestimonialSchema = createInsertSchema(cdlTestimonials, {
  customerName: z.string().min(1).max(100),
  rating: z.number().min(1).max(5),
  reviewText: z.string().optional(),
});
export type InsertCdlTestimonial = z.infer<typeof insertCdlTestimonialSchema>;
export type CdlTestimonial = typeof cdlTestimonials.$inferSelect;

// CDL Gallery
export const insertCdlGallerySchema = createInsertSchema(cdlGallery, {
  title: z.string().min(1).max(200),
  images: z.string(), // JSON string
});
export type InsertCdlGallery = z.infer<typeof insertCdlGallerySchema>;
export type CdlGallery = typeof cdlGallery.$inferSelect;
