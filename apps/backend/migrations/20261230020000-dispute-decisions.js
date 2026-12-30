"use strict";

const DECIDED_BY_FOREIGN_KEY = "disputes_decided_by_foreign_idx";

async function addMissingColumn(queryInterface, table, column, definition) {
  const description = await queryInterface.describeTable(table);
  if (!description[column]) await queryInterface.addColumn(table, column, definition);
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

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // TiDB rejects ADD COLUMN and ADD FOREIGN KEY in one ALTER, so the key comes after its column.
    // A failed run is not recorded, so each step skips work that already landed.
    const money = { type: Sequelize.DECIMAL(10, 2), allowNull: true };
    await addMissingColumn(queryInterface, "disputes", "deposit_to_shop", money);
    await addMissingColumn(queryInterface, "disputes", "rental_refund", money);
    await addMissingColumn(queryInterface, "disputes", "decided_by", {
      type: Sequelize.BIGINT.UNSIGNED,
      allowNull: true
    });
    if (!(await hasForeignKey(queryInterface, "disputes", DECIDED_BY_FOREIGN_KEY))) {
      await queryInterface.addConstraint("disputes", {
        fields: ["decided_by"],
        type: "foreign key",
        name: DECIDED_BY_FOREIGN_KEY,
        references: { table: "users", field: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL"
      });
    }
    await addMissingColumn(queryInterface, "disputes", "decided_at", { type: Sequelize.DATE, allowNull: true });
    await addMissingColumn(queryInterface, "dispute_messages", "is_internal", {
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
