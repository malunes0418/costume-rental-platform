import { z } from 'zod';
import { registry } from '../config/openapi';
import { reservationFulfillmentSelectionSchema } from './fulfillment.schema';

// Booking by the day you wear it, deposits, refunds, disputes and shop earnings.

type Shape = Record<string, z.ZodTypeAny>;
type Route = {
  tag: string;
  query?: Shape;
  body?: Shape;
  /** Sent as a form because it carries a photo or a receipt. */
  form?: Shape;
  open?: boolean;
  says: string;
};

const file = (description: string) => z.string().openapi({ type: 'string', format: 'binary', description });
const day = (description: string) => z.string().openapi({ format: 'date', description });

function document(method: 'get' | 'post' | 'patch' | 'put', path: string, summary: string, route: Route) {
  const names = [...path.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);
  const body = route.body ?? route.form;
  registry.registerPath({
    method,
    path,
    tags: [route.tag],
    summary,
    ...(route.open ? {} : { security: [{ bearerAuth: [] }] }),
    request: {
      ...(names.length ? { params: z.object(Object.fromEntries(names.map((name) => [name, z.string()]))) } : {}),
      ...(route.query ? { query: z.object(route.query) } : {}),
      ...(body
        ? {
            body: {
              content: { [route.form ? 'multipart/form-data' : 'application/json']: { schema: z.object(body) } }
            }
          }
        : {})
    },
    responses: { 200: { description: route.says } }
  });
}

const wearDate = day('The day it is worn. It arrives the day before and goes back the day after.');

// --- COSTUMES ---
document('get', '/costumes/meta', 'Categories and sizes to filter by', {
  tag: 'Costumes',
  open: true,
  query: { wearDate: wearDate.optional() },
  says: 'Counts per category and the sizes in use'
});
document('get', '/costumes/snap', 'One random costume that is free that day', {
  tag: 'Costumes',
  open: true,
  query: { wearDate: wearDate.optional(), exclude: z.string().optional().openapi({ description: 'Costume ids already shown, with commas between them' }) },
  says: 'A costume, or null when nothing is free, and how many there are'
});
document('get', '/costumes/{id}/booked-days', 'Days that are fully booked', {
  tag: 'Costumes',
  open: true,
  query: { from: day('Today when left out').optional(), to: day('Six months on when left out').optional() },
  says: 'Dates only. It never says who booked them'
});

// --- RESERVATIONS ---
document('post', '/reservations/cart/items', 'Add a costume to the cart, with the day it is worn', {
  tag: 'Reservations',
  body: {
    costumeId: z.number(),
    wearDate: wearDate.optional(),
    lastWearDate: day('The last day it is worn, when that is more than one day.').optional(),
    fulfillment: reservationFulfillmentSelectionSchema.optional()
  },
  says: 'The cart booking'
});
document('get', '/reservations/{id}/disputes', 'Problems reported on a booking', {
  tag: 'Disputes',
  says: 'Disputes with their messages, for the renter and the shop on this booking'
});
document('post', '/reservations/{id}/disputes', 'Report a problem', {
  tag: 'Disputes',
  body: { message: z.string() },
  says: 'The new dispute. A booking can have one open dispute at a time'
});
document('post', '/reservations/{id}/disputes/{disputeId}/messages', 'Reply to a dispute', {
  tag: 'Disputes',
  body: { message: z.string() },
  says: 'The saved message'
});

// --- PAYMENTS AND REFUNDS ---
document('post', '/payments/paymongo/checkout', 'Start a PayMongo payment', {
  tag: 'Payments',
  body: { reservationIds: z.array(z.number()).optional(), reservationAdjustmentId: z.number().optional() },
  says: 'The PayMongo page to send the renter to. Refused when the shop takes receipts'
});
document('post', '/payments/paymongo/sync', 'Check a PayMongo payment', {
  tag: 'Payments',
  body: { reference: z.string() },
  says: 'PAID, FAILED or PENDING'
});
document('post', '/refunds/{id}/sent', 'The shop says it sent the money back', {
  tag: 'Refunds',
  form: { proof: file('The transfer receipt'), note: z.string().optional() },
  says: 'The refund, waiting for the renter to say it arrived'
});
document('post', '/refunds/{id}/arrived', 'The renter says the refund arrived', { tag: 'Refunds', says: 'The settled refund' });
document('post', '/refunds/{id}/missing', 'The renter says the refund did not arrive', {
  tag: 'Refunds',
  says: 'The refund, back with the shop and in the team queue'
});
document('get', '/refunds/{id}/proof', 'The transfer receipt', { tag: 'Refunds', says: 'The file' });

