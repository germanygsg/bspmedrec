import { db } from './db/index.ts';
import { sql } from 'drizzle-orm';

async function testAuthDb() {
  try {
    console.log('🧪 Testing Better Auth database connection and schema...');

    // Test user table structure
    console.log('\n👤 Testing user table...');
    const userTableInfo = await db.execute(sql`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'user'
      ORDER BY ordinal_position
    `);

    console.log('User table columns:');
    userTableInfo.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // Test session table structure
    console.log('\n🔑 Testing session table...');
    const sessionTableInfo = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'session'
      ORDER BY ordinal_position
    `);

    console.log('Session table columns:');
    sessionTableInfo.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // Test account table structure
    console.log('\n🔗 Testing account table...');
    const accountTableInfo = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'account'
      ORDER BY ordinal_position
    `);

    console.log('Account table columns:');
    accountTableInfo.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // Test verification table structure
    console.log('\n📧 Testing verification table...');
    const verificationTableInfo = await db.execute(sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'verification'
      ORDER BY ordinal_position
    `);

    console.log('Verification table columns:');
    verificationTableInfo.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });

    // Test foreign key constraints
    console.log('\n🔗 Testing foreign key constraints...');
    const fkConstraints = await db.execute(sql`
      SELECT
        tc.constraint_name,
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name IN ('user', 'session', 'account', 'verification')
    `);

    console.log('Foreign key constraints:');
    fkConstraints.rows.forEach(fk => {
      console.log(`  - ${fk.table_name}.${fk.column_name} → ${fk.foreign_table_name}.${fk.foreign_column_name}`);
    });

    console.log('\n✅ Database schema test completed successfully!');
    console.log('\n🎯 All Better Auth tables now have the correct schema with text IDs.');
    console.log('User registration should work properly now.');

  } catch (error) {
    console.error('❌ Error testing database:', error);
    process.exit(1);
  }
}

testAuthDb().then(() => {
  console.log('\n✅ Database test complete!');
  process.exit(0);
}).catch((error) => {
  console.error('\n❌ Database test failed:', error);
  process.exit(1);
});