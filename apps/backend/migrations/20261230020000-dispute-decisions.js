"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const money = { type: Sequelize.DECIMAL(10, 2), allowNull: true };
    await queryInterface.addColumn("disputes", "deposit_to_shop", money);
    await queryInterface.addColumn("disputes", "rental_refund", money);
    await queryInterface.addColumn("disputes", "decided_by", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
      references: { model: "users", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL"
    });
    await queryInterface.addColumn("disputes", "decided_at", { type: Sequelize.DATE, allowNull: true });
    await queryInterface.addColumn("dispute_messages", "is_internal", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false
    });
    // Until now only the SnapCos team could read disputes, so what they wrote then stays with them.
    await queryInterface.sequelize.query("UPDATE dispute_messages SET is_internal = 1");
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("dispute_messages", "is_internal");
    for (const column of ["decided_at", "decided_by", "rental_refund", "deposit_to_shop"]) {
      await queryInterface.removeColumn("disputes", column);
    }
  }
};
