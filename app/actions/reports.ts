"use server";

import { db, invoices, appointments, operators, patients } from "@/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { getCurrentUserId } from "@/lib/session";

// Get operator performance report for a specific date range
export async function getOperatorReport(startDate?: Date, endDate?: Date) {
  try {
    const userId = await getCurrentUserId();
    let dateFilter = sql`1=1`;

    if (startDate && endDate) {
      dateFilter = sql`${appointments.appointmentDate} >= ${startDate} AND ${appointments.appointmentDate} <= ${endDate}`;
    } else if (startDate) {
      dateFilter = sql`${appointments.appointmentDate} >= ${startDate}`;
    }

    const result = await db
      .select({
        operator: operators,
        patientCount: sql<number>`COUNT(DISTINCT ${appointments.patientId})`,
        appointmentCount: sql<number>`COUNT(${appointments.id})`,
        invoiceCount: sql<number>`COUNT(${invoices.id})`,
        totalRevenue: sql<number>`COALESCE(SUM(${invoices.totalAmount}), 0)`,
        paidRevenue: sql<number>`COALESCE(SUM(CASE WHEN ${invoices.status} = 'paid' THEN ${invoices.totalAmount} ELSE 0 END), 0)`,
        averageRevenuePerInvoice: sql<number>`COALESCE(AVG(${invoices.totalAmount}), 0)`,
      })
      .from(appointments)
      .innerJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .leftJoin(invoices, eq(appointments.id, invoices.appointmentId))
      .where(and(
        eq(appointments.userId, userId),
        dateFilter,
        sql`${appointments.operatorId} IS NOT NULL`
      ))
      .groupBy(operators.id)
      .orderBy(desc(sql`COALESCE(SUM(${invoices.totalAmount}), 0)`));

    // Convert decimal values to numbers to prevent NaN issues
    const processedResult = result.map(item => ({
      ...item,
      patientCount: Number(item.patientCount) || 0,
      appointmentCount: Number(item.appointmentCount) || 0,
      invoiceCount: Number(item.invoiceCount) || 0,
      totalRevenue: Number(item.totalRevenue) || 0,
      paidRevenue: Number(item.paidRevenue) || 0,
      averageRevenuePerInvoice: Number(item.averageRevenuePerInvoice) || 0,
    }));

    return { success: true, data: processedResult };
  } catch (error) {
    console.error("Error generating operator report:", error);
    return { success: false, error: "Failed to generate operator report", data: [] };
  }
}

// Get operator monthly breakdown for the last 12 months
export async function getOperatorMonthlyReport(operatorId?: string) {
  try {
    const userId = await getCurrentUserId();
    const whereConditions = [
      eq(appointments.userId, userId),
      sql`${appointments.operatorId} IS NOT NULL`,
      sql`${appointments.appointmentDate} >= NOW() - INTERVAL '12 months'`
    ];

    if (operatorId) {
      whereConditions.push(eq(operators.id, operatorId));
    }

    const result = await db
      .select({
        month: sql<string>`TO_CHAR(${appointments.appointmentDate}, 'YYYY-MM')`,
        operatorId: operators.id,
        operatorName: operators.name,
        operatorSpecialization: operators.specialization,
        patientCount: sql<number>`COUNT(DISTINCT ${appointments.patientId})`,
        appointmentCount: sql<number>`COUNT(${appointments.id})`,
        invoiceCount: sql<number>`COUNT(${invoices.id})`,
        totalRevenue: sql<number>`COALESCE(SUM(${invoices.totalAmount}), 0)`,
        paidRevenue: sql<number>`COALESCE(SUM(CASE WHEN ${invoices.status} = 'paid' THEN ${invoices.totalAmount} ELSE 0 END), 0)`,
      })
      .from(appointments)
      .innerJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .leftJoin(invoices, eq(appointments.id, invoices.appointmentId))
      .where(and(...whereConditions))
      .groupBy(sql`TO_CHAR(${appointments.appointmentDate}, 'YYYY-MM')`, operators.id)
      .orderBy(sql`TO_CHAR(${appointments.appointmentDate}, 'YYYY-MM')`, operators.name);

    // Convert decimal values to numbers to prevent NaN issues
    const processedResult = result.map(item => ({
      ...item,
      patientCount: Number(item.patientCount) || 0,
      appointmentCount: Number(item.appointmentCount) || 0,
      invoiceCount: Number(item.invoiceCount) || 0,
      totalRevenue: Number(item.totalRevenue) || 0,
      paidRevenue: Number(item.paidRevenue) || 0,
    }));

    return { success: true, data: processedResult };
  } catch (error) {
    console.error("Error generating operator monthly report:", error);
    return { success: false, error: "Failed to generate monthly report", data: [] };
  }
}

// Get detailed operator report with individual invoices
export async function getOperatorDetailedReport(
  operatorId: string,
  startDate?: Date,
  endDate?: Date
) {
  try {
    const userId = await getCurrentUserId();
    let dateFilter = sql`1=1`;

    if (startDate && endDate) {
      dateFilter = sql`${appointments.appointmentDate} >= ${startDate} AND ${appointments.appointmentDate} <= ${endDate}`;
    } else if (startDate) {
      dateFilter = sql`${appointments.appointmentDate} >= ${startDate}`;
    }

    const result = await db
      .select({
        invoice: invoices,
        appointment: appointments,
        patient: patients,
        operator: operators,
      })
      .from(appointments)
      .innerJoin(operators, and(
        eq(appointments.operatorId, operators.id),
        eq(operators.userId, userId)
      ))
      .leftJoin(invoices, eq(appointments.id, invoices.appointmentId))
      .leftJoin(patients, and(
        eq(appointments.patientId, patients.id),
        eq(patients.userId, userId)
      ))
      .where(and(
        eq(appointments.userId, userId),
        dateFilter,
        eq(operators.id, operatorId)
      ))
      .orderBy(desc(appointments.appointmentDate));

    return { success: true, data: result };
  } catch (error) {
    console.error("Error generating detailed operator report:", error);
    return { success: false, error: "Failed to generate detailed report", data: [] };
  }
}