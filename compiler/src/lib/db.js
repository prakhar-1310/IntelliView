import { MongoClient } from "mongodb";

let connection;

/** The database, connected once per server instance. */
async function getDb() {
  connection ??= new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
    .connect()
    .catch((error) => {
      connection = undefined; // try again on the next request
      throw error;
    });
  return (await connection).db("compiler");
}

export const collection = async (name) => (await getDb()).collection(name);
