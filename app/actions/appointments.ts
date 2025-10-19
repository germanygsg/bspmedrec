"use server";

import { db, appointments, appointmentTreatments, patients, treatments, invoices, operators } from "@/db";
import { eq, desc, sql, gte, and, SQL } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/session";

// Create a new appointment with treatments for current user
export async function createAppointment(data: {
  patientId: number;
  operatorId?: string;
  appointmentDate: Date;
  bloodPressure?: string;
  respirationRate?: number;
  heartRate?: number;
  borgScale?: number;
  treatmentIds: number[];
  status?: "scheduled" | "completed" | "cancelled";
}) {
  try {
    const userId = await getCurrentUserId();

    // Start a transaction
    const [appointment] = await db
      .insert(appointments)
      .values({
        patientId: data.patientId,
        operatorId: data.operatorId,
        appointmentDate: data.appointmentDate,
        bloodPressure: data.bloodPressure,
        respirationRate: data.respirationRate,
        heartRate: data.heartRate,
        borgScale: data.borgScale,
        status: data.status || "completed",
        userId,
      })
      .returning();

    // Add treatments to the appointment
    if (data.treatmentIds.length > 0) {
      // Get current prices for treatments for current user
      const treatmentPrices = await db
        .select()
        .from(treatments)
        .where(and(
          eq(treatments.userId, userId),
          sql`${treatments.id} IN (${sql.join(data.treatmentIds.map(id => sql`${id}`), sql`, `)})`
        ));

      const appointmentTreatmentValues = treatmentPrices.map((treatment) => ({
        appointmentId: appointment.id,
        treatmentId: treatment.id,
        priceAtTime: treatment.price,
      }));

      await db.insert(appointmentTreatments).values(appointmentTreatmentValues);
    }

    revalidatePath("/dashboard/appointments");
    revalidatePath(`/dashboard/patients/${data.patientId}`);
    return { success: true, data: appointment };
  } catch (error) {
    console.error("Error creating appointment:", error);
    return { success: false, error: "Failed to create appointment" };
  }
}

// Get all appointments with patient and treatment details for current user
export async function getAppointments(startDate?: Date, endDate?: Date) {
  try {
    const userId = await getCurrentUserId();

    // Build where conditions
    const whereConditions: (SQL | unknown)[] = [eq(appointments.userId, userId)];

    if (startDate && endDate) {
      whereConditions.push(
        sql`${appointments.appointmentDate} >= ${startDate} AND ${appointments.appointmentDate} <= ${endDate}`
      );
    } else if (startDate) {
      whereConditions.push(gte(appointments.appointmentDate, startDate));
    }

    const result = await db
      .select({
        appointment: {
          id: appointments.id,
          patientId: appointments.patientId,
          operatorId: appointments.operatorId,
          appointmentDate: appointments.appointmentDate,
          bloodPressure: appointments.bloodPressure,
          respirationRate: appointments.respirationRate,
          heartRate: appointments.heartRate,
          borgScale: appointments.borgScale,
          treatmentNotes: appointments.treatmentNotes,
          treatmentPrice: appointments.treatmentPrice,
          status: appointments.status,
          createdAt: appointments.createdAt,
        },
        patient: patients,
        operator: operators,
      })
      .from(appointments)
      .leftJoin(patients, and(
        eq(appointments.patientId, patients.id),
        eq(patients.userId, userId)
      ))
      .leftJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .where(and(...whereConditions as SQL[]))
      .orderBy(desc(appointments.appointmentDate));

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching appointments:", error);
    return { success: false, error: "Failed to fetch appointments", data: [] };
  }
}

// Get a single appointment by ID with all details for current user
export async function getAppointmentById(id: number) {
  try {
    const userId = await getCurrentUserId();

    const [appointment] = await db
      .select({
        appointment: appointments,
        patient: patients,
        operator: operators,
      })
      .from(appointments)
      .leftJoin(patients, and(
        eq(appointments.patientId, patients.id),
        eq(patients.userId, userId)
      ))
      .leftJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .where(and(
        eq(appointments.id, id),
        eq(appointments.userId, userId)
      ));

    if (!appointment) {
      return { success: false, error: "Appointment not found" };
    }

    // Get treatments for this appointment
    const appointmentTreatmentsData = await db
      .select({
        treatment: treatments,
        priceAtTime: appointmentTreatments.priceAtTime,
        notes: appointmentTreatments.notes,
      })
      .from(appointmentTreatments)
      .leftJoin(treatments, eq(appointmentTreatments.treatmentId, treatments.id))
      .where(eq(appointmentTreatments.appointmentId, id));

    return {
      success: true,
      data: {
        ...appointment,
        treatments: appointmentTreatmentsData,
      },
    };
  } catch (error) {
    console.error("Error fetching appointment:", error);
    return { success: false, error: "Failed to fetch appointment" };
  }
}

