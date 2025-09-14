const { AdminUserManager } = require('./admin-user-management.cjs');

const admin = new AdminUserManager();

// Command line interface for admin operations
async function runAdminCommand() {
  const command = process.argv[2];
  const param = process.argv[3];
  
  switch (command) {
    case 'list':
      console.log('📋 All Users:');
      const users = await admin.getAllUsers(50);
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.full_name} (${user.email})`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Verified: ${user.verified}`);
        console.log(`   Trial: ${user.trial_expires_at ? 'Active' : 'None'}`);
        console.log('   ---');
      });
      break;
      
    case 'search':
      if (!param) {
        console.log('Usage: node admin-commands.js search <email or name>');
        break;
      }
      console.log(`🔍 Searching for: ${param}`);
      const searchResults = await admin.searchUsers(param);
      searchResults.forEach((user, index) => {
        console.log(`${index + 1}. ${user.full_name} (${user.email})`);
        console.log(`   ID: ${user.id}`);
        console.log(`   Verified: ${user.verified}`);
      });
      break;
      
    case 'reset':
      if (!param) {
        console.log('Usage: node admin-commands.js reset <email>');
        break;
      }
      console.log(`🔑 Resetting password for: ${param}`);
      const resetResult = await admin.resetUserPassword(param);
      if (resetResult.success) {
        console.log('✅ Password reset email sent!');
        console.log('Reset link:', resetResult.resetLink);
      } else {
        console.log('❌ Reset failed:', resetResult.error);
      }
      break;
      
    case 'verify':
      if (!param) {
        console.log('Usage: node admin-commands.js verify <user-id>');
        break;
      }
      console.log(`✅ Verifying user: ${param}`);
      const verifyResult = await admin.updateUserVerification(param, true);
      if (verifyResult.success) {
        console.log('✅ User verified successfully!');
      } else {
        console.log('❌ Verification failed:', verifyResult.error);
      }
      break;
      
    case 'trial':
      if (!param) {
        console.log('Usage: node admin-commands.js trial <user-id> [days]');
        break;
      }
      const days = parseInt(process.argv[4]) || 30;
      console.log(`⏰ Extending trial for user: ${param} (${days} days)`);
      const trialResult = await admin.extendTrialPeriod(param, days);
      if (trialResult.success) {
        console.log('✅ Trial extended successfully!');
        console.log('New expiry:', trialResult.newExpiryDate);
      } else {
        console.log('❌ Trial extension failed:', trialResult.error);
      }
      break;
      
    case 'stats':
      console.log('📊 User Statistics:');
      const stats = await admin.getUserStats();
      if (stats) {
        console.log(`Total Users: ${stats.totalUsers}`);
        console.log(`Verified Users: ${stats.verifiedUsers}`);
        console.log(`Users with Trials: ${stats.trialUsers}`);
        console.log(`Unverified Users: ${stats.unverifiedUsers}`);
      }
      break;
      
    default:
      console.log('🔐 Admin User Management Commands:');
      console.log('==================================');
      console.log('node admin-commands.js list                    - List all users');
      console.log('node admin-commands.js search <query>          - Search users');
      console.log('node admin-commands.js reset <email>           - Reset user password');
      console.log('node admin-commands.js verify <user-id>        - Verify user');
      console.log('node admin-commands.js trial <user-id> [days]  - Extend trial');
      console.log('node admin-commands.js stats                   - Show statistics');
      break;
  }
}

runAdminCommand().catch(console.error);
