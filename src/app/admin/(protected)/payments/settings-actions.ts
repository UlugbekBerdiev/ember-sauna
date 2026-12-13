"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-session";
import { updateDepositPercent, updatePaymentMode, type PaymentModeValue } from "@/lib/payment-settings";

export async function updateDepositPercentAction(formData: FormData) {
  await requireAdmin();
  const percent = Number(formData.get("depositPercent"));
  await updateDepositPercent(percent);
  revalidatePath("/admin/payments");
  revalidatePath("/book/payment");
}

export async function updatePaymentModeAction(formData: FormData) {
  await requireAdmin();
  const mode = String(formData.get("paymentMode") ?? "test") as PaymentModeValue;
  // Live mode is configurable for ops readiness, but this project must not activate live charges
  // without Ulugbek's explicit approval and live webhook setup.
  await updatePaymentMode(mode === "live" ? "live" : "test");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
}
