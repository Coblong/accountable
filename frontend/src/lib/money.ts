// Money is whole pence everywhere. Pounds typed into a form are parsed as text, never as a float.

const grouped = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });

/** £12,500, or £12,500.50 when there are pence. */
export function formatMoney(pence: number): string {
  const pounds = Math.floor(pence / 100);
  const rest = pence % 100;
  const whole = `£${grouped.format(pounds)}`;
  return rest ? `${whole}.${String(rest).padStart(2, "0")}` : whole;
}

/** £148.2k or £1.2m for large figures; small values in whole pounds. */
export function formatMoneyShort(pence: number): string {
  if (pence < 100_000) return formatMoney(Math.round(pence / 100) * 100);
  const tenthsOfK = Math.round(pence / 10_000);
  if (tenthsOfK < 10_000) return `£${trimTenths(tenthsOfK)}k`;
  return `£${trimTenths(Math.round(pence / 10_000_000))}m`;
}

function trimTenths(tenths: number): string {
  const whole = Math.floor(tenths / 10);
  const tenth = tenths % 10;
  return tenth ? `${whole}.${tenth}` : String(whole);
}

const PLAIN = /^\d+(\.\d{1,2})?$/;
const WITH_COMMAS = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;

/** "12,500" -> 1250000. Null when the text isn't an amount of money of £0 or more. */
export function parsePoundsToPence(text: string): number | null {
  const value = text.trim().replace(/^£\s*/, "");
  if (!PLAIN.test(value) && !WITH_COMMAS.test(value)) return null;
  const [whole, fraction = ""] = value.replace(/,/g, "").split(".");
  return Number(`${whole}${fraction.padEnd(2, "0")}`);
}

/** The text a pounds field starts with: "12500" or "12500.50". */
export function penceToPoundsInput(pence: number): string {
  const pounds = Math.floor(pence / 100);
  const rest = pence % 100;
  return rest ? `${pounds}.${String(rest).padStart(2, "0")}` : String(pounds);
}
