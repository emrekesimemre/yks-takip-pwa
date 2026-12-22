import { examTemplates, type StudentProfile, type SubjectDefinition } from "@/data/examTemplates";

function planSubject(key: string, name: string): SubjectDefinition {
  return { key, name, isExamSubject: false, hasTopicTree: false, isTrackedInWeeklyPlan: true };
}

const common = [
  planSubject("LGS-Gorsel", "Görsel Sanatlar"),
  planSubject("LGS-Muzik", "Müzik"),
  planSubject("LGS-Beden", "Beden Eğitimi ve Spor"),
  planSubject("LGS-Teknoloji", "Teknoloji ve Tasarım"),
];
const iho = [
  planSubject("IHO-Kuran", "Kur'an-ı Kerim"),
  planSubject("IHO-Arapca", "Arapça"),
  planSubject("IHO-Peygamber", "Peygamberimizin Hayatı"),
  // 8. sınıf İHO çizelgesinde zorunlu/seçmeli statüsü Ekim 2026 tarihli 2827 sayılı Tebliğler Dergisi / 117 sayılı TTKB kararından ayrıca teyit edilmelidir; mevcut aç/kapa davranışı korundu.
  planSubject("IHO-DiniBilgiler", "Temel Dini Bilgiler"),
];

export const electiveSuggestions = [
  "Matematik Uygulamaları", "Bilim Uygulamaları", "Bilişim Teknolojileri",
  "Okuma Becerileri", "Yazarlık ve Yazma", "Hafızlık / Ek Çalışma",
  "Robotik Kodlama", "Yapay Zekâ Uygulamaları", "Hukuk ve Adalet",
  "Görgü Kuralları ve Nezaket", "Masal ve Destanlarımız", "Halk Oyunları",
] as const;

export type PlanPreferences = {
  customSubjects?: string[];
  disabledPlanSubjectKeys?: string[];
};

// A disabled course stays in the catalog for re-enabling and historical grades.
// Exemption changes exam scoring only. All six subjects keep their topic trees.
export function resolveLgsSubjects(student: StudentProfile & PlanPreferences = {}): SubjectDefinition[] {
  const extras = student.schoolType === "IHO" ? [...common, ...iho] : [...common];
  const exams = examTemplates.LGS.subjects;
  const names = new Set([...exams, ...extras].map(s => s.name.toLocaleLowerCase("tr-TR")));
  for (const title of student.customSubjects ?? []) {
    const name = title.trim();
    const label = name.toLocaleLowerCase("tr-TR");
    if (!name || names.has(label)) continue;
    names.add(label);
    extras.push(planSubject("custom::" + name, name));
  }
  const disabled = new Set(student.disabledPlanSubjectKeys);
  return [...exams, ...extras.map(subject => ({
    ...subject, isTrackedInWeeklyPlan: !disabled.has(subject.key),
  }))];
}
