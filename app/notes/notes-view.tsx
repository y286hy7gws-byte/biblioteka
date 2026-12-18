"use client";

import { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import PlatformShell from "@/components/platform-shell";
import type { Language } from "@/lib/i18n";

const notes = [
  {
    titleRu: "Логарифмы и ОДЗ",
    titleKk: "Логарифмдер және МДА",
    subjectRu: "Математика",
    subjectKk: "Математика",
    summaryRu:
      "Свойства логарифмов, область допустимых значений и проверка посторонних корней.",
    summaryKk:
      "Логарифмдердің қасиеттері, мүмкін болатын мәндер облысы және бөгде түбірлерді тексеру.",
    tagRu: "Алгебра",
    tagKk: "Алгебра",
  },
  {
    titleRu: "Закон Фарадея",
    titleKk: "Фарадей заңы",
    subjectRu: "Физика",
    subjectKk: "Физика",
    summaryRu:
      "ЭДС индукции зависит от скорости изменения магнитного потока через контур.",
    summaryKk:
      "Индукция ЭҚК контур арқылы өтетін магниттік ағынның өзгеру жылдамдығына байланысты.",
    tagRu: "Электромагнетизм",
    tagKk: "Электромагнетизм",
  },
  {
    titleRu: "Казахское ханство",
    titleKk: "Қазақ хандығы",
    subjectRu: "История Казахстана",
    subjectKk: "Қазақстан тарихы",
    summaryRu: "Образование ханства, Керей и Жанибек, ключевые даты и события.",
    summaryKk: "Хандықтың құрылуы, Керей мен Жәнібек, маңызды күндер мен оқиғалар.",
    tagRu: "История",
    tagKk: "Тарих",
  },
  {
    titleRu: "Проценты и пропорции",
    titleKk: "Пайыздар мен пропорциялар",
    subjectRu: "Мат. грамотность",
    subjectKk: "Мат. сауаттылық",
    summaryRu:
      "Как находить долю, процентное изменение и неизвестную величину пропорции.",
    summaryKk:
      "Үлесті, пайыздық өзгерісті және пропорцияның белгісіз шамасын қалай табуға болады.",
    tagRu: "Практика",
    tagKk: "Жаттығу",
  },
];

const copy = {
  ru: {
    placeholder: "Найти тему или предмет",
    empty: "По этому запросу конспектов нет.",
  },
  kk: {
    placeholder: "Тақырып немесе пән іздеу",
    empty: "Бұл сұраныс бойынша конспектілер жоқ.",
  },
};

function noteText(note: (typeof notes)[number], lang: Language) {
  return lang === "kk"
    ? {
        title: note.titleKk,
        subject: note.subjectKk,
        summary: note.summaryKk,
        tag: note.tagKk,
      }
    : {
        title: note.titleRu,
        subject: note.subjectRu,
        summary: note.summaryRu,
        tag: note.tagRu,
      };
}

export default function NotesView({ initialLang }: { initialLang: Language }) {
  const lang = initialLang;
  const t = copy[lang];
  const [query, setQuery] = useState("");
  const localized = notes.map((note) => noteText(note, lang));
  const filtered = useMemo(
    () =>
      localized.filter((note) =>
        `${note.title} ${note.subject} ${note.summary}`.toLowerCase().includes(query.toLowerCase()),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query, lang],
  );
  return (
    <PlatformShell
      titleRu="Конспекты"
      titleKk="Конспектілер"
      subtitleRu="Короткие заметки по ключевым темам ЕНТ"
      subtitleKk="ҰБТ-ның негізгі тақырыптары бойынша қысқаша жазбалар"
      initialLang={initialLang}
    >
      <div className="relative max-w-xl">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.placeholder}
          className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-indigo-400"
        />
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {filtered.map((note) => (
          <article
            key={note.title}
            className="rounded-3xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
              <BookOpen size={19} />
            </span>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                {note.subject}
              </span>
              <span className="text-xs font-medium text-slate-500">{note.tag}</span>
            </div>
            <h2 className="mt-3 text-lg font-bold">{note.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{note.summary}</p>
          </article>
        ))}
      </div>
      {!filtered.length && <p className="mt-8 text-sm text-slate-500">{t.empty}</p>}
    </PlatformShell>
  );
}
