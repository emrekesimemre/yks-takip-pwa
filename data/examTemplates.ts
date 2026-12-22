import type { DenemeCourseDef, SubjectFlags } from "@/data/denemeCourses";

export const tracks = ["YKS", "LGS"] as const;
const highSchools = ["IHL", "LISE"] as const;
const middleSchools = ["GENEL_ORTAOKUL", "IHO"] as const;
export const schoolTypes = [...highSchools, ...middleSchools] as const;
export const foreignLanguages = ["EN", "DE", "FR"] as const;
const yksGrades = ["9", "10", "11", "12", "mezun"] as const;
const lgsGrades = ["8"] as const;
export const gradeLevels = [...lgsGrades, ...yksGrades] as const;

export type Track = typeof tracks[number];
export type SchoolType = typeof schoolTypes[number];
export type ForeignLanguage = typeof foreignLanguages[number];
export type StudentProfile = {
  track?: Track;
  schoolType?: SchoolType;
  foreignLanguage?: ForeignLanguage;
  isReligiousExempt?: boolean;
};

export type SubjectDefinition = SubjectFlags & {
  key: string;
  name: string;
};

const examFlags = {
  isExamSubject: true, hasTopicTree: true, isTrackedInWeeklyPlan: true,
} as const;

const sessions = {
  sozel: { name: "Sözel", totalQuestions: 50, durationMinutes: 75 },
  sayisal: { name: "Sayısal", totalQuestions: 40, durationMinutes: 80 },
} as const;
export type LgsSession = keyof typeof sessions;

export type LgsExamSubject = DenemeCourseDef & SubjectFlags & {
  session: LgsSession;
  coefficient: number;
  aliases: readonly string[];
};

const subjects = [
  { ...examFlags, key: "LGS-Turkce", name: "Türkçe", session: "sozel",
    maxQuestions: 20, coefficient: 4, aliases: [] },
  { ...examFlags, key: "LGS-Inkilap", name: "T.C. İnkılap Tarihi ve Atatürkçülük", session: "sozel",
    maxQuestions: 10, coefficient: 1, aliases: ["T.C. İnkılap Tarihi", "İnkılap Tarihi", "İnkılap", "İnk.", "T.C. İnkılap"] },
  { ...examFlags, key: "LGS-DKAB", name: "Din Kültürü ve Ahlak Bilgisi", session: "sozel",
    maxQuestions: 10, coefficient: 1, aliases: ["DKAB", "Din Kültürü"] },
  { ...examFlags, key: "LGS-Dil", name: "Yabancı Dil", session: "sozel",
    maxQuestions: 10, coefficient: 1, aliases: ["İngilizce", "Yabancı Dil", "Almanca", "Fransızca"] },
  { ...examFlags, key: "LGS-Matematik", name: "Matematik", session: "sayisal",
    maxQuestions: 20, coefficient: 4, aliases: ["Mat"] },
  { ...examFlags, key: "LGS-Fen", name: "Fen Bilimleri", session: "sayisal",
    maxQuestions: 20, coefficient: 4, aliases: ["Fen"] },
] as const satisfies readonly LgsExamSubject[];
export type LgsCourseKey = typeof subjects[number]["key"];

export const examTemplates = {
  YKS: {
    optionCount: 5, wrongToCorrectRatio: 4,
    defaultSchoolType: "IHL", defaultGrade: "12",
    schoolTypes: highSchools, grades: yksGrades,
  },
  LGS: {
    optionCount: 4, wrongToCorrectRatio: 3, totalQuestions: 90,
    defaultSchoolType: "GENEL_ORTAOKUL", defaultGrade: "8",
    schoolTypes: middleSchools, grades: lgsGrades,
    sessions, subjects,
    modes: {
      full_90: { label: "Tam 90", sessions: ["sozel", "sayisal"] },
      sozel_50: { label: "Sözel 50", sessions: ["sozel"] },
      sayisal_40: { label: "Sayısal 40", sessions: ["sayisal"] },
      brans: { label: "Branş", sessions: [] },
    },
  },
} as const;
export type LgsMode = keyof typeof examTemplates.LGS.modes;

export const lgsModes = Object.keys(examTemplates.LGS.modes) as LgsMode[];

export function isLgsMode(value: string): value is LgsMode {
  return Object.hasOwn(examTemplates.LGS.modes, value);
}

export function isLgsCourseKey(value: string): value is LgsCourseKey {
  return subjects.some(s => s.key === value);
}

// Legacy and lean documents may have no profile fields at all.
export function resolveStudentProfile(profile: StudentProfile = {}): Required<StudentProfile> {
  const track = profile.track ?? "YKS";
  return {
    track,
    schoolType: profile.schoolType ?? examTemplates[track].defaultSchoolType,
    foreignLanguage: profile.foreignLanguage ?? "EN",
    isReligiousExempt: profile.isReligiousExempt ?? false,
  };
}

export function validStudentProfile(profile: StudentProfile & { grade?: string }) {
  const { track, schoolType } = resolveStudentProfile(profile);
  const template = examTemplates[track];
  const schools: readonly SchoolType[] = template.schoolTypes;
  const grades: readonly string[] = template.grades;
  return schools.includes(schoolType) && grades.includes(profile.grade ?? template.defaultGrade);
}

export function getLgsExamSubjects(
  mode: LgsMode = "full_90",
  { isReligiousExempt = false, branchKey }: StudentProfile & { branchKey?: LgsCourseKey } = {},
) {
  const selected: readonly LgsSession[] = examTemplates.LGS.modes[mode].sessions;
  return subjects.filter(subject =>
    !(isReligiousExempt && subject.key === "LGS-DKAB") &&
    (mode === "brans" ? subject.key === branchKey : selected.includes(subject.session)),
  );
}

function normalizedName(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD")
    .replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");
}

export function findLgsExamSubject(name: string) {
  const key = normalizedName(name);
  return subjects.find(subject =>
    [subject.name, ...subject.aliases].some(alias => normalizedName(alias) === key),
  );
}
