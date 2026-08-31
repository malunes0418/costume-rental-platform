"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("conversations", {
      id: {
        type: Sequelize.BIGINT.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      renter_user_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },
      vendor_user_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT"
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP")
      }
    });
    await queryInterface.addIndex("conversations", ["renter_user_id", "vendor_user_id"], {
      unique: true,
      name: "conversations_renter_vendor_unique"
    });

    await queryInterface.createTable("conversation_reads", {
      conversation_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: "conversations", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      user_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: false,
        primaryKey: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
      },
      last_read_message_id: {
        type: Sequelize.BIGINT.UNSIGNED,
        allowNull: true,
        references: { model: "messages", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      }
    });

    await queryInterface.addColumn("messages", "conversation_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
      references: { model: "conversations", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    });
    await queryInterface.addColumn("messages", "costume_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true,
      references: { model: "costumes", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL"
    });

    await queryInterface.sequelize.query(`
      INSERT INTO conversations (renter_user_id, vendor_user_id, created_at, updated_at)
      SELECT DISTINCT r.user_id, c.owner_id, NOW(), NOW()
      FROM messages m
      INNER JOIN reservations r ON r.id = m.reservation_id
      INNER JOIN reservation_items ri ON ri.reservation_id = r.id
      INNER JOIN costumes c ON c.id = ri.costume_id
      WHERE r.user_id IS NOT NULL
        AND c.owner_id IS NOT NULL
        AND r.user_id <> c.owner_id
    `);

    await queryInterface.sequelize.query(`
      UPDATE messages m
      INNER JOIN reservations r ON r.id = m.reservation_id
      INNER JOIN reservation_items ri ON ri.reservation_id = r.id
      INNER JOIN costumes c ON c.id = ri.costume_id
      INNER JOIN conversations conv
        ON conv.renter_user_id = r.user_id
        AND conv.vendor_user_id = c.owner_id
      SET m.conversation_id = conv.id
    `);

    await queryInterface.sequelize.query(`
      DELETE FROM messages WHERE conversation_id IS NULL
    `);

    // MySQL rejects changeColumn(..., { references }) here: it adds a second FK
    // and tries SET NULL while reservation_id is still NOT NULL. Nullability only;
    // addColumn already created the conversation_id FK.
    await queryInterface.changeColumn("messages", "conversation_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: false
    });
    await queryInterface.removeConstraint("messages", "fk_messages_reservation_id");
    await queryInterface.changeColumn("messages", "reservation_id", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true
    });
    await queryInterface.addConstraint("messages", {
      fields: ["reservation_id"],
      type: "foreign key",
      name: "fk_messages_reservation_id",
      references: { table: "reservations", field: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL"
    });
    await queryInterface.addIndex("messages", ["conversation_id", "created_at"], {
      name: "messages_conversation_created_idx"
    });
  },

  async down(queryInterface) {
    // Undo is best-effort: reservation_id stays nullable and deleted orphan
    // messages cannot be restored. Restoring reservation_id NOT NULL is not
    // attempted because rows may no longer have a reservation_id.
    await queryInterface.removeIndex("messages", "messages_conversation_created_idx");
    await queryInterface.removeColumn("messages", "costume_id");
    await queryInterface.removeColumn("messages", "conversation_id");
    await queryInterface.dropTable("conversation_reads");
    await queryInterface.dropTable("conversations");
  }
};
