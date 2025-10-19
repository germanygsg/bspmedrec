-- Fix All Database Constraints for Multi-User Support
-- This script removes old single-tenant constraints and adds proper multi-user constraints

-- Fix patients table constraints
ALTER TABLE patients DROP CONSTRAINT IF EXISTS patients_record_number_key;
ALTER TABLE patients DROP CONSTRAINT IF EXISTS patients_record_number_unique;
ALTER TABLE patients ADD CONSTRAINT patients_user_record_number_unique UNIQUE(user_id, record_number);

-- Fix invoices table constraints
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_invoice_number_key;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_invoice_number_unique;
ALTER TABLE invoices ADD CONSTRAINT invoices_user_invoice_number_unique UNIQUE(user_id, invoice_number);

-- Fix treatments table constraints (treatment names should be unique per user)
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_name_key;
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_name_unique;
ALTER TABLE treatments ADD CONSTRAINT treatments_user_name_unique UNIQUE(user_id, name);

-- Fix operators table constraints (operator emails should be unique per user)
ALTER TABLE operators DROP CONSTRAINT IF EXISTS operators_email_key;
ALTER TABLE operators DROP CONSTRAINT IF EXISTS operators_email_unique;
ALTER TABLE operators ADD CONSTRAINT operators_user_email_unique UNIQUE(user_id, email);

-- Fix appointment deletion to respect user ownership
-- Note: Appointments don't need unique constraints since they use auto-increment IDs
-- But we need to ensure user_id filtering is working correctly in deletion operations

-- Verify all constraints are properly set up
SELECT
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    string_agg(kcu.column_name, ', ') AS columns
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
WHERE tc.table_name IN ('patients', 'invoices', 'treatments', 'operators')
    AND tc.table_schema = 'public'
    AND tc.constraint_type = 'UNIQUE'
GROUP BY tc.table_name, tc.constraint_name, tc.constraint_type
ORDER BY tc.table_name, tc.constraint_name;

-- Show current unique constraints for verification
-- Patients: should have (user_id, record_number) composite unique
-- Invoices: should have (user_id, invoice_number) composite unique
-- Treatments: should have (user_id, name) composite unique
-- Operators: should have (user_id, email) composite unique