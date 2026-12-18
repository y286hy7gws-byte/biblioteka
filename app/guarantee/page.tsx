import Link from "next/link";
import LanguageSwitcher from "@/components/language-switcher";
import { resolveLanguage } from "@/lib/i18n-server";
import type { Metadata } from "next";

type Props = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

export const instant = false;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  return { title: lang === "kk" ? "Нәтиже кепілдігі · Qadam" : "Гарантия результата · Qadam" };
}

export default async function GuaranteePage({ searchParams }: Props) {
  const query = await searchParams;
  const lang = await resolveLanguage(query.lang);
  const kk = lang === "kk";
  return (
    <main lang={lang} className="mx-auto max-w-3xl px-5 py-16">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/?lang=${lang}`} className="text-sm font-semibold text-indigo-700 hover:underline">
          ← {kk ? "Басты бетке" : "На главную"}
        </Link>
        <LanguageSwitcher lang={lang} size="sm" />
      </div>
      <h1 className="mt-5 text-4xl font-black tracking-tight">
        {kk ? "Qadam кепілдігі" : "Гарантия Qadam"}
      </h1>
      <p className="mt-4 text-lg leading-8 text-slate-600">
        {kk
          ? "Біз жеке жоспар бойынша дайындалуға көмектесеміз және екі сынақ тест арасындағы прогресті тіркейміз."
          : "Мы помогаем готовиться по персональному плану и фиксируем прогресс между двумя пробными тестами."}
      </p>
      <section className="mt-8 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-6">
        <h2 className="text-xl font-bold">
          {kk ? "Қайтарымды қашан сұратуға болады" : "Когда можно запросить возврат"}
        </h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-slate-700">
          <li>
            {kk
              ? "Сіз бастапқы және қорытынды сынақ тесттерді тапсырдыңыз."
              : "Вы сдали стартовый и итоговый пробные тесты."}
          </li>
          <li>
            {kk
              ? "Жеке 30 күндік жоспардың тапсырмаларының кемінде 80%-ын орындадыңыз."
              : "Вы выполнили не менее 80% задач персонального 30-дневного плана."}
          </li>
          <li>
            {kk
              ? "Сұраныс қорытынды сынақ тесттен кейін 7 күн ішінде жіберілді."
              : "Запрос отправлен в течение 7 дней после итогового пробного теста."}
          </li>
        </ul>
      </section>
      <p className="mt-6 rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-900">
        {kk
          ? "Осы шарттар орындалса, Qadam «Грантқа дейінгі спринт» тарифінің құнын қайтарады."
          : "При выполнении этих условий Qadam оформит возврат стоимости тарифа «Спринт до гранта»."}
      </p>
      <p className="mt-6 text-sm leading-6 text-slate-500">
        {kk
          ? "Сұранысты Qadam командасы қарайды. Шарттар төленген дайындыққа қолданылады; өтініш мәртебесі жеке кабинетте көрсетіледі."
          : "Запрос рассматривается командой Qadam. Условия применяются к оплаченной подготовке; статус обращения будет доступен в аккаунте."}
      </p>
      <Link
        href={`/account?lang=${lang}`}
        className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-indigo-600 px-5 font-bold text-white hover:bg-indigo-700"
      >
        {kk ? "Жеке кабинетке өту" : "Перейти в аккаунт"}
      </Link>
    </main>
  );
}
