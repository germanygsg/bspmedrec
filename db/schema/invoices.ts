import { pgTable, serial, integer, varchar, timestamp, date, decimal, pgEnum, index, text } from "drizzle-orm/pg-core";
import { appointments } from "./appointments";
import { user } from "./auth";

export const invoiceStatusEnum = pgEnum("invoice_status", ["unpaid", "paid", "void"]);

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: varchar("invoice_number", { length: 20 }).unique().notNull(),
  appointmentId: integer("appointment_id").references(() => appointments.id).unique().notNull(),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  invoiceDate: date("invoice_date").notNull(),
  status: invoiceStatusEnum("status").default("unpaid"),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  appointmentIdIdx: index("invoices_appointment_id_idx").on(table.appointmentId),
  statusIdx: index("invoices_status_idx").on(table.status),
  createdAtIdx: index("invoices_created_at_idx").on(table.createdAt),
  userIdIdx: index("invoices_user_id_idx").on(table.userId),
  userIdInvoiceNumberUniqueIdx: index("invoices_user_invoice_number_unique_idx").on(table.userId, table.invoiceNumber),
}));
