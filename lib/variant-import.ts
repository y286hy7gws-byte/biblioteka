import { isRecord, mandatorySubjects, profileSubjects, type Language, type Option } from "./test";
import { scoreQuestion } from "./scoring";

export class ImportError extends Error {}

const profileCodes = new Set<string>(profileSubjects.map(({ code }) => code));

function text(lang: Language) {
  return lang === "kk"
    ? {
        badField: (label: string) => `«${label}» өрісі дұрыс емес.`,
        json: "JSON синтаксисін тексеріңіз.",
        range: "1–400 сұрақтан тұратын массив қойыңыз.",
        object: (position: number) => `Сұрақ ${position}: объект күтіледі.`,
        subject: (position: number) => `Сұрақ ${position}: пән коды белгісіз.`,
        fields: (position: number) =>
          `Сұрақ ${position}: түрін, мәтіндерін, нұсқа идентификаторларын және жауап кілтін тексеріңіз.`,
        key: (position: number) =>
          `Сұрақ ${position}: SINGLE үшін бір дұрыс нұсқа, MULTIPLE үшін екі-үш нұсқа болуы керек.`,
        groupKey: (position: number) => `Сұрақ ${position}: дұрыс group.key көрсетіңіз.`,
        context: (position: number) =>
          `Сұрақ ${position}: екі тілде де контекст немесе HTTPS сурет сілтемесін қосыңыз.`,
        groupMismatch: (position: number) =>
          `Сұрақ ${position}: топ мазмұны сол кілтпен келген алдыңғы тапсырмадан өзгеше.`,
        explanationLabel: (position: number) => `түсіндірме (сұрақ ${position})`,
        variantSubjects:
          "Нұсқаны іске қосу үшін үш міндетті және кемінде екі бейіндік пән бойынша сұрақтар қажет.",
      }
    : {
        badField: (label: string) => `Некорректное поле ${label}.`,
        json: "Проверьте синтаксис JSON.",
        range: "Вставьте массив из 1–400 вопросов.",
        object: (position: number) => `Вопрос ${position}: ожидается объект.`,
        subject: (position: number) => `Вопрос ${position}: неизвестный код предмета.`,
        fields: (position: number) =>
          `Вопрос ${position}: проверьте тип, тексты, идентификаторы вариантов и ключ ответов.`,
        key: (position: number) =>
          `Вопрос ${position}: ключ должен содержать один верный вариант для SINGLE или два-три для MULTIPLE.`,
        groupKey: (position: number) => `Вопрос ${position}: укажите корректный group.key.`,
        context: (position: number) =>
          `Вопрос ${position}: добавьте контекст на обоих языках или HTTPS-ссылку на изображение.`,
        groupMismatch: (position: number) =>
          `Вопрос ${position}: содержимое группы отличается от предыдущего задания с тем же ключом.`,
        explanationLabel: (position: number) => `вопрос ${position}`,
        variantSubjects:
          "Для запуска варианта нужны вопросы по трём обязательным и хотя бы двум профильным предметам.",
      };
}

function requiredText(value: unknown, max: number) {
  return typeof value === "string" && value.trim() && value.length <= max ? value.trim() : null;
}

function optionalText(
  value: unknown,
  label: string,
  max: number,
  t: ReturnType<typeof text>,
) {
  if (value === undefined || value === null) return null;
  const result = requiredText(value, max);
  if (!result) throw new ImportError(t.badField(label));
  return result;
}

function parseOptions(value: unknown): Option[] | null {
  if (!Array.isArray(value) || value.length < 2 || value.length > 8) return null;
  const parsed: Option[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== "string" || !/^[a-zA-Z0-9_-]{1,32}$/.test(item.id))
      return null;
    const label = requiredText(item.text, 2000);
    if (!label || parsed.some(({ id }) => id === item.id)) return null;
    parsed.push({ id: item.id, text: label });
  }
  return parsed;
}

