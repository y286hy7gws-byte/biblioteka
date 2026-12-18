"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { paymentProvider } from "@/lib/payment-provider";

export async function issueRefund(formData: FormData) {
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  const admin = await currentUser();
  if (!isAdmin(admin)) throw new Error(kk ? "Қолжетімділік тыйылған" : "Доступ запрещён");
  const input = z
    .object({ studyPlanId: z.string().min(1) })
    .safeParse({ studyPlanId: formData.get("studyPlanId") });
  if (!input.success) return;
  const db = getDb();
  const refund = await db.refundRequest.findUnique({
    where: { studyPlanId: input.data.studyPlanId },
    include: {
      user: {
        include: {
          payments: { where: { status: "PAID" }, orderBy: { createdAt: "desc" }, take: 1 },
        },
      },
    },
  });
  if (!refund || refund.status !== "PENDING") return;
  const payment = refund.user.payments[0];
  if (payment) await paymentProvider().refund(payment.id);
  await db.refundRequest.update({
    where: { id: refund.id },
    data: {
      status: "APPROVED",
      resolvedAt: new Date(),
      note: payment
        ? kk
          ? "Қайтарым төлем провайдері арқылы рәсімделді"
          : "Возврат оформлен через платёжный провайдер"
        : kk
          ? "Мақұлданды; төлем табылмады"
          : "Одобрено; платёж не найден",
    },
  });
  revalidatePath("/admin");
  revalidatePath("/plan");
}
