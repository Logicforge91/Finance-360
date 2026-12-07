const MAX_SAFE_PAISA = BigInt(Number.MAX_SAFE_INTEGER);

export function parseAmountToPaise(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null;
    const paise = Math.round(value * 100);
    return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
  }

  if (typeof value !== "string" || !/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;
  const [rupees, fraction = ""] = value.trim().split(".");
  const paise = BigInt(rupees) * 100n + BigInt((fraction + "00").slice(0, 2));
  return paise > 0n && paise <= MAX_SAFE_PAISA ? Number(paise) : null;
}

export function amountFromPaise(paise) {
  return (paise / 100).toFixed(2);
}