// --- REVIEWS ---
document('get', '/reviews/my', 'Your own reviews', { tag: 'Reviews', says: 'Reviews you wrote' });

// --- VENDOR ---
document('post', '/vendors/costume-images', 'Upload a costume photo', {
  tag: 'Vendor',
  form: { photo: file('A JPEG, PNG or WebP photo') },
  says: 'Its address, width and height. It is turned upright, made at most 2000px and loses its location data'
});
document('post', '/vendors/costumes/{id}/publish', 'Put a costume on the site', { tag: 'Vendor', says: 'The costume' });
document('post', '/vendors/costumes/{id}/unpublish', 'Take a costume off the site', { tag: 'Vendor', says: 'The costume' });
document('put', '/vendors/checkout-method', 'Choose how renters pay the shop', {
  tag: 'Vendor',
  body: { checkout_method: z.enum(['PAYMONGO', 'RECEIPT']) },
  says: 'The saved choice. Bookings that are already checked out keep the old one'
});
document('get', '/vendors/earnings', 'What the shop earned and is owed', {
  tag: 'Vendor',
  says: 'Balance, payouts, fee rate and one line per finished booking'
});
document('get', '/vendors/reservations/{id}/dispatch-quote', 'What a Lalamove rider costs right now', {
  tag: 'Vendor',
  says: 'The provider and a price, or no price'
});
document('post', '/vendors/reservations/{id}/accept-return', 'The costume came back fine', {
  tag: 'Vendor',
  form: { proof: file('A photo, if there is one').optional() },
  says: 'The finished booking. The deposit goes back'
});
document('post', '/vendors/reservations/{id}/report-damage', 'The costume came back damaged', {
  tag: 'Vendor',
  form: { proof: file('A photo of the damage'), message: z.string() },
  says: 'The booking with an open dispute. The deposit waits for the decision'
});

// --- ADMIN ---
document('get', '/admin/overview', 'What is waiting for the team', {
  tag: 'Admin',
  says: 'Counts and the oldest items of each queue, including what receipt shops owe SnapCos'
});
document('get', '/admin/reservations/{id}', 'One booking with its money, photos and disputes', { tag: 'Admin', says: 'The booking' });
document('get', '/admin/refunds', 'Refunds that need the team', {
  tag: 'Admin',
  query: { view: z.enum(['attention', 'all']).optional() },
  says: 'Refunds PayMongo turned down, and shop refunds that are late'
});
document('post', '/admin/refunds/{id}/retry', 'Ask PayMongo again', { tag: 'Admin', says: 'The refund' });
document('post', '/admin/refunds/{id}/settle', 'Mark a refund as sent by hand', {
  tag: 'Admin',
  body: { note: z.string() },
  says: 'The refund'
});
document('get', '/admin/disputes', 'Disputes', {
  tag: 'Admin',
  query: { status: z.string().optional() },
  says: 'Disputes, newest first'
});
document('get', '/admin/disputes/{id}', 'One dispute with all four photos', { tag: 'Admin', says: 'The dispute' });
document('post', '/admin/disputes/{id}/messages', 'Write to both sides, or leave a note for the team', {
  tag: 'Admin',
  body: { body: z.string(), internal: z.boolean().optional() },
  says: 'The saved message'
});
document('post', '/admin/disputes/{id}/decision', 'Decide where the money goes', {
  tag: 'Admin',
  body: {
    deposit_to_shop: z.number(),
    rental_refund: z.number(),
    note: z.string(),
    end_booking: z.boolean().optional()
  },
  says: 'The decided dispute. Refunds start straight away'
});
document('get', '/admin/settings', 'Platform settings', { tag: 'Admin', says: 'The fee rate and whether deposits are on' });
document('patch', '/admin/settings', 'Change platform settings', {
  tag: 'Admin',
  body: {
    platform_fee_rate: z.number().optional(),
    feature_flags: z.object({ deposits_enabled: z.boolean() }).optional()
  },
  says: 'The saved settings'
});
