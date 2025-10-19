import { pgTable, text, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const operators = pgTable("operators", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").unique(),
  phone: text("phone"),
  specialization: text("specialization"),
  isActive: boolean("is_active").default(true).notNull(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("operators_user_id_idx").on(table.userId),
  userIdEmailUniqueIdx: index("operators_user_email_unique_idx").on(table.userId, table.email),
}));

export type Operator = typeof operators.$inferSelect;
export type NewOperator = typeof operators.$inferInsert;