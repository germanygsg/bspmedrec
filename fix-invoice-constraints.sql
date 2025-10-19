-- Fix Invoice Constraints for Multi-User Support
-- This script removes old constraints and adds proper multi-user constraints

-- Drop the old single-tenant invoice number constraint
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_invoice_number_key;

-- Drop any other old constraints that might conflict
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_invoice_number_unique;

-- Ensure the new multi-user constraint exists
ALTER TABLE invoices ADD CONSTRAINT invoices_user_invoice_number_unique UNIQUE(user_id, invoice_number);

-- Verify constraints on invoices table
SELECT
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
LEFT JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.table_name = 'invoices'
    AND tc.table_schema = 'public'
ORDER BY tc.constraint_type, tc.constraint_name;