import { QuotaError, withStudentSlot } from "@/lib/quotas";
import { NextResponse } from "next/server";
import { jsonError, readJsonBody } from "@/lib/api";
import { requireTeacherSession } from "@/lib/api-auth";
import { parseOptionalEmail } from "@/lib/mail";
import connectMongo from "@/lib/mongo";
import Student from "@/models/Student";
import { getCurriculumForStudent } from "@/data/subjects";
import { createStudentSchema, zodErrorMessage } from "@/lib/student-payload";

export async function POST(req: Request) {
  try {
    const auth = await requireTeacherSession();
    if (!auth.ok) return auth.response;
    await connectMongo();

    const parsedBody = await readJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;

    const parsed = createStudentSchema.safeParse(parsedBody.data);
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }

    const parentEmail = parseOptionalEmail(parsed.data.parentEmail);
    if (parentEmail === null) {
      return jsonError("Geçerli bir veli e-postası girin.", 400);
    }

    const studentCurriculum = getCurriculumForStudent(
      parsed.data.grade,
      parsed.data.field,
    );
    const initialTopics: { id: string; isCompleted: boolean }[] = [];
    Object.values(studentCurriculum).forEach((courses) => {
      Object.values(courses).forEach((topicList) => {
        topicList.forEach((topic) => {
          initialTopics.push({ id: topic.id, isCompleted: false });
        });
      });
    });

    const data = {
      name: parsed.data.name,
      grade: parsed.data.grade,
      field: parsed.data.field,
      target: parsed.data.target,
      parentEmail,
      parentPhone: parsed.data.parentPhone ?? "",
      notes: parsed.data.notes,
      teacherId: auth.teacherId,
      teacherEmail: auth.email,
      topics: initialTopics,
      weeklySelectedTopics: [],
      solvedQuestionsByCourse: {},
      solvedQuestionsByTopic: {},
      weeklySolvedQuestionsByCourse: {},
      weeklySolvedQuestionsByTopic: {},
      mockExams: [],
    };
    const newStudent = await withStudentSlot(auth, async session => {
      const student = new Student(data);
      await student.save({ session });
      return student.toJSON();
    });

    return NextResponse.json(newStudent, { status: 201 });
  } catch (error) {
    if (error instanceof QuotaError) return jsonError(error.message, 403);
    console.error("Öğrenci eklenirken hata:", error);
    return jsonError("Öğrenci eklenirken hata oluştu.", 500);
  }
}

export async function GET() {
  try {
    const auth = await requireTeacherSession();
    if (!auth.ok) return auth.response;
    await connectMongo();

    const students = await Student.find(auth.scope).select("-weeklyHistory -pastYears -changes -reportToken -meetings.note").sort({
      createdAt: -1,
    });
    return NextResponse.json(students, { status: 200 });
  } catch (error) {
    console.error("Öğrenciler getirilemedi:", error);
    return jsonError("Öğrenciler getirilemedi.", 500);
  }
}
