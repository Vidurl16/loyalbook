/** The last nine digits of a South African number, so "082 123 4567" and "+27 82 123 4567" match. */
export function phoneKey(phone: string | null | undefined) {
  const digits = (phone ?? "").replace(/\D/g, "");
  return digits.length >= 9 ? digits.slice(-9) : null;
}

/**
 * Whether someone signing up with an email that is already on file may take over that account:
 * only a client the salon created (no password, no Google link) and only with the same phone number.
 */
export function canClaimSalonAccount(
  existing: { role: string; passwordHash: string | null; phone: string | null; _count: { accounts: number } },
  phone: unknown
) {
  if (existing.role !== "client" || existing.passwordHash || existing._count.accounts > 0) return false;
  const stored = phoneKey(existing.phone);
  return !!stored && stored === phoneKey(typeof phone === "string" ? phone : null);
}
