"use server";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import bcrypt from "bcrypt";

interface CreateUserResult {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

export async function createUser(email: string, password: string, name?: string): Promise<CreateUserResult> {
  try {
    // Basic validation
    if (!email || !password) {
      return { success: false, error: "Email and password are required" };
    }

    if (!email.includes("@")) {
      return { success: false, error: "Invalid email format" };
    }

    if (password.length < 8) {
      return { success: false, error: "Password must be at least 8 characters long" };
    }

    logger.info("Creating new user", { email });

    // Use Better Auth's internal API to create user
    // This needs to be called in a server context with proper headers
    const result = await auth.api.signUpEmail({
      body: {
        email,
        password,
        name: name || email.split("@")[0], // Use part of email as default name
      },
    });

    if (result?.user) {
      logger.info("User created successfully", {
        userId: result.user.id,
        email: result.user.email
      });

      return {
        success: true,
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name || "Unknown",
        },
      };
    } else {
      logger.error("User creation failed", new Error("User creation failed"));
      return {
        success: false,
        error: "Failed to create user",
      };
    }
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    logger.error("Error creating user", errorObj);
    return {
      success: false,
      error: errorObj.message,
    };
  }
}

// Alternative direct database insertion for admin purposes
export async function createAdminUser(email: string, password: string, name?: string): Promise<CreateUserResult> {
  try {
    const { db, user } = await import("@/db");

    // Basic validation
    if (!email || !password) {
      return { success: false, error: "Email and password are required" };
    }

    // Check if user already exists
    const existingUser = await db.select().from(user).where(eq(user.email, email)).limit(1);

    if (existingUser.length > 0) {
      return { success: false, error: "User with this email already exists" };
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = crypto.randomUUID();
    const userName = name || email.split("@")[0];

    await db.insert(user).values({
      id: userId,
      email,
      name: userName,
      emailVerified: true, // Auto-verify admin users
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    // Create account record for email/password
    const { account } = await import("@/db");
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId: userId,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    logger.info("Admin user created successfully", {
      userId,
      email,
      name: userName
    });

    return {
      success: true,
      user: {
        id: userId,
        email,
        name: userName,
      },
    };
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    logger.error("Error creating admin user", errorObj);
    return {
      success: false,
      error: errorObj.message,
    };
  }
}