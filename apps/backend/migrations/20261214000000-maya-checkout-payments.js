"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("payments", "provider", {
      type: Sequelize.ENUM("MANUAL", "MAYA"),
      allowNull: false,
      defaultValue: "MANUAL"
    });
    await queryInterface.addColumn("payments", "request_reference", {
      type: Sequelize.STRING(36),
      allowNull: true
    });
    await queryInterface.addColumn("payments", "maya_checkout_id", {
      type: Sequelize.STRING(64),
      allowNull: true
    });
    await queryInterface.addColumn("payments", "checkout_url", {
      type: Sequelize.STRING(2083),
      allowNull: true
    });
    await queryInterface.addColumn("payments", "maya_receipt_number", {
      type: Sequelize.STRING(64),
      allowNull: true
    });
    await queryInterface.addColumn("payments", "provider_status", {
      type: Sequelize.STRING(40),
      allowNull: true
    });
    await queryInterface.addIndex("payments", ["request_reference"], {
      name: "payments_request_reference_unique",
      unique: true
    });
    await queryInterface.addIndex("payments", ["maya_checkout_id"], {
      name: "payments_maya_checkout_id_idx"
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex("payments", "payments_maya_checkout_id_idx");
    await queryInterface.removeIndex("payments", "payments_request_reference_unique");
    await queryInterface.removeColumn("payments", "provider_status");
    await queryInterface.removeColumn("payments", "maya_receipt_number");
    await queryInterface.removeColumn("payments", "checkout_url");
    await queryInterface.removeColumn("payments", "maya_checkout_id");
    await queryInterface.removeColumn("payments", "request_reference");
    await queryInterface.removeColumn("payments", "provider");
  }
};
