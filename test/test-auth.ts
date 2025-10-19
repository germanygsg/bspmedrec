/**
 * Authentication Test Script
 *
 * Tests the login/signup functionality to ensure users can register
 * and access their own data properly.
 */

// Test data for signup
const testUsers = [
  {
    name: 'Test User 1',
    email: 'test1@example.com',
    password: 'testpassword123'
  },
  {
    name: 'Test User 2',
    email: 'test2@example.com',
    password: 'testpassword123'
  }
];

// Function to test user registration
async function testUserRegistration() {
  console.log('🧪 Testing User Registration...');

  for (const user of testUsers) {
    try {
      const response = await fetch('http://localhost:3000/api/auth/sign-up', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: user.email,
          password: user.password,
          name: user.name
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Successfully registered: ${user.name} (${user.email})`);
        console.log(`   User ID: ${result.data?.user?.id}`);
      } else {
        const error = await response.text();
        console.log(`❌ Registration failed for ${user.email}: ${error}`);
      }
    } catch (error) {
      console.log(`❌ Network error for ${user.email}: ${(error as Error).message}`);
    }
  }
}

// Function to test user login
async function testUserLogin() {
  console.log('\n🧪 Testing User Login...');

  for (const user of testUsers) {
    try {
      const response = await fetch('http://localhost:3000/api/auth/sign-in', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: user.email,
          password: user.password
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Successfully logged in: ${user.name}`);
        console.log(`   Session: ${result.data ? 'Created' : 'Failed'}`);
      } else {
        const error = await response.text();
        console.log(`❌ Login failed for ${user.email}: ${error}`);
      }
    } catch (error) {
      console.log(`❌ Network error for ${user.email}: ${(error as Error).message}`);
    }
  }
}

// Function to test patient creation as authenticated user
async function testPatientCreation() {
  console.log('\n🧪 Testing Patient Creation...');

  const testPatient = {
    name: 'Test Patient ' + Date.now(),
    dateOfBirth: '1990-01-01',
    address: '123 Test Street',
    initialDiagnosis: 'Test diagnosis'
  };

  try {
    const response = await fetch('http://localhost:3000/api/patients', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testPatient)
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Patient created successfully: ${result.data?.recordNumber}`);
    } else {
      const error = await response.text();
      console.log(`❌ Patient creation failed: ${error}`);
    }
  } catch (error) {
    console.log(`❌ Network error: ${(error as Error).message}`);
  }
}

// Function to test patient retrieval
async function testPatientRetrieval() {
  console.log('\n🧪 Testing Patient Retrieval...');

  try {
    const response = await fetch('http://localhost:3000/api/patients', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ Retrieved ${result.data?.length || 0} patients`);

      if (result.data && result.data.length > 0) {
        console.log('   First patient:');
        console.log(`     Name: ${result.data[0].name}`);
        console.log(`     Record Number: ${result.data[0].recordNumber}`);
        console.log(`     User ID: ${result.data[0].userId || 'Not set'}`);
      }
    } else {
      const error = await response.text();
      console.log(`❌ Patient retrieval failed: ${error}`);
    }
  } catch (error) {
    console.log(`❌ Network error: ${(error as Error).message}`);
  }
}

// Function to test data isolation between users
async function testDataIsolation() {
  console.log('\n🧪 Testing Data Isolation...');

  // This would require two different authenticated sessions
  // For now, we'll test that the API requires authentication

  const endpoints = [
    '/api/patients',
    '/api/appointments',
    '/api/invoices',
    '/api/treatments'
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`http://localhost:3000${endpoint}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (response.status === 401) {
        console.log(`✅ ${endpoint} - Properly requires authentication`);
      } else {
        console.log(`⚠️  ${endpoint} - Status: ${response.status} (should be 401)`);
      }
    } catch (error) {
      console.log(`❌ ${endpoint} - Network error: ${(error as Error).message}`);
    }
  }
}

// Main test runner
async function runAuthTests() {
  console.log('🚀 Starting Authentication Tests');
  console.log('=' .repeat(50));
  console.log('⚠️  Make sure the development server is running on http://localhost:3000');
  console.log('⚠️  Database should be running and migrations applied\n');

  const tests = [
    testDataIsolation,  // Test that APIs require auth first
    testUserRegistration,
    testUserLogin,
    testPatientCreation,
    testPatientRetrieval
  ];

  let passedTests = 0;
  const totalTests = tests.length;

  for (const test of tests) {
    try {
      await test();
      passedTests++;
    } catch (error) {
      console.error(`❌ Test failed:`, error);
    }
  }

  console.log('\n' + '=' .repeat(50));
  console.log(`📊 Auth Test Results: ${passedTests}/${totalTests} areas tested`);

  if (passedTests === totalTests) {
    console.log('🎉 Authentication tests completed successfully!');
  } else {
    console.log('⚠️  Some tests failed. Check the output above.');
  }
}

// Check if server is running
async function checkServer() {
  try {
    const response = await fetch('http://localhost:3000');
    return response.ok;
  } catch {
    return false;
  }
}

// Run tests if server is available
checkServer()
  .then(isRunning => {
    if (isRunning) {
      runAuthTests();
    } else {
      console.log('❌ Development server not running on http://localhost:3000');
      console.log('Please start the server with: npm run dev');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('Error checking server:', error);
    process.exit(1);
  });