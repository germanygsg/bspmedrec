"use server";

import { db, account } from "@/db";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function getUserPassword() {
  try {
    // Get the session using server-side auth
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return {
        success: false,
        error: "Not authenticated",
      };
    }

    // Get the user's password from the account table
    const userAccount = await db
      .select({
        password: account.password,
      })
      .from(account)
      .where(eq(account.userId, session.user.id))
      .limit(1);

    if (userAccount.length === 0 || !userAccount[0].password) {
      return {
        success: false,
        error: "Password not found or user uses OAuth provider",
      };
    }

    return {
      success: true,
      data: userAccount[0].password,
    };
  } catch (error) {
    console.error("Error getting user password:", error);
    return {
      success: false,
      error: "Failed to retrieve password",
    };
  }
}