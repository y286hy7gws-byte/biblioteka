"use client";

import { useState } from "react";
import { profileSubjects, type Language } from "@/lib/test";

export default function VariantStart({ id, codes, lang }: { id: string; codes: string[]; lang: Language }) {
  const profiles = profileSubjects.filter(({ code }) => codes.includes(code));
  const [first, setFirst] = useState<string>(profiles[0].code);
  const [second, setSecond] = useState<string>(profiles[1].code);
  const kk = lang === "kk";

  return (
    <form action={`/test/${id}`} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="lang" value={lang} />
      {([
        ["p1", kk ? "Бірінші бейіндік пән" : "Первый профильный", first, second, setFirst],
        ["p2", kk ? "Екінші бейіндік пән" : "Второй профильный", second, first, setSecond],
      ] as const).map(([name, label, selected, other, update]) => (
        <label key={name} className="grid gap-1 text-xs font-semibold text-slate-600">
          {label}
          <select className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900" name={name} value={selected} onChange={(event) => update(event.target.value)}>
            {profiles.map((profile) => <option key={profile.code} value={profile.code} disabled={profile.code === other}>{profile[lang]}</option>)}
          </select>
        </label>
      ))}
      <button className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-sm font-bold text-white">{kk ? "Бастау" : "Начать"}</button>
    </form>
  );
}
