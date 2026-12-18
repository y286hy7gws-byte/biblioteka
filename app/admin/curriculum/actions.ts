"use server";

import { revalidatePath } from "next/cache";
import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";

export async function createCurriculumSource(form: FormData) {
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  if (!isAdmin(await currentUser())) throw new Error("Forbidden");
  const title = String(form.get("title") ?? "").trim(),
    publisher = String(form.get("publisher") ?? "").trim(),
    version = String(form.get("version") ?? "").trim(),
    license = String(form.get("license") ?? "").trim(),
    url = String(form.get("url") ?? "").trim(),
    sourceText = String(form.get("sourceText") ?? "").trim();
  if (
    !title ||
    !publisher ||
    !version ||
    !license ||
    sourceText.length < 50 ||
    sourceText.length > 100_000 ||
    (url && !URL.canParse(url))
  )
    throw new Error(
      kk
        ? "Дереккөздің нақты деректемелері, лицензиясы және 50-ден 100 000 таңбаға дейінгі рұқсат етілген үзінді қажет."
        : "Нужны точные реквизиты источника, лицензия и разрешённый фрагмент от 50 до 100 000 символов.",
    );
  const verified = String(form.get("verified") ?? "") === "yes";
  await getDb().curriculumSource.create({
    data: {
      title,
      publisher,
      version,
      license,
      url: url || null,
      sourceText,
      verifiedAt: verified ? new Date() : null,
    },
  });
  revalidatePath("/admin/curriculum");
  revalidatePath("/admin/generation");
}

export async function createCurriculumTopic(form: FormData) {
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  if (!isAdmin(await currentUser())) throw new Error("Forbidden");
  const subjectId = String(form.get("subjectId") ?? ""),
    sourceId = String(form.get("sourceId") ?? ""),
    parentId = String(form.get("parentId") ?? "");
  const titleRu = String(form.get("titleRu") ?? "").trim(),
    titleKk = String(form.get("titleKk") ?? "").trim(),
    externalCode = String(form.get("externalCode") ?? "").trim();
  const competencies = String(form.get("competencies") ?? "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  if (!titleRu || !titleKk || competencies.length > 30 || competencies.some((x) => x.length > 300))
    throw new Error(
      kk
        ? "Көрсетілген дереккөздегі тақырыптың нақты атауы мен құзыреттерін қосыңыз."
        : "Добавьте точные названия темы и компетенции из указанного источника.",
    );
  const isVerified = String(form.get("verified") ?? "") === "yes";
  await getDb().curriculumTopic.create({
    data: {
      subjectId,
      sourceId,
      parentId: parentId || null,
      titleRu,
      titleKk,
      externalCode: externalCode || null,
      competencies,
      isVerified,
    },
  });
  revalidatePath("/admin/curriculum");
  revalidatePath("/admin/generation");
}
