"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw, Send, Sparkles, XCircle } from "lucide-react";
import PlatformShell from "@/components/platform-shell";

const subjects = ["Математика", "Физика", "История Казахстана", "Мат. грамотность"];
const options = [
  { id: "A", text: "x = 3" },
  { id: "B", text: "x = −1 и x = 5" },
  { id: "C", text: "x = 5" },
  { id: "D", text: "x = 7" },
];

export default function PracticePage() {
  const [subject, setSubject] = useState(subjects[0]);
  const [mode, setMode] = useState<"topics" | "mistakes">("topics");
  const [selected, setSelected] = useState("B");
  const [checked, setChecked] = useState(true);
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");

  return (
    <PlatformShell titleRu="Тренажёр и ошибки" titleKk="Жаттығу және қателер" subtitleRu="Короткая практика по темам и вопросам из пробников" subtitleKk="Тақырыптар мен сынақ сұрақтарына арналған қысқа жаттығу">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {(["topics", "mistakes"] as const).map((item) => <button key={item} onClick={() => setMode(item)} className={`min-h-11 rounded-xl px-4 text-sm font-semibold ${mode === item ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{item === "topics" ? "Тренировка по темам" : "Мои ошибки"}</button>)}
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">{subjects.map((item) => <button key={item} onClick={() => setSubject(item)} className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${subject === item ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>{item}</button>)}</div>
          <article className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
            <div className="flex items-center justify-between"><span className="text-sm font-semibold text-slate-500">Задание 4 из 15 · Логарифмы</span><button onClick={() => { setSelected(""); setChecked(false); }} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-slate-500 hover:bg-slate-50"><RotateCcw size={16}/> Сбросить</button></div>
            <h2 className="mt-6 text-xl font-bold leading-8 text-slate-950 sm:text-2xl">Решите уравнение: log₂(x − 3) + log₂(x − 1) = 3</h2>
            <div className="mt-6 space-y-3">{options.map((option) => <button key={option.id} onClick={() => { setSelected(option.id); setChecked(false); }} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border p-4 text-left text-sm font-medium ${selected === option.id ? option.id === "C" && checked ? "border-emerald-300 bg-emerald-50" : "border-indigo-300 bg-indigo-50" : checked && option.id === "C" ? "border-emerald-300 bg-emerald-50" : "border-slate-200 hover:border-indigo-200"}`}><span className="grid size-8 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">{option.id}</span>{option.text}{checked && option.id === "C" && <CheckCircle2 className="ml-auto text-emerald-600" size={19}/ >}{checked && selected === option.id && option.id !== "C" && <XCircle className="ml-auto text-rose-600" size={19}/>}</button>)}</div>
            {checked && <div className="mt-5 rounded-2xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-950"><p className="font-bold">Правильный ответ: C — x = 5</p><p className="mt-2">1. Область допустимых значений: x &gt; 3. 2. Объединяем логарифмы: log₂((x − 3)(x − 1)) = 3. 3. Получаем x² − 4x − 5 = 0, корни 5 и −1. 4. Корень −1 не входит в ОДЗ, поэтому ответ x = 5.</p></div>}
            <div className="mt-6 flex flex-wrap gap-3"><button onClick={() => setChecked(true)} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">Проверить ответ <ArrowRight size={17}/></button><button onClick={() => setSelected("")} className="min-h-12 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700">Пропустить</button></div>
          </article>
        </section>
        <aside className="h-fit rounded-3xl border border-indigo-100 bg-white p-5 sm:p-6"><span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><Sparkles size={20}/></span><h2 className="mt-4 text-lg font-bold">ИИ-наставник</h2><p className="mt-2 text-sm leading-6 text-slate-600">Задай вопрос по решению — наставник поможет разобраться в шаге.</p><form onSubmit={(event) => { event.preventDefault(); setReply("Сначала проверь область допустимых значений: оба аргумента логарифмов должны быть положительными. Поэтому x − 3 > 0, то есть x > 3. После решения уравнения оставь только корни, подходящие под это условие."); }} className="mt-4"><textarea value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Почему x = −1 не подходит?" className="min-h-24 w-full resize-y rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-indigo-400"/><button className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-bold text-white"><Send size={16}/> Спросить наставника</button></form>{reply && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{reply}</p>}</aside>
      </div>
    </PlatformShell>
  );
}
