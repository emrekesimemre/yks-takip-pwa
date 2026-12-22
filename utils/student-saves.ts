import { useStudentStore, type Student } from "@/store/useStudentStore";
import { normalizeTopics } from "@/utils/student";
import { toast } from "sonner";

export type ProgressUpdate = Partial<Pick<Student,
  "topics" | "weeklySelectedTopics" | "solvedQuestionsByCourse" |
  "solvedQuestionsByTopic" | "weeklySolvedQuestionsByCourse" |
  "weeklySolvedQuestionsByTopic" | "mockExams" | "schoolGrades" |
  "weeklyActualByTopic" | "weeklyNote" | "customSubjects" | "disabledPlanSubjectKeys"
>>;

type Queue = {
  confirmed: Student;
  tail: Promise<boolean>;
  dirty: Set<keyof ProgressUpdate>;
};

// Keep pending writes alive across client-side navigation.
const queues = new Map<string, Queue>();

function guardUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

export async function waitForSaves(id?: string) {
  while (id ? queues.has(id) : queues.size > 0) {
    await Promise.all(id ? [queues.get(id)?.tail] : [...queues.values()].map(q => q.tail));
  }
}

export function saveProgress(id: string, updates: ProgressUpdate, archiveWeek = false) {
  const store = useStudentStore.getState();
  const current = store.currentStudent;
  if (!current || current._id !== id) return Promise.resolve(false);

  if (!queues.size) window.addEventListener("beforeunload", guardUnload);
  const queue: Queue = queues.get(id) ?? {
    confirmed: current, tail: Promise.resolve(true), dirty: new Set(),
  };
  queues.set(id, queue);
  const keys = Object.keys(updates) as (keyof ProgressUpdate)[];
  for (const key of keys) queue.dirty.add(key);
  store.updateCurrentStudent(updates);

  const job = queue.tail.then(async (previousSaved) => {
    // Later edits are based on the optimistic state. Never submit them after a failure.
    if (!previousSaved) return false;
    try {
      const res = await fetch(`/api/students/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...updates, progressVersion: queue.confirmed.progressVersion ?? 0, archiveWeek,
        }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kayıt başarısız.");
      const saved = Object.fromEntries(keys.map(key => [key, data[key]]));
      if (updates.topics) saved.topics = normalizeTopics(data.topics, data);
      if (archiveWeek) saved.weeklyHistory = data.weeklyHistory;
      queue.confirmed = {
        ...queue.confirmed, ...saved, progressVersion: data.progressVersion, updatedAt: data.updatedAt,
      };
      return true;
    } catch (error) {
      const reason = error instanceof Error && error.name === "Error"
        ? error.message : "Bağlantıyı kontrol edip sayfayı yenileyin.";
      toast.error(`${current.name} için son değişiklikler kaydedilemedi. ${reason}`);
      return false;
    }
  }).finally(() => {
    if (queue.tail !== job) return;
    queues.delete(id);
    if (!queues.size) window.removeEventListener("beforeunload", guardUnload);
    const state = useStudentStore.getState();
    if (state.currentStudent?._id !== id) return;
    const confirmed = queue.confirmed;
    state.updateCurrentStudent({
      ...Object.fromEntries([...queue.dirty].map(key => [key, confirmed[key]])),
      weeklyHistory: confirmed.weeklyHistory,
      progressVersion: confirmed.progressVersion,
      updatedAt: confirmed.updatedAt,
    });
  });
  queue.tail = job;
  return job;
}

// Forms send their original version so an older dialog cannot overwrite a later edit.
export async function changeStudent(student: Student, change: Record<string, unknown>) {
  await waitForSaves(student._id);
  const response = await fetch(`/api/students/${student._id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...change, progressVersion: student.progressVersion ?? 0 }),
  });
  const saved = await response.json();
  if (!response.ok) throw new Error(saved.error || "Değişiklik kaydedilemedi.");
  const updated: Student = { ...saved, topics: normalizeTopics(saved.topics, saved) };
  useStudentStore.getState().updateStudent(updated);
  return updated;
}

export async function deleteStudent(
  student: Student,
  confirmation: { archivedAt: string } | { confirmedName: string },
) {
  if (!student._id) throw new Error("Öğrenci bulunamadı.");
  await waitForSaves(student._id);
  const response = await fetch(`/api/students/${student._id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      permanent: true,
      ...confirmation,
      progressVersion: student.progressVersion ?? 0,
    }),
  });
  if (response.status !== 204) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || "Silme doğrulanamadı. Sayfayı yenileyin.");
  }
  useStudentStore.getState().removeStudent(student._id);
}
