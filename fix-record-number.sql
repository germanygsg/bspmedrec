-- Fix missing record_number column in production database
-- This migration adds the missing record_number column to the patients table

-- Add record_number column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name='patients' AND column_name='record_number'
    ) THEN
        ALTER TABLE patients ADD COLUMN record_number VARCHAR(20);
    END IF;
END $$;

-- Populate record_number for existing records that don't have one
UPDATE patients
SET record_number = 'PT-' || TO_CHAR(created_at, 'YYYY') || '-' || LPAD(id::text, 4, '0')
WHERE record_number IS NULL;

-- Make the column NOT NULL after populating
ALTER TABLE patients ALTER COLUMN record_number SET NOT NULL;

-- Add unique constraint on record_number per user
ALTER TABLE patients ADD CONSTRAINT patients_user_record_number_unique UNIQUE(user_id, record_number);

-- Create index for performance
CREATE INDEX IF NOT EXISTS patients_user_record_number_unique_idx ON patients(user_id, record_number);

-- Verify the schema
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'patients' AND column_name = 'record_number';