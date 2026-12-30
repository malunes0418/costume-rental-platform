"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("costumes", "height_min_cm", { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true });
    await queryInterface.addColumn("costumes", "height_max_cm", { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true });
    await queryInterface.addColumn("costumes", "chest_max_cm", { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true });
    await queryInterface.addColumn("costumes", "waist_max_cm", { type: Sequelize.SMALLINT.UNSIGNED, allowNull: true });
    await queryInterface.addColumn("costumes", "runs_hot", { type: Sequelize.BOOLEAN, allowNull: true });
    await queryInterface.addColumn("costumes", "box_contents", { type: Sequelize.JSON, allowNull: true });
    await queryInterface.addColumn("costumes", "condition_note", { type: Sequelize.STRING(500), allowNull: true });

    await queryInterface.addColumn("costume_images", "width", { type: Sequelize.INTEGER.UNSIGNED, allowNull: true });
    await queryInterface.addColumn("costume_images", "height", { type: Sequelize.INTEGER.UNSIGNED, allowNull: true });
    await queryInterface.addColumn("costume_images", "slot", {
      type: Sequelize.ENUM("FRONT", "BACK", "CLOSE_UP", "EVERYTHING"),
      allowNull: true
    });

    await queryInterface.addColumn("reservation_fulfillment", "delivery_provider", {
      type: Sequelize.ENUM("MANUAL", "LALAMOVE"),
      allowNull: false,
      defaultValue: "MANUAL"
    });
    // A courier order proves Lalamove carried it. Bookings not yet sent follow the shop's current choice.
    await queryInterface.sequelize.query(`
      UPDATE reservation_fulfillment rf
      SET rf.delivery_provider = 'LALAMOVE'
      WHERE EXISTS (SELECT 1 FROM delivery_orders d WHERE d.reservation_id = rf.reservation_id)
         OR (
           rf.outbound_dispatched_at IS NULL
           AND (rf.outbound_method = 'DELIVERY' OR rf.return_method = 'DELIVERY')
           AND EXISTS (
             SELECT 1
             FROM reservation_items ri
             JOIN costumes c ON c.id = ri.costume_id
             JOIN vendor_fulfillment_settings s ON s.vendor_id = c.owner_id
             WHERE ri.reservation_id = rf.reservation_id AND s.delivery_provider = 'LALAMOVE'
           )
         )
    `);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("reservation_fulfillment", "delivery_provider");
    for (const column of ["slot", "height", "width"]) {
      await queryInterface.removeColumn("costume_images", column);
    }
    for (const column of [
      "condition_note",
      "box_contents",
      "runs_hot",
      "waist_max_cm",
      "chest_max_cm",
      "height_max_cm",
      "height_min_cm"
    ]) {
      await queryInterface.removeColumn("costumes", column);
    }
  }
};
