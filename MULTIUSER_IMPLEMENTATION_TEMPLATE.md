# Multi-User Implementation Template

## Pattern for Updating Server Actions

### 1. Add Imports
```typescript
import { getCurrentUserId } from "@/lib/session";
import { and } from "drizzle-orm";
```

### 2. Create Functions - Add User ID
```typescript
export async function create(data: {...}) {
  try {
    const userId = await getCurrentUserId();

    const [result] = await db.insert(tableName).values({
      ...data,
      userId, // Add user ownership
    }).returning();

    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: "Failed to create" };
  }
}
```

### 3. Read Functions - Filter by User
```typescript
export async function getAll() {
  try {
    const userId = await getCurrentUserId();

    const result = await db.select()
      .from(tableName)
      .where(eq(tableName.userId, userId));

    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: "Failed to fetch" };
  }
}
```

### 4. Read Single - Verify Ownership
```typescript
export async function getById(id: number) {
  try {
    const userId = await getCurrentUserId();

    const [result] = await db.select()
      .from(tableName)
      .where(and(
        eq(tableName.id, id),
        eq(tableName.userId, userId)
      ));

    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: "Failed to fetch" };
  }
}
```

### 5. Update Functions - Verify Ownership
```typescript
export async function update(id: number, data: {...}) {
  try {
    const userId = await getCurrentUserId();

    const [result] = await db.update(tableName)
      .set({ ...data, updatedAt: new Date() })
      .where(and(
        eq(tableName.id, id),
        eq(tableName.userId, userId)
      ))
      .returning();

    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: "Failed to update" };
  }
}
```

### 6. Delete Functions - Verify Ownership
```typescript
export async function remove(id: number) {
  try {
    const userId = await getCurrentUserId();

    await db.delete(tableName)
      .where(and(
        eq(tableName.id, id),
        eq(tableName.userId, userId)
      ));

    return { success: true };
  } catch (error) {
    return { success: false, error: "Failed to delete" };
  }
}
```

### 7. Joins - Filter All Tables by User
```typescript
// For complex queries with joins, filter all related tables
export async function getComplexData() {
  try {
    const userId = await getCurrentUserId();

    const result = await db
      .select({
        main: mainTable,
        related: relatedTable,
      })
      .from(mainTable)
      .leftJoin(relatedTable, and(
        eq(mainTable.relatedId, relatedTable.id),
        eq(relatedTable.userId, userId)
      ))
      .where(eq(mainTable.userId, userId));

    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: "Failed to fetch" };
  }
}
```

## Files Updated So Far
- ✅ `app/actions/patients.ts` - Complete
- 🔄 `app/actions/appointments.ts` - Partially updated (create, get all, get by id, get by patient, update status)
- ⏳ `app/actions/invoices.ts` - Pending
- ⏳ `app/actions/treatments.ts` - Pending
- ⏳ `app/actions/operators.ts` - Pending

## Additional Functions in Appointments to Update
- `deleteAppointment()` - Add user verification for related invoices
- `getAppointmentsThisMonth()` - Filter by user
- `getAppointmentsByMonth()` - Filter by user
- `updateTreatmentNotes()` - Verify appointment ownership
- `updateAppointmentNotes()` - Verify appointment ownership

## Complex Scenarios to Handle
1. **Delete Protection**: When deleting, check related data also belongs to user
2. **Joins**: Filter all joined tables by the same user ID
3. **Reporting**: All statistics should be user-specific
4. **Unique Constraints**: User-specific uniqueness (user_id + business_key)