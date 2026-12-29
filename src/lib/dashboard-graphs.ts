/** Calendar days use Nepal time; cancelled orders are not included in order value. */
export function recentOrderValues(orders: { createdAt: string; total: number; status: string }[], now: Date) {
  const dayKey = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getTime() - (6 - index) * 86400000);
    const key = dayKey(date);
    return {
      label: new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", day: "numeric", month: "short" }).format(date),
      value: orders.filter(order => order.status !== "cancelled" && dayKey(new Date(order.createdAt)) === key).reduce((total, order) => total + order.total, 0),
    };
  });
}