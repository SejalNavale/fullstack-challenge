const axios = require('axios');

async function testLogin() {
  try {
    console.log('Testing login functionality...');
    
    // Test admin login
    console.log('\n1. Testing Admin Login:');
    const adminResponse = await axios.post('http://localhost:5000/auth/login', {
      email: 'admin@local.test',
      password: 'TestPass123!'
    });
    console.log('✅ Admin login successful:', adminResponse.data);
    
    // Test owner login
    console.log('\n2. Testing Owner Login:');
    const ownerResponse = await axios.post('http://localhost:5000/auth/login', {
      email: 'owner1@local.test',
      password: 'TestPass123!'
    });
    console.log('✅ Owner login successful:', ownerResponse.data);
    
    // Test user login
    console.log('\n3. Testing User Login:');
    const userResponse = await axios.post('http://localhost:5000/auth/login', {
      email: 'user1@local.test',
      password: 'TestPass123!'
    });
    console.log('✅ User login successful:', userResponse.data);
    
  } catch (error) {
    console.error('❌ Login test failed:', error.response?.data || error.message);
  }
}

testLogin();
