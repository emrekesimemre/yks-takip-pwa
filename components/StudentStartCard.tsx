import { FiPlus, FiUsers } from "react-icons/fi";

export default function StudentStartCard({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="card-premium mb-5 px-5 py-8 text-center md:py-12">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
        <FiUsers size={26} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">MentorApp’e hoş geldin!</h2>
      <ol className="mx-auto my-5 max-w-sm space-y-3 text-left text-sm text-slate-700">
        {["Öğrenci ekle ve sınav türünü seç.", "Deneme sonucu, konu ilerlemesi veya haftalık plan gir.", "PDF veli raporunu paylaş."].map((step, index) => (
          <li key={step} className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-indigo-50 font-semibold text-indigo-700">{index + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <button type="button" className="btn-primary min-h-12 w-full justify-center sm:w-auto" onClick={onAdd}>
        <FiPlus aria-hidden="true" /> Öğrenci Ekle
      </button>
    </section>
  );
}
