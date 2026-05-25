"use server";

import { verifyCredentials } from "@/lib/auth";
import { createSession } from "@/lib/session";

export async function loginAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const user = await verifyCredentials(email.toLowerCase().trim(), password);
  if (!user) {
    return { error: "Invalid email or password" };
  }

  await createSession({ userId: user.id, email: user.email, name: user.name, role: user.role });
  return { success: true };
}
