import { createHash } from "node:crypto";
import env from "@next/env";
import mongoose from "mongoose";
import { devLoginEnabled, devTeachers } from "../lib/dev-login.ts";
import { getMongodbUri } from "../lib/env.ts";
import Student from "../models/Student.ts";
import Staff from "../models/Staff.ts";
import { getCurriculumForStudent } from "../data/subjects.ts";
import { denemeCoursesByType } from "../data/denemeCourses.ts";

process.env.NODE_ENV ??= "development";
env.loadEnvConfig(process.cwd(), true);
if (!devLoginEnabled()) throw new Error("Yalnızca geliştirme ortamında ENABLE_DEV_LOGIN=true ile çalışır.");
const uri = getMongodbUri(); // Verifies the restricted user and database before connecting.
const curriculum = getCurriculumForStudent("12", "sayisal");
const topics = Object.values(curriculum).flatMap(courses => Object.values(courses).flat());
const names = {
  A: ["Deniz Kaya", "Ece Işık", "Can Aydın"],
  B: ["Ada Yılmaz", "Mert Güneş", "Duru Çelik"],
};

function exam(type, round, index) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - (2 - round) * 7 - (type === "TYT" ? 1 : 0));
  const courses = denemeCoursesByType[type]
    .filter(c => type === "TYT" ? !["TYT-Sosyal", "TYT-Fen"].includes(c.key)
      : ["Matematik", "Fizik", "Kimya", "Biyoloji"].includes(c.name))
    .map(({ key, name, maxQuestions }) => {
      const correct = Math.floor(maxQuestions * (0.5 + index * 0.08 + round * 0.09));
      const wrong = Math.ceil((maxQuestions - correct) / 2);
      return { courseKey: key, courseName: name, correct, wrong, empty: maxQuestions - correct - wrong };
    });
  return { id: type + "-" + round, name: type + " Prova " + round, type,
    date: date.toISOString().slice(0, 10), courses };
}

function sample(name, index) {
  const ids = [curriculum.TYT.Türkçe, curriculum.TYT.Matematik, curriculum.AYT.Matematik]
    .map(course => course[index].id);
  const actual = { [ids[0]]: 15 + index * 5, [ids[1]]: 10, [ids[2]]: 0 };
  return {
    name, grade: "12", field: "sayisal", target: "Bilgisayar Mühendisliği",
    topics: topics.map(({ id }, i) => ({ id, isCompleted: i % 5 === 4 && !ids.includes(id) })),
    weeklySelectedTopics: ids,
    weeklySolvedQuestionsByTopic: { [ids[0]]: 25, [ids[1]]: 30, [ids[2]]: 20 },
    weeklyActualByTopic: actual, solvedQuestionsByTopic: actual,
    weeklyNote: "Hafta sonunda yanlış çıkan soruları tekrar çöz.",
    mockExams: [1, 2].flatMap(round => ["TYT", "AYT"].map(type => exam(type, round, index))),
  };
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  for (const { id, name, email } of devTeachers) {
    const staff = await Staff.findOneAndUpdate({ email },
      { $setOnInsert: { name, roles: ["teacher"], plan: "pro" } },
      { upsert: true, returnDocument: "after", timestamps: false });
    if (!staff.roles.includes("teacher") || staff.roles.includes("admin")) {
      throw new Error("Test hesabının rolü uygun değil.");
    }
    for (const [index, studentName] of names[id].entries()) {
      const _id = createHash("sha256").update(email + ":" + index).digest("hex").slice(0, 24);
      const data = sample(studentName, index);
      const student = new Student({ _id, teacherId: staff._id, teacherEmail: email, ...data });
      await student.validate();
      const now = new Date();
      await Student.updateOne({ _id, teacherEmail: email },
        { $setOnInsert: { ...student.toObject(), createdAt: now, updatedAt: now } },
        { upsert: true, timestamps: false });
    }
    console.log(name + " ve 3 örnek öğrenci hazır.");
  }
} catch (error) {
  console.error("Test verisi hazırlanamadı.", error.name, error.code ?? error.cause?.code ?? "");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
