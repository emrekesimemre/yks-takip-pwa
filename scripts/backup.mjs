import { createCipheriv, createDecipheriv, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import mongoose from "mongoose";

const { BSON, MongoClient } = mongoose.mongo;
const collections = ["students", "staffs"];
const prefix = Buffer.from("YKS1");

function key(password, salt) {
  assert(password?.length >= 32);
  return scryptSync(password, salt, 32);
}

export function seal(data, password) {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(password, salt), iv);
  const payload = cipher.update(gzipSync(JSON.stringify(data)));
  return Buffer.concat([prefix, salt, iv, payload, cipher.final(), cipher.getAuthTag()]);
}

function decode(encoded) {
  return BSON.deserialize(Buffer.from(encoded, "base64"), { promoteValues: false });
}

export function verify(bytes, password) {
  assert(bytes.subarray(0, 4).equals(prefix));
  const decipher = createDecipheriv("aes-256-gcm", key(password, bytes.subarray(4, 20)), bytes.subarray(20, 32));
  decipher.setAuthTag(bytes.subarray(-16));
  const data = JSON.parse(gunzipSync(Buffer.concat([decipher.update(bytes.subarray(32,-16)), decipher.final()])));
  for (const name of collections) {
    const { rows, indexes, count } = data[name];
    assert.equal(rows.length, count);
    assert(Array.isArray(indexes));
    const ids = new Set();
    for (const encoded of rows) {
      const doc = decode(encoded);
      assert(doc._id != null);
      ids.add(BSON.EJSON.stringify(doc._id, { relaxed: false }));
    }
    assert.equal(ids.size, count);
  }
  return data;
}

async function snapshot(client) {
  const db = client.db();
  assert(db.databaseName === process.env.BACKUP_DB && !["admin","local","config"].includes(db.databaseName));
  const data = { created: new Date().toISOString(), database: db.databaseName };
  const session = client.startSession({ snapshot: true });
  try {
    for (const name of collections) {
      const collection = db.collection(name);
      const indexes = await collection.listIndexes().toArray();
      const rows = [];
      for await (const raw of collection.find({}, { raw: true, session })) {
        assert(Buffer.isBuffer(raw));
        rows.push(raw.toString("base64"));
      }
      data[name] = { count: rows.length, rows, indexes };
    }
    return data;
  } finally {
    await session.endSession();
  }
}

// No target URI from the environment. Never drop or overwrite a database.
export async function restoreCheck(client, data) {
  const db = client.db("yks-restore-check-" + randomUUID());
  for (const name of collections) {
    const collection = await db.createCollection(name);
    const { rows, indexes } = data[name];
    for (const index of indexes) {
      if (index.name === "_id_") continue;
      const options = { ...index };
      delete options.v;
      delete options.ns;
      delete options.key;
      await collection.createIndex(index.key, options);
    }
    for (let i=0; i<rows.length; i+=100) await collection.insertMany(rows.slice(i,i+100).map(decode));
    assert.equal(await collection.countDocuments(), rows.length);
    for (const row of rows) {
      const original = decode(row);
      const restored = await collection.findOne({ _id: original._id }, { promoteValues: false });
      assert.deepEqual(restored, original);
    }
  }
  return db.databaseName;
}

async function main() {
  const [, , mode, file] = process.argv;
  const { BACKUP_PASSWORD: password, BACKUP_DIR: dir, BACKUP_URI: uri } = process.env;
  let path = file;
  if (mode === "create") {
    assert(dir && isAbsolute(dir) && uri && new URL(uri).pathname.length > 1);
    assert(password?.length >= 32);
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    try {
      const data = await snapshot(client);
      await mkdir(dir, { recursive: true, mode: 0o700 });
      path = join(dir, data.created.replaceAll(":", "-") + ".yks");
      await writeFile(path, seal(data, password), { mode: 0o600, flag: "wx" });
    } finally {
      await client.close();
    }
  } else assert(["verify","restore-check"].includes(mode) && path);
  const data = verify(await readFile(path), password);
  console.log("Doğrulandı", path, data.database, data.students.count, "öğrenci,", data.staffs.count, "personel");
  if (mode === "restore-check") {
    const client = new MongoClient("mongodb://127.0.0.1:27017/?directConnection=true", { serverSelectionTimeoutMS: 5000 });
    try {
      console.log("Yerel geri yükleme doğrulandı", await restoreCheck(client, data));
    } finally {
      await client.close();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error("Yedek işlemi tamamlanamadı.", error.name, error.code ?? "", "Dosya, parola, bağlantı ve yetkileri kontrol edin.");
    process.exitCode = 1;
  });
}
