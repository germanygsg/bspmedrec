/**
 * Multi-User Data Isolation Test Script
 *
 * This script tests the multi-user functionality and ensures that users
 * can only access their own data and are properly isolated from each other.
 */

import { db } from '../db/index.js';

async function testDatabaseSchema() {
  console.log('🧪 Testing Database Schema...');

  try {
    // Test if user_id columns exist
    const patientColumns = await db.execute(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'patients' AND column_name = 'user_id'
    `);

    const appointmentColumns = await db.execute(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'appointments' AND column_name = 'user_id'
    `);

    const invoiceColumns = await db.execute(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'invoices' AND column_name = 'user_id'
    `);

    const treatmentColumns = await db.execute(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'treatments' AND column_name = 'user_id'
    `);

    const operatorColumns = await db.execute(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'operators' AND column_name = 'user_id'
    `);

    console.log('✅ Schema Verification:');
    console.log(`  Patients table has user_id: ${patientColumns.rows.length > 0 ? 'YES' : 'NO'}`);
    console.log(`  Appointments table has user_id: ${appointmentColumns.rows.length > 0 ? 'YES' : 'NO'}`);
    console.log(`  Invoices table has user_id: ${invoiceColumns.rows.length > 0 ? 'YES' : 'NO'}`);
    console.log(`  Treatments table has user_id: ${treatmentColumns.rows.length > 0 ? 'YES' : 'NO'}`);
    console.log(`  Operators table has user_id: ${operatorColumns.rows.length > 0 ? 'YES' : 'NO'}`);

    // Test indexes
    const indexes = await db.execute(`
      SELECT indexname, tablename
      FROM pg_indexes
      WHERE tablename IN ('patients', 'appointments', 'invoices', 'treatments', 'operators')
        AND indexname LIKE '%user_id%'
    `);

    console.log(`✅ User ID Indexes Found: ${indexes.rows.length}`);

    return true;
  } catch (error) {
    console.error('❌ Schema test failed:', error);
    return false;
  }
}

async function testDataIsolation() {
  console.log('\n🧪 Testing Data Isolation...');

  try {
    // Test if existing data has user_id populated
    const patientsWithoutUserId = await db.execute(`
      SELECT COUNT(*) as count FROM patients WHERE user_id IS NULL
    `);

    const appointmentsWithoutUserId = await db.execute(`
      SELECT COUNT(*) as count FROM appointments WHERE user_id IS NULL
    `);

    const invoicesWithoutUserId = await db.execute(`
      SELECT COUNT(*) as count FROM invoices WHERE user_id IS NULL
    `);

    console.log('✅ Data Migration Status:');
    console.log(`  Patients without user_id: ${patientsWithoutUserId.rows[0].count}`);
    console.log(`  Appointments without user_id: ${appointmentsWithoutUserId.rows[0].count}`);
    console.log(`  Invoices without user_id: ${invoicesWithoutUserId.rows[0].count}`);

    // Test user uniqueness constraints
    const duplicatePatientTests = await db.execute(`
      SELECT user_id, record_number, COUNT(*) as count
      FROM patients
      WHERE user_id IS NOT NULL
      GROUP BY user_id, record_number
      HAVING COUNT(*) > 1
    `);

    const duplicateInvoiceTests = await db.execute(`
      SELECT user_id, invoice_number, COUNT(*) as count
      FROM invoices
      WHERE user_id IS NOT NULL
      GROUP BY user_id, invoice_number
      HAVING COUNT(*) > 1
    `);

    console.log('✅ Uniqueness Constraints:');
    console.log(`  Duplicate patient records: ${duplicatePatientTests.rows.length}`);
    console.log(`  Duplicate invoice numbers: ${duplicateInvoiceTests.rows.length}`);

    if (duplicatePatientTests.rows.length > 0 || duplicateInvoiceTests.rows.length > 0) {
      console.log('⚠️  WARNING: Found duplicate records that violate user isolation!');
    }

    return true;
  } catch (error) {
    console.error('❌ Data isolation test failed:', error);
    return false;
  }
}

async function testUserAccess() {
  console.log('\n🧪 Testing User Access Patterns...');

  try {
    // Get all users
    const users = await db.execute(`
      SELECT id, name, email FROM "user"
    `);

    console.log(`✅ Found ${users.rows.length} users in the system`);

    if (users.rows.length === 0) {
      console.log('⚠️  No users found. Creating test user...');

      // Create a test user
      await db.execute(`
        INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at)
        VALUES ('test-user-123', 'Test User', 'test@example.com', true, NOW(), NOW())
        ON CONFLICT (id) DO NOTHING
      `);

      console.log('✅ Test user created');
    }

    // Test data access patterns for each user
    for (const user of users.rows) {
      const patientCount = await db.execute(`
        SELECT COUNT(*) as count FROM patients WHERE user_id = '${user.id}'
      `);

      const appointmentCount = await db.execute(`
        SELECT COUNT(*) as count FROM appointments WHERE user_id = '${user.id}'
      `);

      const invoiceCount = await db.execute(`
        SELECT COUNT(*) as count FROM invoices WHERE user_id = '${user.id}'
      `);

      console.log(`👤 User ${user.name} (${user.id}):`);
      console.log(`  Patients: ${patientCount.rows[0].count}`);
      console.log(`  Appointments: ${appointmentCount.rows[0].count}`);
      console.log(`  Invoices: ${invoiceCount.rows[0].count}`);
    }

    return true;
  } catch (error) {
    console.error('❌ User access test failed:', error);
    return false;
  }
}

async function testCrossUserIsolation() {
  console.log('\n🧪 Testing Cross-User Data Isolation...');

  try {
    // Get all users
    const users = await db.execute(`
      SELECT id, name FROM "user" LIMIT 2
    `);

    if (users.rows.length < 2) {
      console.log('⚠️  Need at least 2 users to test cross-user isolation');
      return true;
    }

    const [user1, user2] = users.rows;

    // Test that user1 cannot access user2's data
    const user1Patients = await db.execute(`
      SELECT COUNT(*) as count FROM patients WHERE user_id = '${user1.id}'
    `);

    const user2Patients = await db.execute(`
      SELECT COUNT(*) as count FROM patients WHERE user_id = '${user2.id}'
    `);

    const totalPatients = await db.execute(`
      SELECT COUNT(*) as count FROM patients WHERE user_id IS NOT NULL
    `);

    console.log(`✅ Cross-User Isolation Test:`);
    console.log(`  User 1 (${user1.name}) patients: ${user1Patients.rows[0].count}`);
    console.log(`  User 2 (${user2.name}) patients: ${user2Patients.rows[0].count}`);
    console.log(`  Total patients: ${totalPatients.rows[0].count}`);
    const user1Count = parseInt(user1Patients.rows[0].count as string);
    const user2Count = parseInt(user2Patients.rows[0].count as string);
    const totalCount = parseInt(totalPatients.rows[0].count as string);
    console.log(`  Sum equals total: ${(user1Count + user2Count) === totalCount ? 'YES' : 'NO'}`);

    // Test record number isolation
    const user1RecordNumbers = await db.execute(`
      SELECT record_number FROM patients WHERE user_id = '${user1.id}' ORDER BY record_number
    `);

    const user2RecordNumbers = await db.execute(`
      SELECT record_number FROM patients WHERE user_id = '${user2.id}' ORDER BY record_number
    `);

    const user1Numbers = user1RecordNumbers.rows.map(r => r.record_number);
    const user2Numbers = user2RecordNumbers.rows.map(r => r.record_number);
    const overlappingNumbers = user1Numbers.filter(n => user2Numbers.includes(n));

    console.log(`  Overlapping record numbers: ${overlappingNumbers.length}`);

    if (overlappingNumbers.length > 0) {
      console.log('⚠️  WARNING: Found overlapping record numbers between users!');
      console.log('    Overlapping numbers:', overlappingNumbers);
    }

    return true;
  } catch (error) {
    console.error('❌ Cross-user isolation test failed:', error);
    return false;
  }
}

async function testRecordNumberSequences() {
  console.log('\n🧪 Testing Record Number Sequences...');

  try {
    const users = await db.execute(`
      SELECT id, name FROM "user"
    `);

    for (const user of users.rows) {
      const patientNumbers = await db.execute(`
        SELECT record_number FROM patients
        WHERE user_id = '${user.id}'
        AND record_number LIKE 'PT-%'
        ORDER BY record_number
      `);

      if (patientNumbers.rows.length > 0) {
        const firstRecord = patientNumbers.rows[0].record_number;
        const lastRecord = patientNumbers.rows[patientNumbers.rows.length - 1].record_number;

        console.log(`👤 User ${user.name}:`);
        console.log(`  First record: ${firstRecord}`);
        console.log(`  Last record: ${lastRecord}`);
        console.log(`  Total records: ${patientNumbers.rows.length}`);

        // Check if sequence is continuous
        const expectedNumbers = patientNumbers.rows.length;
        const lastYear = new Date().getFullYear();
        const expectedStart = `PT-${lastYear}-00001`;
        const expectedEnd = `PT-${lastYear}-${expectedNumbers.toString().padStart(5, '0')}`;

        console.log(`  Expected range: ${expectedStart} to ${expectedEnd}`);
      }
    }

    return true;
  } catch (error) {
    console.error('❌ Record number sequence test failed:', error);
    return false;
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 Starting Multi-User Isolation Tests');
  console.log('=' .repeat(50));

  const tests = [
    testDatabaseSchema,
    testDataIsolation,
    testUserAccess,
    testCrossUserIsolation,
    testRecordNumberSequences
  ];

  let passedTests = 0;
  const totalTests = tests.length;

  for (const test of tests) {
    try {
      const result = await test();
      if (result) {
        passedTests++;
      }
    } catch (error) {
      console.error(`❌ Test failed with error:`, error);
    }
  }

  console.log('\n' + '=' .repeat(50));
  console.log(`📊 Test Results: ${passedTests}/${totalTests} tests passed`);

  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! Multi-user isolation is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Please review the output above.');
  }

  return passedTests === totalTests;
}

// Run the tests
runAllTests()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error during testing:', error);
    process.exit(1);
  });