export function parseVariantImport(raw: string, lang: Language = "ru") {
  const t = text(lang);
  let entries: unknown;
  try {
    entries = JSON.parse(raw);
  } catch {
    throw new ImportError(t.json);
  }
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 400) {
    throw new ImportError(t.range);
  }

  const orders = new Map<string, number>();
  const groups = new Map<
    string,
    { contextTextRu: string | null; contextTextKk: string | null; imageUrl: string | null }
  >();
  const questions = entries.map((entry: unknown, index) => {
    const position = index + 1;
    if (!isRecord(entry)) throw new ImportError(t.object(position));
    const { subjectCode, type, correctOptionIds } = entry;
    const textRu = requiredText(entry.textRu, 8000);
    const textKk = requiredText(entry.textKk, 8000);
    const optionsRu = parseOptions(entry.optionsRu);
    const optionsKk = parseOptions(entry.optionsKk);
    if (
      typeof subjectCode !== "string" ||
      (!mandatorySubjects.includes(subjectCode as (typeof mandatorySubjects)[number]) &&
        !profileCodes.has(subjectCode))
    ) {
      throw new ImportError(t.subject(position));
    }
    if (
      (type !== "SINGLE" && type !== "MULTIPLE") ||
      !textRu ||
      !textKk ||
      !optionsRu ||
      !optionsKk ||
      optionsRu.length !== optionsKk.length ||
      optionsRu.some(({ id }) => !optionsKk.some((option) => option.id === id)) ||
      !Array.isArray(correctOptionIds) ||
      !correctOptionIds.every((id) => typeof id === "string")
    ) {
      throw new ImportError(t.fields(position));
    }
    try {
      scoreQuestion(
        { id: String(position), type, options: optionsRu, text: textRu, context: null },
        correctOptionIds,
        [],
      );
    } catch {
      throw new ImportError(t.key(position));
    }

    const orderNum = (orders.get(subjectCode) ?? 0) + 1;
    orders.set(subjectCode, orderNum);
    let groupKey: string | null = null;
    const rawGroup = entry.group;
    if (rawGroup !== undefined) {
      if (
        !isRecord(rawGroup) ||
        typeof rawGroup.key !== "string" ||
        !/^[a-zA-Z0-9_-]{1,64}$/.test(rawGroup.key)
      ) {
        throw new ImportError(t.groupKey(position));
      }
      groupKey = `${subjectCode}:${rawGroup.key}`;
      const hasContent = ["contextTextRu", "contextTextKk", "imageUrl"].some(
        (key) => key in rawGroup,
      );
      const previous = groups.get(groupKey);
      if (!previous || hasContent) {
        const contextTextRu = optionalText(rawGroup.contextTextRu, "group.contextTextRu", 12_000, t);
        const contextTextKk = optionalText(rawGroup.contextTextKk, "group.contextTextKk", 12_000, t);
        const imageUrl = optionalText(rawGroup.imageUrl, "group.imageUrl", 2048, t);
        if (
          !!contextTextRu !== !!contextTextKk ||
          (!contextTextRu && !imageUrl) ||
          (imageUrl && (!URL.canParse(imageUrl) || new URL(imageUrl).protocol !== "https:"))
        ) {
          throw new ImportError(t.context(position));
        }
        const group = { contextTextRu, contextTextKk, imageUrl };
        if (previous && JSON.stringify(previous) !== JSON.stringify(group)) {
          throw new ImportError(t.groupMismatch(position));
        }
        groups.set(groupKey, group);
      }
    }
    return {
      subjectCode,
      groupKey,
      orderNum,
      type,
      textRu,
      textKk,
      optionsRu,
      optionsKk,
      correctOptionIds: correctOptionIds as string[],
      explanationRu: optionalText(
        entry.explanationRu,
        `explanationRu (${t.explanationLabel(position)})`,
        12_000,
        t,
      ),
      explanationKk: optionalText(
        entry.explanationKk,
        `explanationKk (${t.explanationLabel(position)})`,
        12_000,
        t,
      ),
    };
  });

  const codes = [...orders.keys()];
  if (
    mandatorySubjects.some((code) => !orders.has(code)) ||
    codes.filter((code) => profileCodes.has(code)).length < 2
  ) {
    throw new ImportError(t.variantSubjects);
  }

  return { questions, codes, groups };
}
