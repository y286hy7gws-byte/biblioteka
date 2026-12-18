import { currentUser } from "@/lib/account";
import { resolveLanguage } from "@/lib/i18n-server";
import { saveGoal } from "./actions";

export default async function Profile() {
  const user = await currentUser();
  if (!user) return null;
  const lang = await resolveLanguage();
  const kk = lang === "kk";
  return (
    <>
      <h1 className="text-3xl font-black">{kk ? "Жеке бет" : "Профиль"}</h1>
      <section className="mt-6 max-w-xl rounded-3xl border border-slate-200 bg-white p-6">
        <p className="font-bold">{user.name}</p>
        <p className="mt-1 text-sm text-slate-500">{user.email}</p>
        <form action={saveGoal} className="mt-6">
          <label className="text-sm font-semibold">
            {kk ? "Мақсат балл" : "Целевой балл"}
            <input
              type="number"
              name="goalScore"
              min="1"
              max="140"
              defaultValue={user.goalScore}
              className="mt-2 block min-h-12 w-full rounded-xl border border-slate-200 px-3"
            />
          </label>
          <button className="mt-4 min-h-11 rounded-xl bg-indigo-700 px-5 font-bold text-white">
            {kk ? "Сақтау" : "Сохранить"}
          </button>
        </form>
      </section>
    </>
  );
}

export const instant = false;
