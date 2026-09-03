"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.removeIndex("conversations", "conversations_renter_vendor_unique");
  },

  async down(queryInterface) {
    try {
      await queryInterface.addIndex("conversations", ["renter_user_id", "vendor_user_id"], {
        unique: true,
        name: "conversations_renter_vendor_unique"
      });
    } catch {
      // Best-effort: costume-bound rows may already duplicate a renter+vendor pair.
    }
  }
};
