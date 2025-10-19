"use server";

import { db, treatments } from "@/db";
import { eq, desc, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/session";

// Create a new treatment for current user
export async function createTreatment(data: {
  name: string;
  description?: string;
  price: string;
}) {
  try {
    const userId = await getCurrentUserId();

    const [treatment] = await db
      .insert(treatments)
      .values({
        name: data.name,
        description: data.description,
        price: data.price,
        userId,
      })
      .returning();

    revalidatePath("/dashboard/treatments");
    return { success: true, data: treatment };
  } catch (error) {
    console.error("Error creating treatment:", error);
    return { success: false, error: "Failed to create treatment" };
  }
}

// Get all treatments for current user
export async function getTreatments() {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select()
      .from(treatments)
      .where(eq(treatments.userId, userId))
      .orderBy(desc(treatments.createdAt));

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching treatments:", error);
    return { success: false, error: "Failed to fetch treatments", data: [] };
  }
}

// Get a single treatment by ID for current user
export async function getTreatmentById(id: number) {
  try {
    const userId = await getCurrentUserId();

    const [treatment] = await db
      .select()
      .from(treatments)
      .where(and(
        eq(treatments.id, id),
        eq(treatments.userId, userId)
      ));

    if (!treatment) {
      return { success: false, error: "Treatment not found" };
    }

    return { success: true, data: treatment };
  } catch (error) {
    console.error("Error fetching treatment:", error);
    return { success: false, error: "Failed to fetch treatment" };
  }
}

// Update a treatment for current user
export async function updateTreatment(
  id: number,
  data: {
    name?: string;
    description?: string;
    price?: string;
  }
) {
  try {
    const userId = await getCurrentUserId();

    const [updated] = await db
      .update(treatments)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(treatments.id, id),
        eq(treatments.userId, userId)
      ))
      .returning();

    revalidatePath("/dashboard/treatments");
    return { success: true, data: updated };
  } catch (error) {
    console.error("Error updating treatment:", error);
    return { success: false, error: "Failed to update treatment" };
  }
}

// Delete a treatment for current user
export async function deleteTreatment(id: number) {
  try {
    const userId = await getCurrentUserId();

    await db.delete(treatments).where(and(
      eq(treatments.id, id),
      eq(treatments.userId, userId)
    ));

    revalidatePath("/dashboard/treatments");
    return { success: true };
  } catch (error) {
    console.error("Error deleting treatment:", error);
    return { success: false, error: "Failed to delete treatment" };
  }
}
