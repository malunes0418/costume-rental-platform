"use strict";

const PAYMENT_COVERS_RESERVATION =
  "(JSON_CONTAINS(p.reservation_ids, CAST(r.id AS JSON)) OR JSON_CONTAINS(p.reservation_ids, JSON_QUOTE(CAST(r.id AS CHAR))))";

const DELIVERY_COUNTS =
  "COALESCE(d.status, '') NOT IN ('CANCELED', 'CANCELLED', 'FAILED', 'REJECTED', 'EXPIRED')";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { sequelize } = queryInterface;

    await queryInterface.addColumn("vendor_profiles", "checkout_method", {
      type: Sequelize.ENUM("PAYMONGO", "RECEIPT"),
      allowNull: false,
      defaultValue: "PAYMONGO"
    });

    await queryInterface.addColumn("reservations", "checkout_method", {
      type: Sequelize.ENUM("PAYMONGO", "RECEIPT"),
      allowNull: true
    });
    await queryInterface.addColumn("reservations", "deposit_amount", {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    });
    await queryInterface.addColumn("reservations", "deposit_status", {
      type: Sequelize.ENUM("NONE", "HELD", "RETURNING", "RETURNED", "PARTLY_KEPT", "KEPT"),
      allowNull: false,
      defaultValue: "NONE"
    });
    // Bookings made before this change keep the way they were actually paid.
    for (const [provider, method] of [
      ["MANUAL", "RECEIPT"],
      ["PAYMONGO", "PAYMONGO"]
    ]) {
      await sequelize.query(`
        UPDATE reservations r
        JOIN payments p ON p.user_id = r.user_id AND ${PAYMENT_COVERS_RESERVATION}
        SET r.checkout_method = '${method}'
        WHERE p.payment_purpose = 'INITIAL_RESERVATION' AND p.provider = '${provider}' AND p.status <> 'REJECTED'
      `);
    }
    // Finished bookings without a payment row predate PayMongo, so the shop was paid directly.
    await sequelize.query(`
      UPDATE reservations SET checkout_method = 'RECEIPT'
      WHERE checkout_method IS NULL AND status NOT IN ('CART', 'PENDING_PAYMENT', 'CANCELLED')
    `);

    await queryInterface.createTable("refunds", {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      payment_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "payments", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },
      reservation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "reservations", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },
      purpose: { type: Sequelize.ENUM("BOOKING", "DEPOSIT", "RENTAL", "UNUSED"), allowNull: false },
      amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      method: { type: Sequelize.ENUM("PAYMONGO", "SHOP"), allowNull: false },
      status: {
        type: Sequelize.ENUM("PENDING", "PROCESSING", "NEEDS_ACTION", "SENT", "SUCCEEDED"),
        allowNull: false,
        defaultValue: "PENDING"
      },
      reason: { type: Sequelize.STRING(40), allowNull: false },
      requested_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      provider_refund_id: { type: Sequelize.STRING(64), allowNull: true, unique: true },
      attempted_at: { type: Sequelize.DATE, allowNull: true },
      failure_reason: { type: Sequelize.STRING(500), allowNull: true },
      proof_url: { type: Sequelize.STRING(500), allowNull: true },
      note: { type: Sequelize.STRING(500), allowNull: true },
      sent_at: { type: Sequelize.DATE, allowNull: true },
      settled_at: { type: Sequelize.DATE, allowNull: true },
      settled_by: { type: Sequelize.BIGINT.UNSIGNED, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP")
      }
    });
    await queryInterface.addIndex("refunds", ["payment_id", "reservation_id", "purpose"], {
      name: "refunds_once_per_purpose",
      unique: true
    });
    await queryInterface.addIndex("refunds", ["status", "method"], { name: "refunds_status_method_idx" });

    for (const column of ["rental_amount", "extras_amount", "courier_amount", "platform_courier_amount", "deposit_award"]) {
      await queryInterface.addColumn("vendor_earning_entries", column, {
        type: Sequelize.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0
      });
    }
    await sequelize.query(`
      ALTER TABLE vendor_earning_entries MODIFY COLUMN status
        ENUM('PENDING', 'AVAILABLE', 'HELD', 'INCLUDED_IN_PAYOUT', 'PAID', 'VOID', 'DIRECT') NOT NULL DEFAULT 'AVAILABLE'
    `);
    // The shop already received receipt payments, so SnapCos must not pay them again.
    await sequelize.query(`
      UPDATE vendor_earning_entries e
      JOIN reservations r ON r.id = e.reservation_id
      SET e.status = 'DIRECT'
      WHERE r.checkout_method = 'RECEIPT' AND e.status IN ('PENDING', 'AVAILABLE', 'HELD')
    `);
    // Money not paid out yet follows the new rule: the fee is on the rental and extras, never the courier.
    await sequelize.query(`
      UPDATE vendor_earning_entries e
      JOIN (
        SELECT
          r.id,
          r.total_price - COALESCE(f.outbound_fee, 0) - COALESCE(f.return_fee, 0) AS rental,
          COALESCE((
            SELECT SUM(a.amount) FROM reservation_adjustments a WHERE a.reservation_id = r.id AND a.status = 'PAID'
          ), 0) AS extras,
          COALESCE(f.outbound_fee, 0) + COALESCE(f.return_fee, 0) AS courier,
          IF(EXISTS (SELECT 1 FROM delivery_orders d WHERE d.reservation_id = r.id AND d.leg = 'OUTBOUND' AND ${DELIVERY_COUNTS}), COALESCE(f.outbound_fee, 0), 0)
            + IF(EXISTS (SELECT 1 FROM delivery_orders d WHERE d.reservation_id = r.id AND d.leg = 'RETURN' AND ${DELIVERY_COUNTS}), COALESCE(f.return_fee, 0), 0)
            AS platform_courier
        FROM reservations r
        LEFT JOIN reservation_fulfillment f ON f.reservation_id = r.id
      ) parts ON parts.id = e.reservation_id
      SET
        e.rental_amount = parts.rental,
        e.extras_amount = parts.extras,
        e.courier_amount = parts.courier - parts.platform_courier,
        e.platform_courier_amount = parts.platform_courier,
        e.gross_amount = parts.rental + parts.extras + parts.courier - parts.platform_courier,
        e.fee_amount = ROUND((parts.rental + parts.extras) * e.fee_rate, 2),
        e.net_amount = parts.rental + parts.extras + parts.courier - parts.platform_courier
          - ROUND((parts.rental + parts.extras) * e.fee_rate, 2)
      WHERE e.status IN ('PENDING', 'AVAILABLE', 'HELD', 'DIRECT')
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query("UPDATE vendor_earning_entries SET status = 'AVAILABLE' WHERE status = 'DIRECT'");
    await queryInterface.sequelize.query(`
      ALTER TABLE vendor_earning_entries MODIFY COLUMN status
        ENUM('PENDING', 'AVAILABLE', 'HELD', 'INCLUDED_IN_PAYOUT', 'PAID', 'VOID') NOT NULL DEFAULT 'AVAILABLE'
    `);
    for (const column of ["deposit_award", "platform_courier_amount", "courier_amount", "extras_amount", "rental_amount"]) {
      await queryInterface.removeColumn("vendor_earning_entries", column);
    }
    await queryInterface.dropTable("refunds");
    for (const column of ["deposit_status", "deposit_amount", "checkout_method"]) {
      await queryInterface.removeColumn("reservations", column);
    }
    await queryInterface.removeColumn("vendor_profiles", "checkout_method");
  }
};
