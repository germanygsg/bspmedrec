import { db } from './db/index.ts';
import { sql } from 'drizzle-orm';

async function setupAllTables() {
  try {
    console.log('🚀 Creating all medical records and authentication tables...');

    // Create Better Auth tables first
    console.log('\n📋 Creating Better Auth tables...');
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "user" (
        "id" serial PRIMARY KEY NOT NULL,
        "name" text,
        "email" text NOT NULL,
        "email_verified" boolean DEFAULT false NOT NULL,
        "image" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "session" (
        "id" serial PRIMARY KEY NOT NULL,
        "expires_at" timestamp NOT NULL,
        "token" text NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        "user_id" integer NOT NULL
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "account" (
        "id" serial PRIMARY KEY NOT NULL,
        "account_id" text NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        "access_token" text,
        "expires_at" integer,
        "id_token" text,
        "password" text,
        "provider_id" text NOT NULL,
        "refresh_token" text,
        "scope" text,
        "type" text NOT NULL,
        "user_id" integer NOT NULL
      )
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "verification" (
        "id" serial PRIMARY KEY NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "expires_at" timestamp NOT NULL,
        "identifier" text NOT NULL,
        "value" text NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Create Better Auth indexes
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "user_email_unique" ON "user" ("email")`);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "session_token_unique" ON "session" ("token")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "session_user_id_idx" ON "session" ("user_id")`);
    await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS "account_provider_id_account_id_unique" ON "account" ("provider_id", "account_id")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "account_user_id_idx" ON "account" ("user_id")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification" ("identifier")`);

    console.log('✅ Better Auth tables completed');

    // Create Medical Records tables
    console.log('\n🏥 Creating Medical Records tables...');

    // Patients table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "patients" (
        "id" serial PRIMARY KEY NOT NULL,
        "record_number" varchar(20) UNIQUE NOT NULL,
        "name" varchar(256) NOT NULL,
        "date_of_birth" date NOT NULL,
        "address" text,
        "initial_diagnosis" text,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Treatments table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "treatments" (
        "id" serial PRIMARY KEY NOT NULL,
        "name" varchar(256) NOT NULL,
        "description" text,
        "price" numeric(10, 2) NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Appointments table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "appointments" (
        "id" serial PRIMARY KEY NOT NULL,
        "patient_id" integer NOT NULL REFERENCES "patients"("id") ON DELETE CASCADE,
        "appointment_date" timestamp DEFAULT now() NOT NULL,
        "blood_pressure" varchar(10),
        "respiration_rate" integer,
        "heart_rate" integer,
        "borg_scale" integer,
        "status" varchar(20) DEFAULT 'completed' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Invoices table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "invoices" (
        "id" serial PRIMARY KEY NOT NULL,
        "appointment_id" integer UNIQUE REFERENCES "appointments"("id") ON DELETE CASCADE,
        "invoice_number" varchar(50) UNIQUE NOT NULL,
        "invoice_date" date DEFAULT CURRENT_DATE NOT NULL,
        "total_amount" numeric(10, 2) NOT NULL,
        "status" varchar(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);

    // Appointment_Treatments junction table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "appointment_treatments" (
        "id" serial PRIMARY KEY NOT NULL,
        "appointment_id" integer NOT NULL REFERENCES "appointments"("id") ON DELETE CASCADE,
        "treatment_id" integer NOT NULL REFERENCES "treatments"("id") ON DELETE CASCADE,
        "price" numeric(10, 2) NOT NULL,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        UNIQUE("appointment_id", "treatment_id")
      )
    `);

    // Create Medical Records indexes
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "patients_name_idx" ON "patients" ("name")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "patients_created_at_idx" ON "patients" ("created_at")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "appointments_patient_id_idx" ON "appointments" ("patient_id")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "appointments_date_idx" ON "appointments" ("appointment_date")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "appointments_created_at_idx" ON "appointments" ("created_at")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "treatments_created_at_idx" ON "treatments" ("created_at")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "invoices_created_at_idx" ON "invoices" ("created_at")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "appointment_treatments_appointment_id_idx" ON "appointment_treatments" ("appointment_id")`);
    await db.execute(sql`CREATE INDEX IF NOT EXISTS "appointment_treatments_treatment_id_idx" ON "appointment_treatments" ("treatment_id")`);

    console.log('✅ Medical Records tables completed');

    // Insert some sample treatments data
    console.log('\n💉 Inserting sample treatments...');
    const sampleTreatments = [
      { name: 'General Consultation', description: 'Standard medical consultation with doctor', price: 150.00 },
      { name: 'Blood Pressure Check', description: 'Routine blood pressure monitoring', price: 50.00 },
      { name: 'ECG/EKG', description: 'Electrocardiogram heart test', price: 200.00 },
      { name: 'Blood Test', description: 'Complete blood count and basic metabolic panel', price: 120.00 },
      { name: 'Physical Therapy', description: '30-minute physical therapy session', price: 180.00 },
      { name: 'Vaccination', description: 'Standard vaccination administration', price: 80.00 },
      { name: 'Wound Care', description: 'Wound cleaning and dressing', price: 90.00 },
      { name: 'Health Screening', description: 'Comprehensive health checkup', price: 350.00 }
    ];

    for (const treatment of sampleTreatments) {
      try {
        const result = await db.execute(sql`
          INSERT INTO "treatments" (name, description, price)
          VALUES (${treatment.name}, ${treatment.description}, ${treatment.price})
        `);
        if (result.rowCount > 0) {
          console.log(`  ✓ Added: ${treatment.name}`);
        }
      } catch (error) {
        if (error.message.includes('duplicate key')) {
          console.log(`  ⚠️ Already exists: ${treatment.name}`);
        } else {
          throw error;
        }
      }
    }

    console.log('\n🎉 All tables created and sample data inserted successfully!');
    console.log('\n📊 Database Summary:');
    console.log('  - Better Auth Tables: 4 tables (user, session, account, verification)');
    console.log('  - Medical Records Tables: 5 tables (patients, treatments, appointments, invoices, appointment_treatments)');
    console.log('  - Sample Treatments: 8 common medical procedures');
    console.log('\n✅ The application is now ready for use!');

  } catch (error) {
    console.error('❌ Error creating tables:', error);
    process.exit(1);
  }
}

setupAllTables().then(() => {
  console.log('\n✅ Database setup complete!');
  process.exit(0);
}).catch((error) => {
  console.error('\n❌ Database setup failed:', error);
  process.exit(1);
});