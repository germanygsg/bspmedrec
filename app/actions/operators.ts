"use server";

import { db, operators } from "@/db";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/session";

export async function getOperators() {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select()
      .from(operators)
      .where(and(
        eq(operators.userId, userId),
        eq(operators.isActive, true)
      ))
      .orderBy(operators.name);

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching operators:", error);
    return { success: false, error: "Failed to fetch operators", data: [] };
  }
}

export async function getAllOperators() {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select()
      .from(operators)
      .where(eq(operators.userId, userId))
      .orderBy(operators.name);

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching all operators:", error);
    return { success: false, error: "Failed to fetch operators", data: [] };
  }
}

export async function createOperator(data: {
  name: string;
  specialization?: string;
  email?: string;
  phone?: string;
}) {
  try {
    const userId = await getCurrentUserId();
    // Generate unique operator ID
    const operatorId = `operator_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const [newOperator] = await db
      .insert(operators)
      .values({
        id: operatorId,
        name: data.name,
        specialization: data.specialization,
        email: data.email,
        phone: data.phone,
        userId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    revalidatePath("/dashboard/settings");
    return { success: true, operator: newOperator };
  } catch (error) {
    console.error("Error creating operator:", error);
    return { success: false, error: "Failed to create operator" };
  }
}

export async function updateOperator(id: string, data: {
  name?: string;
  specialization?: string;
}) {
  try {
    const userId = await getCurrentUserId();

    const [updated] = await db
      .update(operators)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(operators.id, id),
        eq(operators.userId, userId)
      ))
      .returning();

    revalidatePath("/dashboard/settings");
    return { success: true, operator: updated };
  } catch (error) {
    console.error("Error updating operator:", error);
    return { success: false, error: "Failed to update operator" };
  }
}

export async function deleteOperator(id: string) {
  try {
    const userId = await getCurrentUserId();

    // Check if operator is being used in any appointments
    const { appointments } = await import("@/db/schema/appointments");
    const { count } = await import("drizzle-orm");
    const appointmentCount = await db
      .select({ count: count() })
      .from(appointments)
      .where(and(
        eq(appointments.operatorId, id),
        eq(appointments.userId, userId)
      ));

    if (appointmentCount[0]?.count > 0) {
      return { success: false, error: "Cannot delete operator that is assigned to appointments" };
    }

    // Soft delete by setting isActive to false
    const [result] = await db
      .update(operators)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(
        eq(operators.id, id),
        eq(operators.userId, userId)
      ))
      .returning();

    if (result) {
      revalidatePath("/dashboard/settings");
      return { success: true };
    } else {
      return { success: false, error: "Operator not found or already inactive" };
    }
  } catch (error) {
    console.error("Error deleting operator:", error);
    return { success: false, error: "Failed to delete operator" };
  }
}

export async function getOperatorById(id: string) {
  try {
    const userId = await getCurrentUserId();

    const [operator] = await db
      .select()
      .from(operators)
      .where(and(
        eq(operators.id, id),
        eq(operators.userId, userId)
      ))
      .limit(1);

    if (operator) {
      return { success: true, operator };
    } else {
      return { success: false, error: "Operator not found" };
    }
  } catch (error) {
    console.error("Error fetching operator:", error);
    return { success: false, error: "Failed to fetch operator" };
  }
}

export async function reactivateOperator(id: string) {
  try {
    const userId = await getCurrentUserId();

    const [result] = await db
      .update(operators)
      .set({ isActive: true, updatedAt: new Date() })
      .where(and(
        eq(operators.id, id),
        eq(operators.userId, userId)
      ))
      .returning();

    if (result) {
      revalidatePath("/dashboard/settings");
      return { success: true };
    } else {
      return { success: false, error: "Operator not found or already active" };
    }
  } catch (error) {
    console.error("Error reactivating operator:", error);
    return { success: false, error: "Failed to reactivate operator" };
  }
}

export async function permanentlyDeleteOperator(id: string) {
  try {
    const userId = await getCurrentUserId();

    // Check if operator is being used in any appointments
    const { appointments } = await import("@/db/schema/appointments");
    const { count } = await import("drizzle-orm");
    const appointmentCount = await db
      .select({ count: count() })
      .from(appointments)
      .where(and(
        eq(appointments.operatorId, id),
        eq(appointments.userId, userId)
      ));

    if (appointmentCount[0]?.count > 0) {
      return { success: false, error: "Cannot delete operator that is assigned to appointments" };
    }

    // Perform hard delete
    const [result] = await db
      .delete(operators)
      .where(and(
        eq(operators.id, id),
        eq(operators.userId, userId)
      ))
      .returning();

    if (result) {
      revalidatePath("/dashboard/settings");
      return { success: true };
    } else {
      return { success: false, error: "Operator not found" };
    }
  } catch (error) {
    console.error("Error permanently deleting operator:", error);
    return { success: false, error: "Failed to delete operator" };
  }
}