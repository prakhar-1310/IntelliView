import { Inngest } from "inngest";
import User from "../models/User.js";
import { sendEmail } from "./email.js";
import { welcomeEmail } from "./emailTemplates.js";
import { deleteStreamUser } from "./stream.js";
import { saveUser } from "./users.js";

export const inngest = new Inngest({ id: "intelliview" });

const syncUser = inngest.createFunction(
  { id: "sync-user" },
  { event: "clerk/user.created" },
  async ({ event, step }) => {
    const { id, email_addresses, primary_email_address_id, first_name, last_name, image_url } = event.data;
    const email = email_addresses.find((e) => e.id === primary_email_address_id) ?? email_addresses[0];

    // separate steps: if the email fails, only the email is tried again
    const name = await step.run("save-user", async () => {
      const user = await saveUser({
        clerkId: id,
        email: email?.email_address,
        emailVerified: email?.verification?.status === "verified",
        firstName: first_name,
        lastName: last_name,
        profileImage: image_url,
      });
      return user.name;
    });
    await step.run("send-welcome-email", () =>
      sendEmail({ to: email.email_address, ...welcomeEmail({ name }) }, `welcome/${id}`)
    );
  }
);

const deleteUserFromDB = inngest.createFunction(
  { id: "delete-user-from-db" },
  { event: "clerk/user.deleted" },
  async ({ event }) => {
    const { id } = event.data;
    await User.deleteOne({ clerkId: id });
    await deleteStreamUser(id);
  }
);

export const functions = [syncUser, deleteUserFromDB];
