const bcrypt = require('bcryptjs');

// Test the password hashes from your database
const adminHash = '$2b$10$Su2nj7b.oEx/PZSDzrhIfuAhtUrtPmye/vKq1kz1gFblt/ARsPOPO';
const ownerHash = '$2b$10$FAQhShaGNEMZt15eDtCBquWbf.xP80vAwCk02N1vkVjSdnNcgWV9m';
const userHash = '$2b$10$HW6E9/mySXbjIVKF1MhrxuncBvaQ1XH1z2I3lVFISH2Ry.hE025d6';

const testPassword = 'TestPass123!';

console.log('Testing password hashes...');
console.log('Admin hash test:', bcrypt.compareSync(testPassword, adminHash));
console.log('Owner hash test:', bcrypt.compareSync(testPassword, ownerHash));
console.log('User hash test:', bcrypt.compareSync(testPassword, userHash));

// Test with different common passwords
const commonPasswords = ['TestPass123!', 'password', 'admin', 'owner', '123456', 'TestPass123', 'testpass123!'];

console.log('\nTesting common passwords:');
commonPasswords.forEach(pwd => {
  console.log(`Password "${pwd}":`);
  console.log(`  Admin: ${bcrypt.compareSync(pwd, adminHash)}`);
  console.log(`  Owner: ${bcrypt.compareSync(pwd, ownerHash)}`);
  console.log(`  User: ${bcrypt.compareSync(pwd, userHash)}`);
});