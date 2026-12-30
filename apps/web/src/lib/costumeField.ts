/** Flat colour a cut-out stands on. Steady per costume, so a card never changes colour. */
const FIELDS = ["bg-brand-gold", "bg-brand-coral", "bg-brand-coral-soft", "bg-brand-field-ink"] as const;

export function costumeField(costumeId: number): (typeof FIELDS)[number] {
  return FIELDS[Math.abs(costumeId) % FIELDS.length];
}
