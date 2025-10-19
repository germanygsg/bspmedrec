-- Production Database Schema Fix
-- This script ensures all required columns and constraints exist for multi-user functionality

-- Check and add missing columns to patients table
DO $$
BEGIN
    -- Add record_number if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='patients' AND column_name='record_number'
    ) THEN
        ALTER TABLE patients ADD COLUMN record_number VARCHAR(20);
    END IF;

    -- Add user_id if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='patients' AND column_name='user_id'
    ) THEN
        ALTER TABLE patients ADD COLUMN user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE;
    END IF;

    -- Add updated_at if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='patients' AND column_name='updated_at'
    ) THEN
        ALTER TABLE patients ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
    END IF;
END $$;

-- Check and add missing columns to appointments table
DO $$
BEGIN
    -- Add user_id if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='appointments' AND column_name='user_id'
    ) THEN
        ALTER TABLE appointments ADD COLUMN user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE;
    END IF;

    -- Add updated_at if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='appointments' AND column_name='updated_at'
    ) THEN
        ALTER TABLE appointments ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
    END IF;
END $$;

-- Check and add missing columns to invoices table
DO $$
BEGIN
    -- Add user_id if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='invoices' AND column_name='user_id'
    ) THEN
        ALTER TABLE invoices ADD COLUMN user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE;
    END IF;

    -- Add updated_at if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='invoices' AND column_name='updated_at'
    ) THEN
        ALTER TABLE invoices ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
    END IF;
END $$;

-- Check and add missing columns to treatments table
DO $$
BEGIN
    -- Add user_id if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='treatments' AND column_name='user_id'
    ) THEN
        ALTER TABLE treatments ADD COLUMN user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE;
    END IF;

    -- Add updated_at if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='treatments' AND column_name='updated_at'
    ) THEN
        ALTER TABLE treatments ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
    END IF;
END $$;

-- Check and add missing columns to operators table
DO $$
BEGIN
    -- Add user_id if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='operators' AND column_name='user_id'
    ) THEN
        ALTER TABLE operators ADD COLUMN user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE;
    END IF;

    -- Add updated_at if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='operators' AND column_name='updated_at'
    ) THEN
        ALTER TABLE operators ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
    END IF;
END $$;

-- Create a system user if it doesn't exist for existing data
INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
VALUES ('system-user', 'System User', 'system@medrec.local', true, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Populate missing user_id fields with system user
UPDATE patients SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE appointments SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE invoices SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE treatments SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE operators SET user_id = 'system-user' WHERE user_id IS NULL;

-- Populate missing record_number fields
UPDATE patients
SET record_number = 'PT-' || TO_CHAR(created_at, 'YYYY') || '-' || LPAD(id::text, 4, '0')
WHERE record_number IS NULL;

-- Make columns NOT NULL after populating
ALTER TABLE patients ALTER COLUMN record_number SET NOT NULL;
ALTER TABLE patients ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE appointments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE invoices ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE treatments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE operators ALTER COLUMN user_id SET NOT NULL;

-- Drop old constraints if they exist
ALTER TABLE patients DROP CONSTRAINT IF EXISTS patients_record_number_unique;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_invoice_number_unique;
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_name_unique;
ALTER TABLE operators DROP CONSTRAINT IF EXISTS operators_email_unique;

-- Add proper multi-user constraints
ALTER TABLE patients ADD CONSTRAINT patients_user_record_number_unique UNIQUE(user_id, record_number);
ALTER TABLE invoices ADD CONSTRAINT invoices_user_invoice_number_unique UNIQUE(user_id, invoice_number);
ALTER TABLE treatments ADD CONSTRAINT treatments_user_name_unique UNIQUE(user_id, name);
ALTER TABLE operators ADD CONSTRAINT operators_user_email_unique UNIQUE(user_id, email);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS patients_user_record_number_unique_idx ON patients(user_id, record_number);
CREATE INDEX IF NOT EXISTS appointments_user_id_idx ON appointments(user_id);
CREATE INDEX IF NOT EXISTS invoices_user_invoice_number_unique_idx ON invoices(user_id, invoice_number);
CREATE INDEX IF NOT EXISTS treatments_user_name_unique_idx ON treatments(user_id, name);
CREATE INDEX IF NOT EXISTS operators_user_email_unique_idx ON operators(user_id, email);

-- Verify the schema is correct
SELECT
    table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name IN ('patients', 'appointments', 'invoices', 'treatments', 'operators')
    AND column_name IN ('record_number', 'user_id', 'updated_at')
ORDER BY table_name, column_name;