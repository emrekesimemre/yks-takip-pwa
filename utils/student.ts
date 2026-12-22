import { getAllTopics, getProfileTopics } from "@/utils/curriculum";
import type { StudentProfile } from "@/data/examTemplates";
import type {
  CourseSolvedQuestions,
  TopicProgress,
} from "@/store/useStudentStore";

/** DB'deki konu listesini güncel müfredatla birleştirir (eksik ID'ler tamamlanır). */
export function normalizeTopics(
  stored: TopicProgress[] | undefined,
  profile: StudentProfile = {},
): TopicProgress[] {
  const storedMap = new Map(
    (stored ?? []).map((topic) => [topic.id, topic.isCompleted]),
  );

  const topics = profile.track === "LGS" ? getProfileTopics(profile) : getAllTopics();
  const result = topics.map(topic => {
    const isCompleted = storedMap.get(topic.id) ?? false;
    storedMap.delete(topic.id);
    return { id: topic.id, isCompleted };
  });
  // Retain legacy IDs even when the current curriculum no longer displays them.
  for (const [id, isCompleted] of storedMap) result.push({ id, isCompleted });
  return result;
}

export function normalizeSolvedQuestions(
  data: Record<string, number> | Map<string, number> | undefined,
): CourseSolvedQuestions {
  if (!data) return {};
  if (data instanceof Map) {
    return Object.fromEntries(data);
  }
  return data;
}
