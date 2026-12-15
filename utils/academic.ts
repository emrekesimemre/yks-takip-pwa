import { describeWeek, weekTotals } from "./weekly";
import type { Student } from "@/store/useStudentStore";

export function todayTR(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Istanbul",
  }).format(date);
}

export function lastMeeting(s: Student, today = todayTR()) {
  const date = s.meetings?.reduce((last, m) =>
    m.date <= today && m.date > last && Number.isFinite(Date.parse(m.date)) ? m.date : last, "");
  if (!date) return null;
  const days = (Date.parse(today) - Date.parse(date)) / 86400000;
  return { date, days, label: days === 0 ? "Bugün" : days === 1 ? "Dün" : `${days} gün önce` };
}

export function weeklyFlags(s: Student, today = todayTR(), week = weekTotals(describeWeek(s))) {
  const last = lastMeeting(s, today);
  return {
    all: true,
    behind: week.actual < week.target,
    missing: !s.weeklySelectedTopics?.length,
    overdue: !last || last.days >= 14,
  };
}
