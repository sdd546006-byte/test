/**
 * CDL (Custom Dynamic Link) Feature - API Routes
 * 
 * This file contains all backend API endpoints for the CDL feature
 */

import type { Express, Request, Response } from "express";
import { db } from "./db";
import { isAuthenticated } from "./devAuth";
import crypto from "crypto";
import { eq, and, desc, sql, like } from "drizzle-orm";
import { 
  cdlLinks, 
  cdlThemes, 
  cdlCakes, 
  cdlDecorations, 
  cdlSubmissions,
  cdlCoupons,
  cdlCouponUsage,
  cdlTestimonials,
  cdlGallery,
  bookings,
  insertCdlLinkSchema,
  insertCdlThemeSchema,
  insertCdlCakeSchema,
  insertCdlDecorationSchema,
  insertCdlSubmissionSchema,
  insertCdlCouponSchema
} from "../shared/schema";

// Helper: Generate random token
function generateToken(): string {
  return crypto.randomBytes(16).toString('hex'); // 32 characters
}

// Helper: Normalize phone number
function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function registerCDLRoutes(app: Express) {
  
  // ========================================
  // CDL LINKS MANAGEMENT (Staff Only)
  // ========================================

  /**
   * POST /api/cdl/links/create
   * Create a new CDL link for a booking with points allocation
   */
  app.post("/api/cdl/links/create", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { bookingId, cakePoints, themePoints, decorationPoints } = req.body;
      const userId = req.user?.claims?.sub;

      if (!bookingId) {
        return res.status(400).json({ error: "Booking ID is required" });
      }

      // Check if booking exists
      const booking = await db.query.bookings.findFirst({
        where: eq(bookings.id, bookingId)
      });

      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }

      // Check if CDL link already exists for this booking
      const existing = await db.query.cdlLinks.findFirst({
        where: eq(cdlLinks.bookingId, bookingId)
      });

      if (existing) {
        return res.status(400).json({ 
          error: "CDL link already exists for this booking",
          link: existing
        });
      }

      // Generate unique token
      const token = generateToken();
      const totalPoints = (cakePoints || 0) + (themePoints || 0) + (decorationPoints || 0);

      // Insert CDL link
      const newLink = await db.insert(cdlLinks).values({
        token,
        bookingId,
        cakePoints: cakePoints || 0,
        themePoints: themePoints || 0,
        decorationPoints: decorationPoints || 0,
        totalPoints,
        status: 'active',
        createdBy: userId
      }).returning();

      // Update booking with CDL link ID
      await db.update(bookings)
        .set({ cdlLinkId: newLink[0].id })
        .where(eq(bookings.id, bookingId));

      // Build full CDL URL
      const cdlUrl = `${process.env.PUBLIC_BASE_URL || 'http://localhost:5000'}/cdl/${token}`;

      res.json({
        success: true,
        link: newLink[0],
        url: cdlUrl,
        message: "CDL link created successfully"
      });

    } catch (error) {
      console.error("Error creating CDL link:", error);
      res.status(500).json({ error: "Failed to create CDL link" });
    }
  });

  /**
   * GET /api/cdl/links/booking/:bookingId
   * Get CDL link for a specific booking
   */
  app.get("/api/cdl/links/booking/:bookingId", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { bookingId } = req.params;

      const link = await db.query.cdlLinks.findFirst({
        where: eq(cdlLinks.bookingId, bookingId)
      });

      if (!link) {
        return res.status(404).json({ error: "CDL link not found" });
      }

      const cdlUrl = `${process.env.PUBLIC_BASE_URL || 'http://localhost:5000'}/cdl/${link.token}`;

      res.json({
        link,
        url: cdlUrl
      });

    } catch (error) {
      console.error("Error fetching CDL link:", error);
      res.status(500).json({ error: "Failed to fetch CDL link" });
    }
  });

  /**
   * DELETE /api/cdl/links/:linkId
   * Cancel/delete a CDL link
   */
  app.delete("/api/cdl/links/:linkId", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { linkId } = req.params;

      // Update status to cancelled instead of deleting
      await db.update(cdlLinks)
        .set({ status: 'cancelled' })
        .where(eq(cdlLinks.id, linkId));

      res.json({ success: true, message: "CDL link cancelled" });

    } catch (error) {
      console.error("Error cancelling CDL link:", error);
      res.status(500).json({ error: "Failed to cancel CDL link" });
    }
  });

  // ========================================
  // THEMES MANAGEMENT (Staff Only)
  // ========================================

  /**
   * GET /api/cdl/themes
   * List all themes (with optional filters)
   */
  app.get("/api/cdl/themes", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { active, search } = req.query;

      let query = db.query.cdlThemes.findMany({
        orderBy: [desc(cdlThemes.createdAt)]
      });

      // Apply filters if needed (would need to update query)
      const themes = await query;

      res.json(themes);

    } catch (error) {
      console.error("Error fetching themes:", error);
      res.status(500).json({ error: "Failed to fetch themes" });
    }
  });

  /**
   * POST /api/cdl/themes
   * Create a new theme
   */
  app.post("/api/cdl/themes", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const data = insertCdlThemeSchema.parse(req.body);

      const newTheme = await db.insert(cdlThemes).values({
        ...data,
        createdBy: userId
      }).returning();

      res.json(newTheme[0]);

    } catch (error: any) {
      console.error("Error creating theme:", error);
      res.status(400).json({ error: error.message || "Failed to create theme" });
    }
  });

  /**
   * PATCH /api/cdl/themes/:id
   * Update a theme
   */
  app.patch("/api/cdl/themes/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const updated = await db.update(cdlThemes)
        .set({ ...updates, updatedAt: sql`(CURRENT_TIMESTAMP)` })
        .where(eq(cdlThemes.id, id))
        .returning();

      res.json(updated[0]);

    } catch (error) {
      console.error("Error updating theme:", error);
      res.status(500).json({ error: "Failed to update theme" });
    }
  });

  /**
   * DELETE /api/cdl/themes/:id
   * Deactivate a theme
   */
  app.delete("/api/cdl/themes/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;

      await db.update(cdlThemes)
        .set({ isActive: false })
        .where(eq(cdlThemes.id, id));

      res.json({ success: true, message: "Theme deactivated" });

    } catch (error) {
      console.error("Error deactivating theme:", error);
      res.status(500).json({ error: "Failed to deactivate theme" });
    }
  });

  // ========================================
  // CAKES MANAGEMENT (Staff Only) - Similar to Themes
  // ========================================

  app.get("/api/cdl/cakes", isAuthenticated, async (req: any, res: Response) => {
    try {
      const cakes = await db.query.cdlCakes.findMany({
        orderBy: [desc(cdlCakes.createdAt)]
      });
      res.json(cakes);
    } catch (error) {
      console.error("Error fetching cakes:", error);
      res.status(500).json({ error: "Failed to fetch cakes" });
    }
  });

  app.post("/api/cdl/cakes", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const data = insertCdlCakeSchema.parse(req.body);
      
      // Handle both imageUrl and legacy images field
      const cakeData = {
        ...data,
        createdBy: userId
      };

      const newCake = await db.insert(cdlCakes).values(cakeData).returning();

      res.json(newCake[0]);
    } catch (error: any) {
      console.error("Error creating cake:", error);
      res.status(400).json({ error: error.message || "Failed to create cake" });
    }
  });

  app.patch("/api/cdl/cakes/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const updated = await db.update(cdlCakes)
        .set({ ...updates, updatedAt: sql`(CURRENT_TIMESTAMP)` })
        .where(eq(cdlCakes.id, id))
        .returning();

      res.json(updated[0]);
    } catch (error) {
      console.error("Error updating cake:", error);
      res.status(500).json({ error: "Failed to update cake" });
    }
  });

  app.delete("/api/cdl/cakes/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;

      await db.update(cdlCakes)
        .set({ isActive: false })
        .where(eq(cdlCakes.id, id));

      res.json({ success: true, message: "Cake deactivated" });
    } catch (error) {
      console.error("Error deactivating cake:", error);
      res.status(500).json({ error: "Failed to deactivate cake" });
    }
  });

  // ========================================
  // DECORATIONS MANAGEMENT (Staff Only)
  // ========================================

  app.get("/api/cdl/decorations", isAuthenticated, async (req: any, res: Response) => {
    try {
      const decorations = await db.query.cdlDecorations.findMany({
        orderBy: [desc(cdlDecorations.createdAt)]
      });
      res.json(decorations);
    } catch (error) {
      console.error("Error fetching decorations:", error);
      res.status(500).json({ error: "Failed to fetch decorations" });
    }
  });

  app.post("/api/cdl/decorations", isAuthenticated, async (req: any, res: Response) => {
    try {
      const userId = req.user?.claims?.sub;
      const data = insertCdlDecorationSchema.parse(req.body);
      
      // Handle both imageUrl and legacy images field
      const decorationData = {
        ...data,
        createdBy: userId
      };

      const newDecoration = await db.insert(cdlDecorations).values(decorationData).returning();

      res.json(newDecoration[0]);
    } catch (error: any) {
      console.error("Error creating decoration:", error);
      res.status(400).json({ error: error.message || "Failed to create decoration" });
    }
  });

  app.patch("/api/cdl/decorations/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const updated = await db.update(cdlDecorations)
        .set({ ...updates, updatedAt: sql`(CURRENT_TIMESTAMP)` })
        .where(eq(cdlDecorations.id, id))
        .returning();

      res.json(updated[0]);
    } catch (error) {
      console.error("Error updating decoration:", error);
      res.status(500).json({ error: "Failed to update decoration" });
    }
  });

  app.delete("/api/cdl/decorations/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;

      await db.update(cdlDecorations)
        .set({ isActive: false })
        .where(eq(cdlDecorations.id, id));

      res.json({ success: true, message: "Decoration deactivated" });
    } catch (error) {
      console.error("Error deactivating decoration:", error);
      res.status(500).json({ error: "Failed to deactivate decoration" });
    }
  });

  // ========================================
  // SUBMISSIONS MANAGEMENT (Staff Only)
  // ========================================

  /**
   * GET /api/cdl/submissions
   * Get all CDL submissions with filters
   */
  app.get("/api/cdl/submissions", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { status, bookingId, startDate, endDate, search } = req.query;

      // For now, get all submissions
      // TODO: Add filtering logic
      const submissions = await db.query.cdlSubmissions.findMany({
        orderBy: [desc(cdlSubmissions.submittedAt)],
        with: {
          booking: true,
          cdlLink: true
        }
      });

      res.json(submissions);

    } catch (error) {
      console.error("Error fetching submissions:", error);
      res.status(500).json({ error: "Failed to fetch submissions" });
    }
  });

  /**
   * GET /api/cdl/submissions/:id
   * Get single submission details
   */
  app.get("/api/cdl/submissions/:id", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;

      const submission = await db.query.cdlSubmissions.findFirst({
        where: eq(cdlSubmissions.id, id),
        with: {
          booking: true,
          cdlLink: true,
          selectedTheme: true
        }
      });

      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }

      res.json(submission);

    } catch (error) {
      console.error("Error fetching submission:", error);
      res.status(500).json({ error: "Failed to fetch submission" });
    }
  });

  /**
   * PATCH /api/cdl/submissions/:id/payment
   * Mark submission payment as completed
   */
  app.patch("/api/cdl/submissions/:id/payment", isAuthenticated, async (req: any, res: Response) => {
    try {
      const { id } = req.params;
      const { paymentStatus, paymentMethod, paymentId } = req.body;

      const updated = await db.update(cdlSubmissions)
        .set({
          paymentStatus: paymentStatus || 'completed',
          paymentMethod,
          paymentId,
          paymentCompletedAt: sql`(CURRENT_TIMESTAMP)`,
          updatedAt: sql`(CURRENT_TIMESTAMP)`
        })
        .where(eq(cdlSubmissions.id, id))
        .returning();

      res.json(updated[0]);

    } catch (error) {
      console.error("Error updating payment status:", error);
      res.status(500).json({ error: "Failed to update payment status" });
    }
  });

  // Continue in next part...
  console.log("CDL routes registered successfully");
}
