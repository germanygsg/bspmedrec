import { pgTable, serial, text, varchar, date, timestamp, index } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  recordNumber: varchar("record_number", { length: 20 }).unique().notNull(),
  name: varchar("name", { length: 256 }).notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  address: text("address"),
  initialDiagnosis: text("initial_diagnosis"),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  nameIdx: index("patients_name_idx").on(table.name),
  createdAtIdx: index("patients_created_at_idx").on(table.createdAt),
  userIdIdx: index("patients_user_id_idx").on(table.userId),
  userIdRecordNumberUniqueIdx: index("patients_user_record_number_unique_idx").on(table.userId, table.recordNumber),
}));
