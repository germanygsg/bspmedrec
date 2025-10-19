"use server";

import { db } from "@/db";
import {
  patients,
  treatments,
  appointments,
  invoices,
  appointmentTreatments,
  user,
  session,
  account,
  verification
} from "@/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { logger } from "@/lib/logger";

// Define types for each table
interface PatientData {
  id: number;
  recordNumber: string;
  name: string;
  dateOfBirth: string; // Already a string in database (date type)
  address: string | null;
  initialDiagnosis: string | null;
  createdAt: string;
}

interface TreatmentData {
  id: number;
  name: string;
  description: string | null;
  price: string;
  createdAt: string;
}

interface AppointmentData {
  id: number;
  patientId: number;
  appointmentDate: string;
  bloodPressure: string | null;
  respirationRate: number | null;
  heartRate: number | null;
  borgScale: number | null;
  status: "scheduled" | "completed" | "cancelled" | null;
  createdAt: string;
}

interface InvoiceData {
  id: number;
  invoiceNumber: string;
  appointmentId: number;
  totalAmount: string;
  invoiceDate: string;
  status: "unpaid" | "paid" | "void" | null;
  createdAt: string;
}

interface AppointmentTreatmentData {
  appointmentId: number;
  treatmentId: number;
  priceAtTime: string;
  notes: string | null;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SessionData {
  id: string;
  expiresAt: string;
  token: string;
  createdAt: string;
  updatedAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  userId: string;
}

interface AccountData {
  id: string;
  accountId: string;
  providerId: string;
  userId: string;
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  accessTokenExpiresAt: string | null;
  refreshTokenExpiresAt: string | null;
  scope: string | null;
  password: string | null;
  createdAt: string;
  updatedAt: string;
}

interface VerificationData {
  id: string;
  identifier: string;
  value: string;
  expiresAt: string;
  createdAt: string | null;
  updatedAt: string | null;
}

interface DatabaseExport {
  version: string;
  exportedAt: string;
  tables: {
    patients: PatientData[];
    treatments: TreatmentData[];
    appointments: AppointmentData[];
    invoices: InvoiceData[];
    appointmentTreatments: AppointmentTreatmentData[];
    users: UserData[];
    sessions: SessionData[];
    accounts: AccountData[];
    verifications: VerificationData[];
  };
}

export async function exportDatabase(): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    // Verify user is authenticated
    const sessionData = await auth.api.getSession({
      headers: await headers()
    });

    if (!sessionData?.user) {
      return { success: false, error: "Unauthorized" };
    }

    logger.info("Starting database export for user", { userId: sessionData.user.id });

    // Export all data from each table
    const [
      patientsData,
      treatmentsData,
      appointmentsData,
      invoicesData,
      appointmentTreatmentsData,
      usersData,
      sessionsData,
      accountsData,
      verificationsData
    ] = await Promise.all([
      db.select().from(patients),
      db.select().from(treatments),
      db.select().from(appointments),
      db.select().from(invoices),
      db.select().from(appointmentTreatments),
      db.select().from(user),
      db.select().from(session),
      db.select().from(account),
      db.select().from(verification)
    ]);

    // Convert data to proper format (Date objects to strings)
    const formattedPatientsData = patientsData.map(p => ({
      ...p,
      dateOfBirth: p.dateOfBirth, // Already a string from database date type
      createdAt: p.createdAt.toISOString()
    }));

    const formattedTreatmentsData = treatmentsData.map(t => ({
      ...t,
      createdAt: t.createdAt.toISOString()
    }));

    const formattedAppointmentsData = appointmentsData.map(a => ({
      ...a,
      appointmentDate: a.appointmentDate.toISOString(),
      createdAt: a.createdAt.toISOString()
    }));

    const formattedInvoicesData = invoicesData.map(i => ({
      ...i,
      createdAt: i.createdAt.toISOString()
    }));

    const formattedUsersData = usersData.map(u => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString()
    }));

    const formattedSessionsData = sessionsData.map(s => ({
      ...s,
      expiresAt: s.expiresAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString()
    }));

    const formattedAccountsData = accountsData.map(a => ({
      ...a,
      accessTokenExpiresAt: a.accessTokenExpiresAt?.toISOString() || null,
      refreshTokenExpiresAt: a.refreshTokenExpiresAt?.toISOString() || null,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString()
    }));

    const formattedVerificationsData = verificationsData.map(v => ({
      ...v,
      expiresAt: v.expiresAt.toISOString(),
      createdAt: v.createdAt?.toISOString() || null,
      updatedAt: v.updatedAt?.toISOString() || null
    }));

    const exportData: DatabaseExport = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      tables: {
        patients: formattedPatientsData,
        treatments: formattedTreatmentsData,
        appointments: formattedAppointmentsData,
        invoices: formattedInvoicesData,
        appointmentTreatments: appointmentTreatmentsData,
        users: formattedUsersData,
        sessions: formattedSessionsData,
        accounts: formattedAccountsData,
        verifications: formattedVerificationsData
      }
    };

    // Convert to JSON string with pretty formatting
    const jsonData = JSON.stringify(exportData, null, 2);

    logger.info("Database export completed successfully");
    return { success: true, data: jsonData };

  } catch (error) {
    logger.error("Database export failed:", error instanceof Error ? error : new Error(String(error)));
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}

export async function importDatabase(jsonData: string): Promise<{ success: boolean; error?: string; importedCounts?: Record<string, number> }> {
  try {
    // Verify user is authenticated
    const sessionData = await auth.api.getSession({
      headers: await headers()
    });

    if (!sessionData?.user) {
      return { success: false, error: "Unauthorized" };
    }

    logger.info("Starting database import for user", { userId: sessionData.user.id });

    // Parse and validate JSON data
    let importData: DatabaseExport;
    try {
      importData = JSON.parse(jsonData);
    } catch {
      return { success: false, error: "Invalid JSON format" };
    }

    // Validate import data structure
    if (!importData.version || !importData.tables) {
      return { success: false, error: "Invalid import data format" };
    }

    const importedCounts: Record<string, number> = {};

    // Import data in correct order to handle foreign key constraints
    const importOrder = [
      { name: "users", table: user, data: importData.tables.users },
      { name: "treatments", table: treatments, data: importData.tables.treatments },
      { name: "patients", table: patients, data: importData.tables.patients },
      { name: "appointments", table: appointments, data: importData.tables.appointments },
      { name: "appointmentTreatments", table: appointmentTreatments, data: importData.tables.appointmentTreatments },
      { name: "invoices", table: invoices, data: importData.tables.invoices },
      { name: "sessions", table: session, data: importData.tables.sessions },
      { name: "accounts", table: account, data: importData.tables.accounts },
      { name: "verifications", table: verification, data: importData.tables.verifications }
    ];

    // Begin transaction
    await db.transaction(async (tx) => {
      for (const { name, table, data } of importOrder) {
        if (!data || !Array.isArray(data)) continue;

        // Clear existing data
        await tx.delete(table);

        // Insert new data
        if (data.length > 0) {
          await tx.insert(table).values(data);
          importedCounts[name] = data.length;
        } else {
          importedCounts[name] = 0;
        }
      }
    });

    logger.info("Database import completed successfully", { importedCounts });
    return { success: true, importedCounts };

  } catch (error) {
    logger.error("Database import failed:", error instanceof Error ? error : new Error(String(error)));
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred"
    };
  }
}