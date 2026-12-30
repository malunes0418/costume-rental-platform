import { z } from 'zod';
import { registry } from '../config/openapi';
import { reservationFulfillmentSelectionSchema } from './fulfillment.schema';

// --- WISHLIST ---
registry.registerPath({
  method: 'post',
  path: '/wishlist',
  tags: ['Wishlist'],
  summary: 'Add to wishlist',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({ costumeId: z.number() }),
        },
      },
    },
  },
  responses: { 200: { description: 'Added to wishlist' } },
});

registry.registerPath({
  method: 'delete',
  path: '/wishlist/{costumeId}',
  tags: ['Wishlist'],
  summary: 'Remove from wishlist',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ costumeId: z.string() }) },
  responses: { 200: { description: 'Removed from wishlist' } },
});

registry.registerPath({
  method: 'get',
  path: '/wishlist',
  tags: ['Wishlist'],
  summary: 'List wishlist items',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'Wishlist items' } },
});

// --- VENDOR ---
registry.registerPath({
  method: 'post',
  path: '/vendors/apply',
  tags: ['Vendor'],
  summary: 'Apply as vendor',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            storeName: z.string(),
            description: z.string(),
            businessDocument: z.string().optional(),
          }),
        },
      },
    },
  },
  responses: { 200: { description: 'Application submitted' } },
});

registry.registerPath({
  method: 'get',
  path: '/vendors/me',
  tags: ['Vendor'],
  summary: 'Get vendor profile',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'Vendor profile' } },
});

registry.registerPath({
  method: 'get',
  path: '/vendors/costumes',
  tags: ['Vendor'],
  summary: 'List vendor costumes',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of vendor costumes' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/costumes',
  tags: ['Vendor'],
  summary: 'Create costume',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            name: z.string(),
            description: z.string().optional(),
            category: z.enum([
              "Superheroes",
              "Horror & Halloween",
              "Historical & Fantasy",
              "Anime & Gaming",
              "Movies & TV",
              "Theatrical",
              "Sci-Fi",
              "Other"
            ]),
            category_label: z.string().max(100).nullable().optional(),
            pricing_mode: z.enum(["PER_DAY", "PACKAGE"]).optional(),
            base_price_per_day: z.number().nullable().optional(),
            package_price: z.number().nullable().optional(),
            package_included_days: z.number().nullable().optional(),
            package_unused_day_discount: z.number().nullable().optional(),
            package_extra_day_charge: z.number().nullable().optional(),
            deposit_amount: z.number().optional(),
            stock: z.number().optional(),
            height_min_cm: z.number().nullable().optional(),
            height_max_cm: z.number().nullable().optional(),
            chest_max_cm: z.number().nullable().optional(),
            waist_max_cm: z.number().nullable().optional(),
            runs_hot: z.boolean().nullable().optional(),
            box_contents: z.array(z.string()).nullable().optional(),
            condition_note: z.string().max(500).nullable().optional(),
            images: z
              .array(
                z.union([
                  z.string(),
                  z.object({
                    image_url: z.string(),
                    slot: z.enum(["FRONT", "BACK", "CLOSE_UP", "EVERYTHING"]).nullable().optional()
                  })
                ])
              )
              .optional(),
            fulfillment_override: z.object({
              outbound_mode: z.enum(["PICKUP", "DELIVERY", "BOTH"]),
              return_mode: z.enum(["PICKUP", "DELIVERY", "BOTH"])
            }).nullable().optional()
          }),
        },
      },
    },
  },
  responses: { 200: { description: 'Costume created' } },
});

registry.registerPath({
  method: 'put',
  path: '/vendors/costumes/{id}',
  tags: ['Vendor'],
  summary: 'Update costume',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({
            name: z.string().optional(),
            description: z.string().optional(),
            category: z.enum([
              "Superheroes",
              "Horror & Halloween",
              "Historical & Fantasy",
              "Anime & Gaming",
              "Movies & TV",
              "Theatrical",
              "Sci-Fi",
              "Other"
            ]).optional(),
            category_label: z.string().max(100).nullable().optional(),
            pricing_mode: z.enum(["PER_DAY", "PACKAGE"]).optional(),
            base_price_per_day: z.number().nullable().optional(),
            package_price: z.number().nullable().optional(),
            package_included_days: z.number().nullable().optional(),
            package_unused_day_discount: z.number().nullable().optional(),
            package_extra_day_charge: z.number().nullable().optional(),
            images: z.array(z.string()).optional(),
            fulfillment_override: z.object({
              outbound_mode: z.enum(["PICKUP", "DELIVERY", "BOTH"]),
              return_mode: z.enum(["PICKUP", "DELIVERY", "BOTH"])
            }).nullable().optional()
          }),
        },
      },
    },
  },
  responses: { 200: { description: 'Costume updated' } },
});

