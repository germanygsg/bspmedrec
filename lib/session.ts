import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// Helper function to get current user ID from session
export async function getCurrentUserId(): Promise<string> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session || !session.user) {
    throw new Error("User not authenticated");
  }

  return session.user.id;
}

// Helper function to get current user with error handling
export async function getCurrentUserIdOrNull(): Promise<string | null> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return null;
    }

    return session.user.id;
  } catch (error) {
    console.error("Error getting current user ID:", error);
    return null;
  }
}

// Helper function to check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  const userId = await getCurrentUserIdOrNull();
  return userId !== null;
}