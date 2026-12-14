import mongoose from "mongoose";
import { getMongodbUri } from "@/lib/env";

type MongooseCache = {
  uri?: string;
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  var mongooseCache: MongooseCache | undefined;
}

// Next.js development ortamında hot-reload yaparken sürekli yeni DB bağlantısı
// açmasını engellemek için global cache kullanıyoruz.
const cached: MongooseCache = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

async function connectMongo() {
  const uri = getMongodbUri();
  if ((cached.conn || cached.promise) && cached.uri !== uri) {
    throw new Error("MongoDB ayarı değişti. Sunucuyu yeniden başlatın.");
  }
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5_000,
      socketTimeoutMS: 45_000,
    };

    cached.uri = uri;
    cached.promise = mongoose.connect(uri, opts).then((mongoose) => {
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default connectMongo;
