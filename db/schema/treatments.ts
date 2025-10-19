import { pgTable, serial, varchar, text, decimal, timestamp, index } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const treatments = pgTable("treatments", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 256 }).notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  userId: text("user_id").references(() => user.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index("treatments_user_id_idx").on(table.userId),
  userIdNameUniqueIdx: index("treatments_user_name_unique_idx").on(table.userId, table.name),
}));
