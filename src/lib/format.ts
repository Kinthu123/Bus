// Pure display helpers. DATETIMEs arrive as "YYYY-MM-DD HH:MM:SS" Bangkok local strings,
// so we format the string parts directly instead of doing JS timezone math (AGENTS.md rule).

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parts(value: string) {
  const [date, time = "00:00:00"] = value.split(" ");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":");
  return { y, m, d, hh, mm };
}

/** "Tue 1 Dec 2026" */
export function formatDate(value: string): string {
  const { y, m, d } = parts(value);
  const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "08:00" */
export function formatTime(value: string): string {
  const { hh, mm } = parts(value);
  return `${hh}:${mm}`;
}

/** "1 Dec 2026, 08:00" */
export function formatDateTime(value: string): string {
  const { y, m, d, hh, mm } = parts(value);
  return `${d} ${MONTHS[m - 1]} ${y}, ${hh}:${mm}`;
}

/** "฿1,250.00" */
export function formatBaht(amount: number): string {
  return `฿${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export const PAYMENT_LABEL = { cash: "Cash", card: "Card", qr: "QR transfer", online: "Online" } as const;
