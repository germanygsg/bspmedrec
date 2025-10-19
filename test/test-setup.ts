/**
 * Test Setup Script
 *
 * This script sets up test data for multi-user functionality testing.
 * It creates test users and sample data to verify data isolation.
 */

import { db } from '../db/index.js';

async function createTestUsers() {
  console.log('👥 Creating test users...');

  const testUsers = [
    {
      id: 'test-user-1',
      name: 'Dr. Alice Johnson',
      email: 'alice@test.com'
    },
    {
      id: 'test-user-2',
      name: 'Dr. Bob Smith',
      email: 'bob@test.com'
    },
    {
      id: 'test-user-3',
      name: 'Dr. Carol Davis',
      email: 'carol@test.com'
    }
  ];

  for (const user of testUsers) {
    try {
      await db.execute(`
        INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
        VALUES ('${user.id}', '${user.name}', '${user.email}', true, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING
      `);
      console.log(`✅ Created user: ${user.name} (${user.id})`);
    } catch {
      console.log(`⚠️  User ${user.id} already exists or creation failed`);
    }
  }
}

async function createTestPatients() {
  console.log('\n👥 Creating test patients...');

  const testPatients = [
    { userId: 'test-user-1', name: 'John Doe', dateOfBirth: '1980-05-15' },
    { userId: 'test-user-1', name: 'Jane Smith', dateOfBirth: '1990-03-22' },
    { userId: 'test-user-2', name: 'Mike Johnson', dateOfBirth: '1975-08-10' },
    { userId: 'test-user-2', name: 'Sarah Wilson', dateOfBirth: '1985-12-03' },
    { userId: 'test-user-3', name: 'Tom Brown', dateOfBirth: '1992-06-18' }
  ];

  for (let i = 0; i < testPatients.length; i++) {
    const patient = testPatients[i];
    try {
      await db.execute(`
        INSERT INTO patients (record_number, name, date_of_birth, user_id, created_at, updated_at)
        VALUES ('PT-2025-${(i + 1).toString().padStart(5, '0')}', '${patient.name}', '${patient.dateOfBirth}', '${patient.userId}', NOW(), NOW())
        RETURNING id
      `);
      console.log(`✅ Created patient: ${patient.name} for ${patient.userId}`);
    } catch (error) {
      console.log(`⚠️  Patient creation failed or already exists: ${(error as Error).message}`);
    }
  }
}

async function createTestTreatments() {
  console.log('\n💉 Creating test treatments...');

  const testTreatments = [
    { userId: 'test-user-1', name: 'Physical Therapy Session', description: 'Standard PT session', price: '150.00' },
    { userId: 'test-user-1', name: 'Manual Therapy', description: 'Hands-on therapy', price: '100.00' },
    { userId: 'test-user-2', name: 'Massage Therapy', description: 'Therapeutic massage', price: '80.00' },
    { userId: 'test-user-2', name: 'Exercise Therapy', description: 'Custom exercise program', price: '120.00' },
    { userId: 'test-user-3', name: 'Electrotherapy', description: 'Electrical stimulation', price: '90.00' }
  ];

  for (const treatment of testTreatments) {
    try {
      await db.execute(`
        INSERT INTO treatments (name, description, price, user_id, created_at, updated_at)
        VALUES ('${treatment.name}', '${treatment.description}', '${treatment.price}', '${treatment.userId}', NOW(), NOW())
        ON CONFLICT (user_id, name) DO NOTHING
      `);
      console.log(`✅ Created treatment: ${treatment.name} for ${treatment.userId}`);
    } catch (error) {
      console.log(`⚠️  Treatment creation failed or already exists: ${(error as Error).message}`);
    }
  }
}

async function createTestOperators() {
  console.log('\n👨‍⚕️ Creating test operators...');

  const testOperators = [
    { userId: 'test-user-1', name: 'Alice Johnson', specialization: 'Physical Therapy' },
    { userId: 'test-user-2', name: 'Bob Smith', specialization: 'Sports Medicine' },
    { userId: 'test-user-3', name: 'Carol Davis', specialization: 'Orthopedic Therapy' }
  ];

  for (const operator of testOperators) {
    try {
      await db.execute(`
        INSERT INTO operators (id, name, specialization, user_id, created_at, updated_at)
        VALUES ('${operator.userId}', '${operator.name}', '${operator.specialization}', '${operator.userId}', NOW(), NOW())
        ON CONFLICT (id) DO NOTHING
      `);
      console.log(`✅ Created operator: ${operator.name} for ${operator.userId}`);
    } catch (error) {
      console.log(`⚠️  Operator creation failed or already exists: ${(error as Error).message}`);
    }
  }
}

async function verifyTestData() {
  console.log('\n📊 Verifying test data...');

  const userCount = await db.execute(`SELECT COUNT(*) as count FROM "user"`);
  const patientCount = await db.execute(`SELECT COUNT(*) as count FROM patients WHERE user_id IS NOT NULL`);
  const treatmentCount = await db.execute(`SELECT COUNT(*) as count FROM treatments WHERE user_id IS NOT NULL`);
  const operatorCount = await db.execute(`SELECT COUNT(*) as count FROM operators WHERE user_id IS NOT NULL`);

  console.log(`✅ Users created: ${userCount.rows[0].count}`);
  console.log(`✅ Patients created: ${patientCount.rows[0].count}`);
  console.log(`✅ Treatments created: ${treatmentCount.rows[0].count}`);
  console.log(`✅ Operators created: ${operatorCount.rows[0].count}`);

  // Test data isolation
  const user1Data = await db.execute(`
    SELECT
      (SELECT COUNT(*) FROM patients WHERE user_id = 'test-user-1') as patients,
      (SELECT COUNT(*) FROM treatments WHERE user_id = 'test-user-1') as treatments,
      (SELECT COUNT(*) FROM operators WHERE user_id = 'test-user-1') as operators
  `);

  const user2Data = await db.execute(`
    SELECT
      (SELECT COUNT(*) FROM patients WHERE user_id = 'test-user-2') as patients,
      (SELECT COUNT(*) FROM treatments WHERE user_id = 'test-user-2') as treatments,
      (SELECT COUNT(*) FROM operators WHERE user_id = 'test-user-2') as operators
  `);

  console.log('\n📈 Data Distribution:');
  console.log('User 1 (Alice):');
  console.log(`  Patients: ${user1Data.rows[0].patients}`);
  console.log(`  Treatments: ${user1Data.rows[0].treatments}`);
  console.log(`  Operators: ${user1Data.rows[0].operators}`);

  console.log('User 2 (Bob):');
  console.log(`  Patients: ${user2Data.rows[0].patients}`);
  console.log(`  Treatments: ${user2Data.rows[0].treatments}`);
  console.log(`  Operators: ${user2Data.rows[0].operators}`);
}

async function runSetup() {
  console.log('🚀 Setting up test environment for multi-user testing');
  console.log('=' .repeat(60));

  try {
    await createTestUsers();
    await createTestPatients();
    await createTestTreatments();
    await createTestOperators();
    await verifyTestData();

    console.log('\n' + '=' .repeat(60));
    console.log('✅ Test setup completed successfully!');
    console.log('You can now run: node test/multi-user-isolation.test.js');
    console.log('\nTest credentials:');
    console.log('  User 1: alice@test.com');
    console.log('  User 2: bob@test.com');
    console.log('  User 3: carol@test.com');

  } catch (error) {
    console.error('❌ Test setup failed:', error);
    process.exit(1);
  }
}

// Run the setup
runSetup();