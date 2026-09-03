"use strict";

const { resolveConversationCostumeBackfill } = require("../src/domain/conversationCostumeBackfill");

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("conversations", "costume_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
      references: { model: "costumes", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL"
    });

    await queryInterface.addColumn("users", "last_active_at", {
      type: Sequelize.DATE,
      allowNull: true
    });

    const [rows] = await queryInterface.sequelize.query(`
      SELECT m.conversation_id AS conversation_id, m.costume_id AS costume_id
      FROM messages m
      INNER JOIN costumes c ON c.id = m.costume_id
      WHERE m.costume_id IS NOT NULL
    `);

    /** @type {Map<number, Array<number | null>>} */
    const costumeIdsByConversation = new Map();
    for (const row of rows) {
      const conversationId = Number(row.conversation_id);
      const costumeId = Number(row.costume_id);
      if (!costumeIdsByConversation.has(conversationId)) {
        costumeIdsByConversation.set(conversationId, []);
      }
      costumeIdsByConversation.get(conversationId).push(costumeId);
    }

    for (const [conversationId, costumeIds] of costumeIdsByConversation) {
      const resolved = resolveConversationCostumeBackfill(costumeIds);
      if (resolved == null) continue;
      await queryInterface.sequelize.query(
        "UPDATE conversations SET costume_id = :costumeId WHERE id = :conversationId",
        { replacements: { costumeId: resolved, conversationId } }
      );
    }

    await queryInterface.removeIndex("conversations", "conversations_renter_vendor_unique");
    await queryInterface.addIndex("conversations", ["renter_user_id", "vendor_user_id", "costume_id"], {
      unique: true,
      name: "conversations_renter_vendor_costume_unique"
    });
  },

  async down(queryInterface) {
    // Best-effort reverse. This migration does not split conversations, so each
    // pair still has a single row and restoring the pair unique index is valid.
    await queryInterface.removeIndex("conversations", "conversations_renter_vendor_costume_unique");
    await queryInterface.addIndex("conversations", ["renter_user_id", "vendor_user_id"], {
      unique: true,
      name: "conversations_renter_vendor_unique"
    });
    await queryInterface.removeColumn("conversations", "costume_id");
    await queryInterface.removeColumn("users", "last_active_at");
  }
};
