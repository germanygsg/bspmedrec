"use server";

import { db, invoices, appointments, appointmentTreatments, patients, treatments, operators } from "@/db";
import { eq, desc, sql, ilike, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/session";

// Generate unique invoice number per user
async function generateInvoiceNumber(): Promise<string> {
  const userId = await getCurrentUserId();
  const year = new Date().getFullYear();

  const lastInvoice = await db
    .select({ invoiceNumber: invoices.invoiceNumber })
    .from(invoices)
    .where(and(
      eq(invoices.userId, userId),
      ilike(invoices.invoiceNumber, `INV-${year}-%`)
    ))
    .orderBy(desc(invoices.invoiceNumber))
    .limit(1);

  if (lastInvoice.length === 0) {
    return `INV-${year}-00001`;
  }

  const lastNumber = parseInt(lastInvoice[0].invoiceNumber.split('-')[2]);
  const nextNumber = (lastNumber + 1).toString().padStart(5, '0');
  return `INV-${year}-${nextNumber}`;
}

// Generate invoice from appointment for current user
export async function generateInvoice(appointmentId: number) {
  try {
    const userId = await getCurrentUserId();

    // Verify appointment belongs to current user
    const [appointment] = await db
      .select()
      .from(appointments)
      .where(and(
        eq(appointments.id, appointmentId),
        eq(appointments.userId, userId)
      ))
      .limit(1);

    if (!appointment) {
      return {
        success: false,
        error: "Appointment not found or access denied",
      };
    }

    // Check if invoice already exists for this appointment for current user
    const existingInvoice = await db
      .select()
      .from(invoices)
      .where(and(
        eq(invoices.appointmentId, appointmentId),
        eq(invoices.userId, userId)
      ))
      .limit(1);

    if (existingInvoice.length > 0) {
      return {
        success: false,
        error: "Invoice already exists for this appointment",
      };
    }

    // Get appointment treatments and calculate total
    const appointmentTreatmentsData = await db
      .select({
        priceAtTime: appointmentTreatments.priceAtTime,
      })
      .from(appointmentTreatments)
      .innerJoin(appointments, eq(appointmentTreatments.appointmentId, appointments.id))
      .where(and(
        eq(appointmentTreatments.appointmentId, appointmentId),
        eq(appointments.userId, userId)
      ));

    const totalAmount = appointmentTreatmentsData.reduce(
      (sum, item) => sum + parseFloat(item.priceAtTime),
      0
    );

    const invoiceNumber = await generateInvoiceNumber();

    const [invoice] = await db
      .insert(invoices)
      .values({
        invoiceNumber,
        appointmentId,
        totalAmount: totalAmount.toFixed(2),
        invoiceDate: new Date().toISOString().split('T')[0],
        status: "unpaid",
        userId,
      })
      .returning();

    revalidatePath("/dashboard/invoices");
    revalidatePath("/dashboard/appointments");
    return { success: true, data: invoice };
  } catch (error) {
    console.error("Error generating invoice:", error);
    return { success: false, error: "Failed to generate invoice" };
  }
}

// Get all invoices with patient and appointment details
export async function getInvoices(startDate?: Date, endDate?: Date) {
  try {
    const userId = await getCurrentUserId();

    // Build where conditions
    const whereConditions = [eq(invoices.userId, userId)];

    // Apply date filters if provided
    if (startDate && endDate) {
      whereConditions.push(
        sql`${invoices.invoiceDate} >= ${startDate} AND ${invoices.invoiceDate} <= ${endDate}`
      );
    } else if (startDate) {
      whereConditions.push(sql`${invoices.invoiceDate} >= ${startDate}`);
    }

    const result = await db
      .select({
        invoice: invoices,
        appointment: appointments,
        patient: patients,
        operator: operators,
      })
      .from(invoices)
      .leftJoin(appointments, eq(invoices.appointmentId, appointments.id))
      .leftJoin(patients, and(
        eq(appointments.patientId, patients.id),
        eq(patients.userId, userId)
      ))
      .leftJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .where(and(...whereConditions))
      .orderBy(desc(invoices.createdAt));

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return { success: false, error: "Failed to fetch invoices", data: [] };
  }
}

// Get a single invoice by ID with full details
export async function getInvoiceById(id: number) {
  try {
    const userId = await getCurrentUserId();

    const [invoice] = await db
      .select({
        invoice: invoices,
        appointment: appointments,
        patient: patients,
        operator: operators,
      })
      .from(invoices)
      .leftJoin(appointments, eq(invoices.appointmentId, appointments.id))
      .leftJoin(patients, and(
        eq(appointments.patientId, patients.id),
        eq(patients.userId, userId)
      ))
      .leftJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .where(and(
        eq(invoices.id, id),
        eq(invoices.userId, userId)
      ));

    if (!invoice) {
      return { success: false, error: "Invoice not found" };
    }

    // Get treatments for this invoice's appointment
    const appointmentTreatmentsData = await db
      .select({
        treatment: treatments,
        priceAtTime: appointmentTreatments.priceAtTime,
        notes: appointmentTreatments.notes,
      })
      .from(appointmentTreatments)
      .leftJoin(treatments, eq(appointmentTreatments.treatmentId, treatments.id))
      .where(eq(appointmentTreatments.appointmentId, invoice.appointment!.id));

    return {
      success: true,
      data: {
        ...invoice,
        treatments: appointmentTreatmentsData,
      },
    };
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return { success: false, error: "Failed to fetch invoice" };
  }
}

// Update invoice status
export async function updateInvoiceStatus(
  id: number,
  status: "unpaid" | "paid" | "void"
) {
  try {
    const userId = await getCurrentUserId();

    const [updated] = await db
      .update(invoices)
      .set({ status })
      .where(and(
        eq(invoices.id, id),
        eq(invoices.userId, userId)
      ))
      .returning();

    revalidatePath("/dashboard/invoices");
    return { success: true, data: updated };
  } catch (error) {
    console.error("Error updating invoice:", error);
    return { success: false, error: "Failed to update invoice" };
  }
}

// Delete an invoice
export async function deleteInvoice(id: number) {
  try {
    const userId = await getCurrentUserId();

    await db.delete(invoices).where(and(
      eq(invoices.id, id),
      eq(invoices.userId, userId)
    ));
    revalidatePath("/dashboard/invoices");
    return { success: true };
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return { success: false, error: "Failed to delete invoice" };
  }
}

// Get invoice by appointment ID
export async function getInvoiceByAppointmentId(appointmentId: number) {
  try {
    const userId = await getCurrentUserId();

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(
        eq(invoices.appointmentId, appointmentId),
        eq(invoices.userId, userId)
      ))
      .limit(1);

    if (!invoice) {
      return { success: false, error: "Invoice not found", data: null };
    }

    return { success: true, data: invoice };
  } catch (error) {
    console.error("Error fetching invoice by appointment:", error);
    return { success: false, error: "Failed to fetch invoice", data: null };
  }
}

