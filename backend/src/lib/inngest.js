import { Inngest } from "inngest";
import { connectDB } from "./db.js";
import User from "../models/User.js";
import { deleteStreamUser } from "./stream.js";
import { saveUser } from "./users.js";

export const inngest = new Inngest({ id: "intelliview" });

const syncUser = inngest.createFunction(
  { id: "sync-user" },
  { event: "clerk/user.created" },
  async ({ event }) => {
    await connectDB();

    const { id, email_addresses, primary_email_address_id, first_name, last_name, image_url } = event.data;
    const email = email_addresses.find((e) => e.id === primary_email_address_id) ?? email_addresses[0];

    await saveUser({
      clerkId: id,
      email: email?.email_address,
      emailVerified: email?.verification?.status === "verified",
      firstName: first_name,
      lastName: last_name,
      profileImage: image_url,
    });

    // try to implement welcome email functionality
  }
);

const deleteUserFromDB = inngest.createFunction(
  { id: "delete-user-from-db" },
  { event: "clerk/user.deleted" },
  async ({ event }) => {
    await connectDB();

    const { id } = event.data;
    await User.deleteOne({ clerkId: id });

    await deleteStreamUser(id.toString());
  }
);

export const functions = [syncUser, deleteUserFromDB];
