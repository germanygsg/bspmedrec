-- Migration: Add user ownership to all data tables
-- This script adds userId fields and indexes for multi-user workspace isolation

-- First, add a default user to work with existing data
-- This should be replaced with actual admin user ID in production
INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
VALUES ('system-user', 'System User', 'system@medrec.local', true, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Add userId column to patients table
ALTER TABLE patients
ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Add userId column to appointments table
ALTER TABLE appointments
ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Add userId column to invoices table
ALTER TABLE invoices
ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Add userId column to treatments table
ALTER TABLE treatments
ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Add userId column to operators table
ALTER TABLE operators
ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES "user"(id) ON DELETE CASCADE;

-- Update existing records to belong to the system user
UPDATE patients SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE appointments SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE invoices SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE treatments SET user_id = 'system-user' WHERE user_id IS NULL;
UPDATE operators SET user_id = 'system-user' WHERE user_id IS NULL;

-- Make user_id NOT NULL after setting default values
ALTER TABLE patients ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE appointments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE invoices ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE treatments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE operators ALTER COLUMN user_id SET NOT NULL;

-- Create indexes for performance and data isolation
CREATE INDEX IF NOT EXISTS patients_user_id_idx ON patients(user_id);
CREATE INDEX IF NOT EXISTS patients_user_record_number_unique_idx ON patients(user_id, record_number);

CREATE INDEX IF NOT EXISTS appointments_user_id_idx ON appointments(user_id);

CREATE INDEX IF NOT EXISTS invoices_user_id_idx ON invoices(user_id);
CREATE INDEX IF NOT EXISTS invoices_user_invoice_number_unique_idx ON invoices(user_id, invoice_number);

CREATE INDEX IF NOT EXISTS treatments_user_id_idx ON treatments(user_id);
CREATE INDEX IF NOT EXISTS treatments_user_name_unique_idx ON treatments(user_id, name);

CREATE INDEX IF NOT EXISTS operators_user_id_idx ON operators(user_id);
CREATE INDEX IF NOT EXISTS operators_user_email_unique_idx ON operators(user_id, email);

-- Drop old unique constraints that don't include user_id
ALTER TABLE patients DROP CONSTRAINT IF EXISTS patients_record_number_unique;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_invoice_number_unique;
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_name_unique;
ALTER TABLE operators DROP CONSTRAINT IF EXISTS operators_email_unique;

-- Add new composite unique constraints with user_id
ALTER TABLE patients ADD CONSTRAINT patients_user_record_number_unique UNIQUE(user_id, record_number);
ALTER TABLE invoices ADD CONSTRAINT invoices_user_invoice_number_unique UNIQUE(user_id, invoice_number);
ALTER TABLE treatments ADD CONSTRAINT treatments_user_name_unique UNIQUE(user_id, name);
ALTER TABLE operators ADD CONSTRAINT operators_user_email_unique UNIQUE(user_id, email);

-- Grant necessary permissions (adjust as needed for your database setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO medrec_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO medrec_user;