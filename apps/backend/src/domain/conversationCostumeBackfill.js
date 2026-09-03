"use strict";

/**
 * Decide whether a conversation's message costume_id tags unambiguously
 * identify one costume for backfill. Null (untagged) values are ignored.
 *
 * @param {Array<number | null | undefined>} costumeIds
 * @returns {number | null}
 */
function resolveConversationCostumeBackfill(costumeIds) {
  const distinct = new Set();
  for (const id of costumeIds) {
    if (id == null) continue;
    distinct.add(id);
  }
  if (distinct.size !== 1) return null;
  const [costumeId] = distinct;
  return costumeId;
}

module.exports = { resolveConversationCostumeBackfill };
