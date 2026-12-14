import CourseSolvedQuestionsInput from "@/components/CourseSolvedQuestionsInput";
import type { describeWeek } from "@/utils/weekly";

type Props = {
  items: ReturnType<typeof describeWeek>["items"];
  onUpdateActual: (id: string, count: number) => void;
};

export default function ExtraTopicProgress({ items, onUpdateActual }: Props) {
  return (
    <section className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
      <h3 className="font-bold text-slate-800">Ek konular</h3>
      {items.map((item) => (
        <div key={item.id} className="mt-3 rounded-lg bg-white p-3 text-sm">
          <p className="font-medium text-slate-800">{item.title}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
            <span>Haftalık hedef <strong>{item.target}</strong></span>
            <label className="flex items-center gap-1">
              Bu hafta çözülen
              <CourseSolvedQuestionsInput
                compact
                label={`${item.exam} ${item.course} ${item.title} bu hafta çözülen`}
                value={item.actual}
                onChange={(count) => onUpdateActual(item.id, count)}
              />
            </label>
          </div>
        </div>
      ))}
    </section>
  );
}
