"use client";

import { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import PlatformShell from "@/components/platform-shell";

const notes = [
  { title: "Логарифмы и ОДЗ", subject: "Математика", summary: "Свойства логарифмов, область допустимых значений и проверка посторонних корней.", tag: "Алгебра" },
  { title: "Закон Фарадея", subject: "Физика", summary: "ЭДС индукции зависит от скорости изменения магнитного потока через контур.", tag: "Электромагнетизм" },
  { title: "Казахское ханство", subject: "История Казахстана", summary: "Образование ханства, Керей и Жанибек, ключевые даты и события.", tag: "История" },
  { title: "Проценты и пропорции", subject: "Мат. грамотность", summary: "Как находить долю, процентное изменение и неизвестную величину пропорции.", tag: "Практика" },
];

export default function NotesPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => notes.filter((note) => `${note.title} ${note.subject} ${note.summary}`.toLowerCase().includes(query.toLowerCase())), [query]);
  return <PlatformShell titleRu="Конспекты" titleKk="Конспектілер" subtitleRu="Короткие заметки по ключевым темам ЕНТ" subtitleKk="ҰБТ-ның негізгі тақырыптары бойынша қысқаша жазбалар">
    <div className="relative max-w-xl"><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Найти тему или предмет" className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-indigo-400"/></div>
    <div className="mt-5 grid gap-4 md:grid-cols-2">{filtered.map((note)=><article key={note.title} className="rounded-3xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"><span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><BookOpen size={19}/></span><div className="mt-4 flex flex-wrap items-center gap-2"><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{note.subject}</span><span className="text-xs font-medium text-slate-500">{note.tag}</span></div><h2 className="mt-3 text-lg font-bold">{note.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{note.summary}</p></article>)}</div>
    {!filtered.length&&<p className="mt-8 text-sm text-slate-500">По этому запросу конспектов нет.</p>}
  </PlatformShell>;
}
