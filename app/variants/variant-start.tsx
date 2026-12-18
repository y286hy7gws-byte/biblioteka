"use client";
import { useState } from "react";
import { subjectPairName } from "@/lib/i18n";
import type { Language } from "@/lib/test";

type Pair = { code: string; subject1Code: string; subject2Code: string; nameRu: string };

export default function VariantStart({
  id,
  pairs,
  lang,
}: {
  id: string;
  pairs: Pair[];
  lang: Language;
}) {
  const [code, setCode] = useState(pairs[0]?.code ?? "");
  const pair = pairs.find((item) => item.code === code);
  const kk = lang === "kk";
  return (
    <form action={`/test/${id}`} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="lang" value={lang} />
      {pair && (
        <>
          <input type="hidden" name="p1" value={pair.subject1Code} />
          <input type="hidden" name="p2" value={pair.subject2Code} />
        </>
      )}
      <label className="grid gap-1 text-xs font-semibold text-slate-600">
        {kk ? "Бейіндік жұп" : "Профильная пара"}
        <select
          name="pair"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-900"
        >
          {pairs.map((item) => (
            <option key={item.code} value={item.code}>
              {subjectPairName(
                item.code,
                item.subject1Code,
                item.subject2Code,
                lang,
                item.nameRu,
              )}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={!pair}
        className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
      >
        {kk ? "Бастау" : "Начать"}
      </button>
    </form>
  );
}