// Get appointments for a specific patient for current user
export async function getAppointmentsByPatientId(patientId: number) {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select()
      .from(appointments)
      .where(and(
        eq(appointments.patientId, patientId),
        eq(appointments.userId, userId)
      ))
      .orderBy(desc(appointments.appointmentDate));

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching patient appointments:", error);
    return { success: false, error: "Failed to fetch appointments", data: [] };
  }
}

// Update appointment status for current user
export async function updateAppointmentStatus(
  id: number,
  status: "scheduled" | "completed" | "cancelled"
) {
  try {
    const userId = await getCurrentUserId();

    const [updated] = await db
      .update(appointments)
      .set({ status, updatedAt: new Date() })
      .where(and(
        eq(appointments.id, id),
        eq(appointments.userId, userId)
      ))
      .returning();

    revalidatePath("/dashboard/appointments");
    return { success: true, data: updated };
  } catch (error) {
    console.error("Error updating appointment:", error);
    return { success: false, error: "Failed to update appointment" };
  }
}

// Delete an appointment
export async function deleteAppointment(id: number) {
  try {
    const userId = await getCurrentUserId();

    // Check for related invoices that belong to current user
    const relatedInvoices = await db
      .select({ count: sql<number>`count(*)` })
      .from(invoices)
      .where(and(
        eq(invoices.appointmentId, id),
        eq(invoices.userId, userId)
      ));

    if (relatedInvoices[0].count > 0) {
      return {
        success: false,
        error: "Cannot delete appointment with existing invoices. Please delete the invoice first."
      };
    }

    // Delete associated treatments first
    await db.delete(appointmentTreatments).where(eq(appointmentTreatments.appointmentId, id));

    // Delete appointment (ensure it belongs to current user)
    const deleted = await db
      .delete(appointments)
      .where(and(
        eq(appointments.id, id),
        eq(appointments.userId, userId)
      ))
      .returning();

    if (deleted.length === 0) {
      return { success: false, error: "Appointment not found" };
    }

    revalidatePath("/dashboard/appointments");
    return { success: true };
  } catch (error) {
    console.error("Error deleting appointment:", error);
    return { success: false, error: "Failed to delete appointment" };
  }
}

// Get total appointments count for current month
export async function getAppointmentsThisMonth() {
  try {
    const userId = await getCurrentUserId();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(appointments)
      .where(and(
        eq(appointments.userId, userId),
        gte(appointments.appointmentDate, firstDayOfMonth)
      ));

    return { success: true, data: Number(result.count) };
  } catch (error) {
    console.error("Error fetching appointments count:", error);
    return { success: false, error: "Failed to fetch count", data: 0 };
  }
}

// Get appointments per month for the last 12 months
export async function getAppointmentsByMonth() {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select({
        month: sql<string>`TO_CHAR(${appointments.appointmentDate}, 'YYYY-MM')`,
        count: sql<number>`count(*)`,
      })
      .from(appointments)
      .where(and(
        eq(appointments.userId, userId),
        gte(
          appointments.appointmentDate,
          sql`NOW() - INTERVAL '12 months'`
        )
      ))
      .groupBy(sql`TO_CHAR(${appointments.appointmentDate}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${appointments.appointmentDate}, 'YYYY-MM')`);

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching appointments by month:", error);
    return { success: false, error: "Failed to fetch data", data: [] };
  }
}

// Update treatment notes for a specific appointment treatment
export async function updateTreatmentNotes(
  appointmentId: number,
  treatmentId: number,
  notes: string
) {
  try {
    await db
      .update(appointmentTreatments)
      .set({ notes })
      .where(
        sql`${appointmentTreatments.appointmentId} = ${appointmentId} AND ${appointmentTreatments.treatmentId} = ${treatmentId}`
      );

    revalidatePath(`/dashboard/appointments/${appointmentId}`);
    return { success: true };
  } catch (error) {
    console.error("Error updating treatment notes:", error);
    return { success: false, error: "Failed to update treatment notes" };
  }
}

// Update appointment treatment notes
export async function updateAppointmentNotes(
  appointmentId: number,
  notes: string
) {
  try {
    await db
      .update(appointments)
      .set({ treatmentNotes: notes })
      .where(eq(appointments.id, appointmentId));

    revalidatePath("/dashboard/appointments");
    revalidatePath(`/dashboard/appointments/${appointmentId}`);
    return { success: true };
  } catch (error) {
    console.error("Error updating appointment notes:", error);
    return { success: false, error: "Failed to update appointment notes" };
  }
}
