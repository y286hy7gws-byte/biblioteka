import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, BookOpen, CircleUserRound, ClipboardList, House, TriangleAlert } from "lucide-react";
import { currentUser } from "@/lib/account";

const nav = [
  ["/app", "Главная", "Басты бет", House],
  ["/app/training", "Тренировка", "Жаттығу", BookOpen],
  ["/app/exams", "Пробники", "Сынақтар", ClipboardList],
  ["/app/mistakes", "Ошибки", "Қателер", TriangleAlert],
  ["/app/progress", "Прогресс", "Прогресс", BarChart3],
  ["/app/profile", "Профиль", "Профиль", CircleUserRound],
] as const;

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();
  if (!user) redirect("/account?returnTo=%2Fapp");
  return <div className="min-h-screen bg-slate-50 pb-20 text-slate-900 lg:grid lg:grid-cols-[230px_1fr] lg:pb-0">
    <aside className="hidden border-r border-slate-200 bg-white p-5 lg:block"><Link href="/" className="text-xl font-black text-indigo-700">Qadam</Link><nav className="mt-8 space-y-1">{nav.map(([href, ru, kk, Icon]) => <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"><Icon size={18}/><span>{ru} · {kk}</span></Link>)}</nav></aside>
    <div className="min-w-0"><header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8"><div className="mx-auto flex max-w-5xl justify-between"><Link href="/" className="font-black text-indigo-700 lg:hidden">Qadam</Link><p className="ml-auto text-sm text-slate-500">{user.name} <span className="hidden sm:inline">· {user.email}</span></p></div></header><main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-9">{children}</main></div>
    <nav aria-label="Навигация кабинета" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur lg:hidden">{nav.map(([href, ru, kk, Icon]) => <Link key={href} href={href} className="flex min-w-0 flex-col items-center gap-1 py-1 text-[10px] font-semibold text-slate-600"><Icon size={19}/><span className="truncate">{ru}<small className="block text-[8px] font-normal text-slate-400">{kk}</small></span></Link>)}</nav>
  </div>;
}
