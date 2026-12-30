type Owned = {
  owner?: { name?: string | null; VendorProfile?: { business_name?: string | null } | null } | null;
};

/** The shop's trading name, or the owner's name while it has none. */
export function shopName(costume: Owned | null | undefined): string {
  return costume?.owner?.VendorProfile?.business_name?.trim() || costume?.owner?.name?.trim() || "The shop";
}
