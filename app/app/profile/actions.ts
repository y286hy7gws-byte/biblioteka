"use server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
export async function saveGoal(data: FormData) {
  const user = await currentUser();
  const goal = Number(data.get("goalScore"));
  if (!user || !Number.isInteger(goal) || goal < 1 || goal > 140) return;
  await getDb().user.update({ where: { id: user.id }, data: { goalScore: goal } });
  revalidatePath("/app");
}
