const formatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 25000 → "₹250"; 74950 → "₹749.50". Amounts are always integer paise. */
export function formatPaise(paise: number): string {
  if (!Number.isInteger(paise)) throw new Error("Amounts must be integer paise.");
  return formatter.format(paise / 100);
}
