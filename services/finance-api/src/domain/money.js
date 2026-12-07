const MAX_SAFE_PAISA = BigInt(Number.MAX_SAFE_INTEGER);

function parseDecimalToPaise(value, allowZero) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) return null;
    const paise = Math.round(value * 100);
    return Number.isSafeInteger(paise) && (allowZero ? paise >= 0 : paise > 0) ? paise : null;
  }

  if (typeof value !== "string" || !/^\d+(\.\d{1,2})?$/.test(value.trim())) return null;
  const [rupees, fraction = ""] = value.trim().split(".");
  const paise = BigInt(rupees) * 100n + BigInt((fraction + "00").slice(0, 2));
  return paise <= MAX_SAFE_PAISA && (allowZero ? paise >= 0n : paise > 0n) ? Number(paise) : null;
}

export function parseAmountToPaise(value) {
  return parseDecimalToPaise(value, false);
}

export function parseNonNegativeAmountToPaise(value) {
  return parseDecimalToPaise(value, true);
}

export function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function amountFromPaise(paise) {
  return (paise / 100).toFixed(2);
}
