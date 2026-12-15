import { FiPlus, FiUsers } from "react-icons/fi";

export default function StudentStartCard({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="card-premium mb-5 px-5 py-8 text-center md:py-12">
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-600">
        <FiUsers size={26} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold text-slate-900">MentorApp’e hoş geldin!</h2>
      <p className="mx-auto mb-5 mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        Başlamak için ilk öğrencini ekle; ardından haftalık program oluşturabilir veya deneme karnesi tarayabilirsin.
      </p>
      <button type="button" className="btn-primary min-h-12 w-full justify-center sm:w-auto" onClick={onAdd}>
        <FiPlus aria-hidden="true" /> Öğrenci Ekle
      </button>
    </section>
  );
}
