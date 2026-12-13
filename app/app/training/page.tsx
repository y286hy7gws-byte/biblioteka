import { getDb } from "@/lib/db";
import Training from "./training";
export default async function TrainingPage({searchParams}:{searchParams:Promise<{topic?:string}>}) {
 const query=await searchParams;
 const subjects=await getDb().subject.findMany({orderBy:{nameRu:"asc"},select:{id:true,nameRu:true,nameKk:true,questions:{select:{topic:true}}}});
 return <><h1 className="text-3xl font-black">Тренировка · Жаттығу</h1><p className="mt-2 text-slate-500">Пән мен тақырыпты таңдап, 10 сұрақты орындаңыз.</p><Training initialTopic={query.topic??""} subjects={subjects.map(s=>({id:s.id,nameRu:s.nameRu,nameKk:s.nameKk,topics:[...new Set(s.questions.map(q=>q.topic))]}))}/></>;
}

export const instant = false;

