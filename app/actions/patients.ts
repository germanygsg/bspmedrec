"use server";

import { db, patients, appointments, invoices } from "@/db";
import { eq, desc, sql, or, ilike, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";
import { getCurrentUserId } from "@/lib/session";

// Generate unique record number per user
async function generateRecordNumber(): Promise<string> {
  const userId = await getCurrentUserId();
  const year = new Date().getFullYear();

  const lastPatient = await db
    .select({ recordNumber: patients.recordNumber })
    .from(patients)
    .where(and(
      eq(patients.userId, userId),
      ilike(patients.recordNumber, `PT-${year}-%`)
    ))
    .orderBy(desc(patients.recordNumber))
    .limit(1);

  if (lastPatient.length === 0) {
    return `PT-${year}-00001`;
  }

  const lastNumber = parseInt(lastPatient[0].recordNumber.split('-')[2]);
  const nextNumber = (lastNumber + 1).toString().padStart(5, '0');
  return `PT-${year}-${nextNumber}`;
}

// Create a new patient
export async function createPatient(data: {
  name: string;
  dateOfBirth: string;
  address?: string;
  initialDiagnosis?: string;
}) {
  try {
    const userId = await getCurrentUserId();
    const recordNumber = await generateRecordNumber();

    const [patient] = await db
      .insert(patients)
      .values({
        recordNumber,
        name: data.name,
        dateOfBirth: data.dateOfBirth,
        address: data.address,
        initialDiagnosis: data.initialDiagnosis,
        userId,
      })
      .returning();

    revalidatePath("/dashboard/patients");
    return { success: true, data: patient };
  } catch (error) {
    logger.error("Error creating patient", error as Error, { data });
    return { success: false, error: "Failed to create patient" };
  }
}

// Get all patients for current user
export async function getPatients(searchQuery?: string) {
  try {
    const userId = await getCurrentUserId();

    const whereConditions = [eq(patients.userId, userId)];

    if (searchQuery) {
      whereConditions.push(
        or(
          ilike(patients.name, `%${searchQuery}%`),
          ilike(patients.recordNumber, `%${searchQuery}%`)
        )!
      );
    }

    const result = await db
      .select()
      .from(patients)
      .where(and(...whereConditions))
      .orderBy(desc(patients.createdAt));

    return { success: true, data: result };
  } catch (error) {
    logger.error("Error fetching patients", error as Error, { searchQuery });
    return { success: false, error: "Failed to fetch patients", data: [] };
  }
}

// Get a single patient by ID for current user
export async function getPatientById(id: number) {
  try {
    const userId = await getCurrentUserId();

    const [patient] = await db
      .select()
      .from(patients)
      .where(and(
        eq(patients.id, id),
        eq(patients.userId, userId)
      ));

    if (!patient) {
      return { success: false, error: "Patient not found" };
    }

    return { success: true, data: patient };
  } catch (error) {
    logger.error("Error fetching patient", error as Error, { id });
    return { success: false, error: "Failed to fetch patient" };
  }
}

// Update a patient for current user
export async function updatePatient(
  id: number,
  data: {
    name?: string;
    dateOfBirth?: string;
    address?: string;
    initialDiagnosis?: string;
  }
) {
  try {
    const userId = await getCurrentUserId();

    const [updated] = await db
      .update(patients)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(patients.id, id),
        eq(patients.userId, userId)
      ))
      .returning();

    revalidatePath("/dashboard/patients");
    revalidatePath(`/dashboard/patients/${id}`);
    return { success: true, data: updated };
  } catch (error) {
    logger.error("Error updating patient", error as Error, { id, data });
    return { success: false, error: "Failed to update patient" };
  }
}

// Delete a patient for current user
export async function deletePatient(id: number) {
  try {
    const userId = await getCurrentUserId();

    // First verify patient belongs to current user
    const [patient] = await db
      .select()
      .from(patients)
      .where(and(
        eq(patients.id, id),
        eq(patients.userId, userId)
      ));

    if (!patient) {
      return { success: false, error: "Patient not found" };
    }

    // Check for related appointments that also belong to current user
    const relatedAppointments = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(and(
        eq(appointments.patientId, id),
        eq(appointments.userId, userId)
      ));

    if (relatedAppointments.length > 0) {
      // Check if any appointments have invoices that also belong to current user
      const appointmentIds = relatedAppointments.map(a => a.id);
      const relatedInvoices = await db
        .select({ count: sql<number>`count(*)` })
        .from(invoices)
        .where(and(
          sql`${invoices.appointmentId} IN (${sql.join(appointmentIds.map(id => sql`${id}`), sql`, `)})`,
          eq(invoices.userId, userId)
        ));

      if (relatedInvoices[0].count > 0) {
        return {
          success: false,
          error: `Cannot delete patient. Patient has ${relatedAppointments.length} appointment(s) with ${relatedInvoices[0].count} invoice(s). Please delete all invoices and appointments first.`
        };
      }

      return {
        success: false,
        error: `Cannot delete patient. Patient has ${relatedAppointments.length} appointment(s). Please delete all appointments first.`
      };
    }

    await db.delete(patients).where(and(
      eq(patients.id, id),
      eq(patients.userId, userId)
    ));
    revalidatePath("/dashboard/patients");
    return { success: true };
  } catch (error) {
    logger.error("Error deleting patient", error as Error, { id });
    return { success: false, error: "Failed to delete patient. Please ensure all related appointments and invoices are deleted first." };
  }
}

// Get new patients count for current month for current user
export async function getNewPatientsThisMonth() {
  try {
    const userId = await getCurrentUserId();
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstDayISO = firstDayOfMonth.toISOString();

    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(patients)
      .where(and(
        eq(patients.userId, userId),
        sql`${patients.createdAt} >= ${firstDayISO}`
      ));

    return { success: true, data: Number(result.count) };
  } catch (error) {
    logger.error("Error fetching new patients count", error as Error);
    return { success: false, error: "Failed to fetch count", data: 0 };
  }
}
