import { pgTable, serial, integer, varchar, timestamp, pgEnum, index, text } from "drizzle-orm/pg-core";
import { patients } from "./patients";
import { operators } from "./operators";
import { user } from "./auth";

export const appointmentStatusEnum = pgEnum("appointment_status", ["scheduled", "completed", "cancelled"]);

export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").references(() => patients.id).notNull(),
  operatorId: text("operator_id").references(() => operators.id),
  appointmentDate: timestamp("appointment_date").defaultNow().notNull(),
  bloodPressure: varchar("blood_pressure", { length: 10 }),
  respirationRate: integer("respiration_rate"),
  heartRate: integer("heart_rate"),
  borgScale: integer("borg_scale"),
  treatmentNotes: text("treatment_notes"),
  treatmentPrice: varchar("treatment_price"), // Legacy field for backward compatibility
  status: appointmentStatusEnum("status").default("completed"),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  patientIdIdx: index("appointments_patient_id_idx").on(table.patientId),
  operatorIdIdx: index("appointments_operator_id_idx").on(table.operatorId),
  appointmentDateIdx: index("appointments_date_idx").on(table.appointmentDate),
  createdAtIdx: index("appointments_created_at_idx").on(table.createdAt),
  userIdIdx: index("appointments_user_id_idx").on(table.userId),
}));