registry.registerPath({
  method: 'delete',
  path: '/vendors/costumes/{id}',
  tags: ['Vendor'],
  summary: 'Delete costume',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Costume deleted' } },
});

registry.registerPath({
  method: 'get',
  path: '/vendors/reservations',
  tags: ['Vendor'],
  summary: 'List vendor reservations',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of vendor reservations' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/approve',
  tags: ['Vendor'],
  summary: 'Approve reservation',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Reservation approved' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/reject',
  tags: ['Vendor'],
  summary: 'Reject reservation',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Reservation rejected' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/surcharge',
  tags: ['Vendor'],
  summary: 'Request an outside-area surcharge for a reservation',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({
            amount: z.union([z.number(), z.string()]),
            note: z.string().min(1)
          })
        }
      }
    }
  },
  responses: { 200: { description: 'Surcharge requested' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/dispatch',
  tags: ['Vendor'],
  summary: 'Dispatch costume to renter (optional photo proof)',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string() }),
    body: {
      content: {
        'multipart/form-data': {
          schema: z.object({
            proof: z.string().openapi({ type: 'string', format: 'binary' }).optional(),
            by_hand: z.enum(['true', 'false']).optional().openapi({ description: "true skips Lalamove, for a shop that sends it itself" })
          })
        }
      }
    }
  },
  responses: { 200: { description: 'Reservation dispatched' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/confirm-return',
  tags: ['Vendor'],
  summary: 'Confirm costume return from renter (optional photo proof)',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Return confirmed' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/complete',
  tags: ['Vendor'],
  summary: 'Complete rental after return',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Reservation completed' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/adjustments/{adjustmentId}/waive',
  tags: ['Vendor'],
  summary: 'Waive a pending outside-area surcharge',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string(), adjustmentId: z.string() })
  },
  responses: { 200: { description: 'Surcharge waived' } },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/confirm-received',
  tags: ['Reservations'],
  summary: 'Renter confirms costume receipt (photo required)',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Receipt confirmed' } },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/initiate-return',
  tags: ['Reservations'],
  summary: 'Renter initiates return (photo required)',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Return initiated' } },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/{id}/cancel',
  tags: ['Reservations'],
  summary: 'Renter cancels unpaid reservation',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Reservation cancelled' } },
});

registry.registerPath({
  method: 'get',
  path: '/reservations/{id}/handoff-proofs/{type}',
  tags: ['Reservations'],
  summary: 'View authorized handoff proof image',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({
      id: z.string(),
      type: z.enum(['outbound_dispatch', 'renter_received', 'return_initiated', 'vendor_return'])
    })
  },
  responses: { 200: { description: 'Handoff proof file' } },
});

registry.registerPath({
  method: 'get',
  path: '/vendors/reservations/{id}/messages',
  tags: ['Vendor'],
  summary: 'List reservation messages',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'List of messages' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/reservations/{id}/messages',
  tags: ['Vendor'],
  summary: 'Create reservation message',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({ content: z.string() }),
        },
      },
    },
  },
  responses: { 200: { description: 'Message created' } },
});

// --- REVIEWS ---
registry.registerPath({
  method: 'post',
  path: '/reviews',
  tags: ['Reviews'],
  summary: 'Create or update review',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({ costumeId: z.number(), rating: z.number(), comment: z.string() }),
        },
      },
    },
  },
  responses: { 200: { description: 'Review created or updated' } },
});

registry.registerPath({
  method: 'get',
  path: '/reviews/costumes/{costumeId}',
  tags: ['Reviews'],
  summary: 'List costume reviews',
  request: { params: z.object({ costumeId: z.string() }) },
  responses: { 200: { description: 'List of reviews' } },
});

registry.registerPath({
  method: 'delete',
  path: '/reviews/{id}',
  tags: ['Reviews'],
  summary: 'Delete review',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Review deleted' } },
});

// --- RESERVATIONS ---
registry.registerPath({
  method: 'post',
  path: '/reservations/cart',
  tags: ['Reservations'],
  summary: 'Add to cart',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            costumeId: z.number(),
            quantity: z.number().optional().default(1),
            startDate: z.string(),
            endDate: z.string(),
            fulfillment: reservationFulfillmentSelectionSchema
          }),
        },
      },
    },
  },
  responses: { 200: { description: 'Added to cart' } },
});

registry.registerPath({
  method: 'post',
  path: '/reservations/checkout',
  tags: ['Reservations'],
  summary: 'Checkout cart',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'Checkout successful' } },
});

