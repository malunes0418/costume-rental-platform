"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "ALTER TABLE payments MODIFY COLUMN provider ENUM('MANUAL', 'MAYA', 'PAYMONGO') NOT NULL DEFAULT 'MANUAL'"
    );
    await queryInterface.sequelize.query("UPDATE payments SET provider = 'PAYMONGO' WHERE provider = 'MAYA'");
    await queryInterface.sequelize.query(
      "ALTER TABLE payments MODIFY COLUMN provider ENUM('MANUAL', 'PAYMONGO') NOT NULL DEFAULT 'MANUAL'"
    );

    try {
      await queryInterface.removeIndex("payments", "payments_maya_checkout_id_idx");
    } catch {
      // The index name follows the Maya column. A fresh database may already have been renamed.
    }
    await queryInterface.renameColumn("payments", "maya_checkout_id", "paymongo_checkout_session_id");
    await queryInterface.renameColumn("payments", "maya_receipt_number", "paymongo_payment_id");
    await queryInterface.addIndex("payments", ["paymongo_checkout_session_id"], {
      name: "payments_paymongo_checkout_session_id_idx"
    });

    await queryInterface.createTable("subscription_checkouts", {
      id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      user_id: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
      plan_code: { type: Sequelize.STRING(32), allowNull: false },
      amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      request_reference: { type: Sequelize.STRING(40), allowNull: true, unique: true },
      paymongo_checkout_session_id: { type: Sequelize.STRING(64), allowNull: true },
      paymongo_payment_id: { type: Sequelize.STRING(64), allowNull: true },
      checkout_url: { type: Sequelize.STRING(2083), allowNull: true },
      status: {
        type: Sequelize.ENUM("PENDING", "PAID", "FAILED"),
        allowNull: false,
        defaultValue: "PENDING"
      },
      provider_status: { type: Sequelize.STRING(40), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP")
      }
    });

    await queryInterface.addConstraint("subscription_checkouts", {
      fields: ["user_id"],
      type: "foreign key",
      name: "fk_subscription_checkouts_user_id",
      references: { table: "users", field: "id" },
      onDelete: "CASCADE",
      onUpdate: "CASCADE"
    });
    await queryInterface.addIndex("subscription_checkouts", ["paymongo_checkout_session_id"], {
      name: "subscription_checkouts_session_id_idx"
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex("subscription_checkouts", "subscription_checkouts_session_id_idx");
    await queryInterface.dropTable("subscription_checkouts");

    await queryInterface.removeIndex("payments", "payments_paymongo_checkout_session_id_idx");
    await queryInterface.renameColumn("payments", "paymongo_checkout_session_id", "maya_checkout_id");
    await queryInterface.renameColumn("payments", "paymongo_payment_id", "maya_receipt_number");
    await queryInterface.addIndex("payments", ["maya_checkout_id"], {
      name: "payments_maya_checkout_id_idx"
    });
    await queryInterface.sequelize.query(
      "ALTER TABLE payments MODIFY COLUMN provider ENUM('MANUAL', 'MAYA', 'PAYMONGO') NOT NULL DEFAULT 'MANUAL'"
    );
    await queryInterface.sequelize.query("UPDATE payments SET provider = 'MAYA' WHERE provider = 'PAYMONGO'");
    await queryInterface.sequelize.query(
      "ALTER TABLE payments MODIFY COLUMN provider ENUM('MANUAL', 'MAYA') NOT NULL DEFAULT 'MANUAL'"
    );
  }
};
