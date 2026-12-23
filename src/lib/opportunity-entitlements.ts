export interface BasketPayment {
  purpose: "basket_monthly" | "basket_yearly";
  status: "succeeded" | "failed" | "refunded";
  created_at: string;
}

function addCalendarMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

export function hasActiveBasketSubscription(
  payments: BasketPayment[],
  now = new Date(),
): boolean {
  return payments.some((payment) => {
    if (payment.status !== "succeeded") return false;

    const paidAt = new Date(payment.created_at);
    if (!Number.isFinite(paidAt.getTime()) || paidAt > now) return false;

    const expiresAt = addCalendarMonths(
      paidAt,
      payment.purpose === "basket_monthly" ? 1 : 12,
    );
    return now < expiresAt;
  });
}