registry.registerPath({
  method: 'delete',
  path: '/reservations/{id}',
  tags: ['Reservations'],
  summary: 'Remove reservation from cart or unpaid queue',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Reservation removed' } },
});

registry.registerPath({
  method: 'get',
  path: '/reservations/my',
  tags: ['Reservations'],
  summary: 'Get my reservations',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of reservations' } },
});

// --- PAYMENTS ---
registry.registerPath({
  method: 'post',
  path: '/payments/proof',
  tags: ['Payments'],
  summary: 'Upload payment proof',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'multipart/form-data': {
          schema: z.object({
            reservationIds: z.union([z.string(), z.array(z.number())]).optional(),
            reservationAdjustmentId: z.union([z.string(), z.number()]).optional(),
            amount: z.union([z.string(), z.number()]).optional(),
            proof: z.any()
          })
        }
      }
    }
  },
  responses: { 200: { description: 'Proof uploaded' } },
});

registry.registerPath({
  method: 'get',
  path: '/payments/my',
  tags: ['Payments'],
  summary: 'Get my payments',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of payments' } },
});

registry.registerPath({
  method: 'get',
  path: '/payments/{id}/proof',
  tags: ['Payments'],
  summary: 'View payment proof as the submitting renter or owning vendor',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Payment proof file' } },
});

registry.registerPath({
  method: 'post',
  path: '/vendors/payments/review',
  tags: ['Vendors'],
  summary: 'Verify or reject payment proof for a vendor reservation',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({ paymentId: z.number(), status: z.enum(['APPROVED', 'REJECTED']), notes: z.string().optional() }),
        },
      },
    },
  },
  responses: { 200: { description: 'Payment proof reviewed by vendor' } },
});

// --- NOTIFICATIONS ---
registry.registerPath({
  method: 'get',
  path: '/notifications',
  tags: ['Notifications'],
  summary: 'List notifications',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of notifications' } },
});

registry.registerPath({
  method: 'post',
  path: '/notifications/{id}/read',
  tags: ['Notifications'],
  summary: 'Mark notification as read',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string() }) },
  responses: { 200: { description: 'Notification marked as read' } },
});

// --- ADMIN ---
registry.registerPath({
  method: 'get',
  path: '/admin/reservations',
  tags: ['Admin'],
  summary: 'List reservations (admin)',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of all reservations' } },
});

registry.registerPath({
  method: 'get',
  path: '/admin/inventory',
  tags: ['Admin'],
  summary: 'List inventory (admin)',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of all costumes' } },
});

registry.registerPath({
  method: 'get',
  path: '/admin/users',
  tags: ['Admin'],
  summary: 'List users (admin)',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of all users' } },
});

registry.registerPath({
  method: 'get',
  path: '/admin/vendors/pending',
  tags: ['Admin'],
  summary: 'List pending vendors',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'List of pending vendors' } },
});

registry.registerPath({
  method: 'post',
  path: '/admin/vendors/{userId}/approve',
  tags: ['Admin'],
  summary: 'Approve vendor',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ userId: z.string() }) },
  responses: { 200: { description: 'Vendor approved' } },
});

registry.registerPath({
  method: 'post',
  path: '/admin/vendors/{userId}/reject',
  tags: ['Admin'],
  summary: 'Reject vendor',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ userId: z.string() }) },
  responses: { 200: { description: 'Vendor rejected' } },
});

registry.registerPath({
  method: 'patch',
  path: '/admin/costumes/{id}/status',
  tags: ['Admin'],
  summary: 'Update costume status (admin)',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({ status: z.string() }),
        },
      },
    },
  },
  responses: { 200: { description: 'Costume status updated' } },
});

// --- SUBSCRIPTIONS ---
registry.registerPath({
  method: 'get',
  path: '/subscriptions/me',
  tags: ['Subscriptions'],
  summary: 'Get my subscription',
  security: [{ bearerAuth: [] }],
  responses: { 200: { description: 'Subscription details' } },
});

registry.registerPath({
  method: 'post',
  path: '/subscriptions/checkout',
  tags: ['Subscriptions'],
  summary: 'Start PayMongo checkout for Pro Vendor',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({ planName: z.literal('PRO') }),
        },
      },
    },
  },
  responses: { 200: { description: 'Checkout session created' } },
});

registry.registerPath({
  method: 'post',
  path: '/subscriptions/sync',
  tags: ['Subscriptions'],
  summary: 'Confirm a PayMongo subscription checkout',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({ reference: z.string() }),
        },
      },
    },
  },
  responses: { 200: { description: 'Subscription checkout status' } },
});
