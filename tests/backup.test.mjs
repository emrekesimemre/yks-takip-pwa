import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { seal, verify, restoreCheck } from "../scripts/backup.mjs";

const { BSON } = mongoose.mongo;
const password = "a".repeat(32);
const record = {
  _id: new BSON.ObjectId(),
  at: new Date(),
  notes: "özel",
  score: 85.5,
  exams: [{ net: 10 }],
};
const data = {
  students: {
    count: 1,
    rows: [BSON.serialize(record).toString("base64")],
    indexes: [],
  },
  staffs: { count: 0, rows: [], indexes: [] },
};

test("authenticated backup rejects tampering, incorrect passwords and missing rows", () => {
  const bytes = seal(data, password);
  assert.deepEqual(verify(bytes, password), data);
  assert.throws(() => verify(bytes, "b".repeat(32)));
  bytes[45] ^= 1;
  assert.throws(() => verify(bytes, password));
  assert.throws(() =>
    verify(
      seal({ ...data, students: { ...data.students, rows: [] } }, password),
      password,
    ),
  );
});

test("restore uses a fresh database and checks each BSON record", async () => {
  const client = {
    db(databaseName) {
      assert.match(databaseName, /^yks-restore-check-/);
      return {
        databaseName,
        async createCollection() {
          const docs = [];
          return {
            insertMany: (rows) => docs.push(...rows),
            countDocuments: () => docs.length,
            findOne: ({ _id }) => docs.find((d) => d._id.equals(_id)),
          };
        },
      };
    },
  };
  assert.notEqual(
    await restoreCheck(client, data),
    await restoreCheck(client, data),
  );
});