// Get total revenue for current month
export async function getRevenueThisMonth() {
  try {
    const userId = await getCurrentUserId();
    const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

    const [result] = await db
      .select({ total: sql<number>`COALESCE(SUM(CAST(${invoices.totalAmount} AS DECIMAL)), 0)` })
      .from(invoices)
      .where(and(
        eq(invoices.userId, userId),
        sql`${invoices.invoiceDate} >= ${firstDayOfMonth} AND ${invoices.status} = 'paid'`
      ));

    return { success: true, data: Number(result.total) };
  } catch (error) {
    console.error("Error fetching revenue:", error);
    return { success: false, error: "Failed to fetch revenue", data: 0 };
  }
}

// Get revenue per month for the last 12 months
export async function getRevenueByMonth() {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select({
        month: sql<string>`TO_CHAR(${invoices.invoiceDate}, 'YYYY-MM')`,
        revenue: sql<number>`COALESCE(SUM(CAST(${invoices.totalAmount} AS DECIMAL)), 0)`,
      })
      .from(invoices)
      .where(and(
        eq(invoices.userId, userId),
        sql`${invoices.invoiceDate} >= NOW() - INTERVAL '12 months' AND ${invoices.status} = 'paid'`
      ))
      .groupBy(sql`TO_CHAR(${invoices.invoiceDate}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${invoices.invoiceDate}, 'YYYY-MM')`);

    return { success: true, data: result };
  } catch (error) {
    console.error("Error fetching revenue by month:", error);
    return { success: false, error: "Failed to fetch data", data: [] };
  }
}
