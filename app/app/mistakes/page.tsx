import Link from "next/link";
import { currentUser } from "@/lib/account";
import { getDb } from "@/lib/db";
export default async function Mistakes(){const user=await currentUser();if(!user)return null;const rows=await getDb().answerAttempt.findMany({where:{userId:user.id,correct:false},orderBy:{createdAt:"desc"},take:30,include:{question:{select:{topic:true,textRu:true,subject:{select:{nameRu:true}}}}}});return <><h1 className="text-3xl font-black">Ошибки · Қателер</h1><div className="mt-6 space-y-3">{rows.map(a=><article key={a.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-indigo-700">{a.question.subject.nameRu} · {a.question.topic}</p><p className="mt-2 font-semibold">{a.question.textRu}</p></article>)}{!rows.length&&<p className="rounded-2xl bg-white p-5 text-slate-500">Ошибок пока нет · Қате әлі жоқ</p>}</div><Link href="/app/training" className="mt-5 inline-flex rounded-xl bg-indigo-700 px-5 py-3 font-bold text-white">Тренировать · Жаттығу</Link></>;}

export const instant = false;

