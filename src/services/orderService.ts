import { OrderItem } from "@/types/catalog";

export interface SubmitOrderPayload {
  shopName: string;
  email: string;
  phone: string;
  city: string;
  notes?: string;
  items: OrderItem[];
}

export async function submitOrder(
  payload: SubmitOrderPayload
): Promise<{ ok: boolean; message: string; emailSent: boolean }> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    message?: string;
    emailSent?: boolean;
    error?: string;
  };

  if (!res.ok || !data.ok) {
    throw new Error(data.error || "Failed to submit order to dispatch.");
  }

  return {
    ok: true,
    message: data.message || "Order Confirmed",
    emailSent: Boolean(data.emailSent),
  };
}
