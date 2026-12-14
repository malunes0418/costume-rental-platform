"use strict";

const { resolveConversationCostumeBackfill } = require("../src/domain/conversationCostumeBackfill");

const COSTUME_FOREIGN_KEY = "conversations_costume_id_foreign_idx";
const COSTUME_INDEX = "conversations_renter_vendor_costume_unique";

async function hasColumn(queryInterface, table, column) {
  const description = await queryInterface.describeTable(table);
  return Boolean(description[column]);
}

async function hasForeignKey(queryInterface, table, name) {
  const [rows] = await queryInterface.sequelize.query(
    `SELECT CONSTRAINT_NAME
     FROM information_schema.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = :table
       AND CONSTRAINT_NAME = :name
       AND CONSTRAINT_TYPE = 'FOREIGN KEY'
     LIMIT 1`,
    { replacements: { table, name } }
  );
  return rows.length > 0;
}

async function hasIndex(queryInterface, table, name) {
  const indexes = await queryInterface.showIndex(table);
  return indexes.some((index) => index.name === name);
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // MySQL rejects ADD COLUMN and ADD FOREIGN KEY in one ALTER on some servers
    // (ER_KEY_COLUMN_DOES_NOT_EXITS). Add the column, then the key.
    // A failed run is not recorded, so each step skips work that already landed.
    if (!(await hasColumn(queryInterface, "conversations", "costume_id"))) {
      await queryInterface.addColumn("conversations", "costume_id", {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true
      });
    }

    if (!(await hasForeignKey(queryInterface, "conversations", COSTUME_FOREIGN_KEY))) {
      await queryInterface.addConstraint("conversations", {
        fields: ["costume_id"],
        type: "foreign key",
        name: COSTUME_FOREIGN_KEY,
        references: { table: "costumes", field: "id" },
        onDelete: "SET NULL",
        onUpdate: "CASCADE"
      });
    }

    if (!(await hasColumn(queryInterface, "users", "last_active_at"))) {
      await queryInterface.addColumn("users", "last_active_at", {
        type: Sequelize.DATE,
        allowNull: true
      });
    }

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

    // Keep conversations_renter_vendor_unique until Task 2 makes inserts costume-bound.
    if (!(await hasIndex(queryInterface, "conversations", COSTUME_INDEX))) {
      await queryInterface.addIndex("conversations", ["renter_user_id", "vendor_user_id", "costume_id"], {
        unique: true,
        name: COSTUME_INDEX
      });
    }
  },

  async down(queryInterface) {
    if (await hasIndex(queryInterface, "conversations", COSTUME_INDEX)) {
      await queryInterface.removeIndex("conversations", COSTUME_INDEX);
    }
    if (await hasForeignKey(queryInterface, "conversations", COSTUME_FOREIGN_KEY)) {
      await queryInterface.removeConstraint("conversations", COSTUME_FOREIGN_KEY);
    }
    if (await hasColumn(queryInterface, "conversations", "costume_id")) {
      await queryInterface.removeColumn("conversations", "costume_id");
    }
    if (await hasColumn(queryInterface, "users", "last_active_at")) {
      await queryInterface.removeColumn("users", "last_active_at");
    }
  }
};
