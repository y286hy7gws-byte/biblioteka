"use server";

import { currentUser, isAdmin } from "@/lib/account";
import { getDb } from "@/lib/db";
import { resolveLanguage } from "@/lib/i18n-server";
import { ImportError, parseVariantImport } from "@/lib/variant-import";

export type ImportState = { error: string } | { id: string; count: number } | null;

export async function importVariant(_state: ImportState, form: FormData): Promise<ImportState> {
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  try {
    if (!isAdmin(await currentUser()))
      return { error: kk ? "Импорттауға құқық жеткіліксіз." : "Недостаточно прав для импорта." };
    const titleRu = form.get("titleRu");
    const titleKk = form.get("titleKk");
    const access = form.get("access");
    const json = form.get("questions");
    if (
      typeof titleRu !== "string" ||
      typeof titleKk !== "string" ||
      !titleRu.trim() ||
      !titleKk.trim() ||
      titleRu.length > 160 ||
      titleKk.length > 160 ||
      (access !== "free" && access !== "paid") ||
      typeof json !== "string" ||
      Buffer.byteLength(json) > 512_000
    )
      return {
        error: kk
          ? "Атауларды, қолжетімділік түрін және JSON өлшемін (512 КБ-қа дейін) тексеріңіз."
          : "Проверьте названия, тип доступа и размер JSON (до 512 КБ).",
      };

    const { questions, codes, groups } = parseVariantImport(json, lang);
    const id = await getDb().$transaction(async (tx) => {
      const subjects = await tx.subject.findMany({
        where: { code: { in: codes } },
        select: { id: true, code: true },
      });
      const byCode = new Map(subjects.map((subject) => [subject.code, subject.id]));
      const missing = codes.filter((code) => !byCode.has(code));
      if (missing.length)
        throw new ImportError(
          kk
            ? `Дерекқорда мына пәндер жоқ: ${missing.join(", ")}. Алдымен сидті орындаңыз.`
            : `В БД нет предметов: ${missing.join(", ")}. Сначала выполните сид.`,
        );

      const variant = await tx.variant.create({
        data: { titleRu: titleRu.trim(), titleKk: titleKk.trim(), isFree: access === "free" },
        select: { id: true },
      });
      const groupIds = new Map<string, string>();
      for (const [key, data] of groups) {
        const group = await tx.questionGroup.create({ data, select: { id: true } });
        groupIds.set(key, group.id);
      }
      await tx.question.createMany({
        data: questions.map(({ subjectCode, groupKey, ...question }) => {
          const subjectId = byCode.get(subjectCode);
          if (!subjectId)
            throw new ImportError(
              kk ? `Дерекқорда ${subjectCode} пәні жоқ.` : `В БД нет предмета ${subjectCode}.`,
            );
          return {
            ...question,
            subjectId,
            variantId: variant.id,
            groupId: groupKey ? groupIds.get(groupKey) : null,
          };
        }),
      });
      return variant.id;
    });
    return { id, count: questions.length };
  } catch (error) {
    if (error instanceof ImportError) return { error: error.message };
    console.error("Variant import failed", error);
    return {
      error: kk
        ? "Импорт орындалмады. Өзгерістер сақталмады."
        : "Импорт не удался. Изменения не сохранены.",
    };
  }
}
