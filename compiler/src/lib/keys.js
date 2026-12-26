import crypto from "crypto";
import { ObjectId } from "mongodb";
import { collection } from "./db.js";

// Only a hash is stored. Keys are long and random, so a fast hash is enough.
const hashKey = (key) => crypto.createHash("sha256").update(key).digest("hex");

export async function listKeys() {
  const keys = await collection("keys");
  const all = await keys.find({}, { projection: { hash: 0 } }).sort({ createdAt: -1 }).toArray();
  return all.map(({ _id, ...key }) => ({ id: _id.toString(), ...key }));
}

/** Creates a key. The returned text is the only time the full key can be seen. */
export async function createKey(name) {
  const key = `oc_${crypto.randomBytes(32).toString("base64url")}`;
  const keys = await collection("keys");
  await keys.insertOne({
    name,
    hash: hashKey(key),
    ending: key.slice(-4),
    createdAt: new Date(),
    lastUsedAt: null,
    runs: 0,
  });
  return key;
}

export async function deleteKey(id) {
  if (!ObjectId.isValid(id)) return;
  await (await collection("keys")).deleteOne({ _id: new ObjectId(id) });
}

/** The key sent as "Authorization: Bearer <key>", or null if it is missing, wrong or deleted. */
export async function findKey(request) {
  const key = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!key) return null;
  return (await collection("keys")).findOne({ hash: hashKey(key) });
}

export async function countKeyUse(keyId) {
  await (await collection("keys")).updateOne({ _id: keyId }, { $inc: { runs: 1 }, $set: { lastUsedAt: new Date() } });
}
