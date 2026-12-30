"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("costume_images", "cutout_url", {
      type: Sequelize.TEXT("long"),
      allowNull: true
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("costume_images", "cutout_url");
  }
};
