const { createClient } = require('@supabase/supabase-js');

// Admin client with service role key
const supabase = createClient(
  'https://lldlumlmvfpalcliubvr.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8'
);

class AdminUserManager {
  // Get all users with their details
  async getAllUsers(limit = 50) {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, verified, trial_expires_at, created_at, username, college, major, batch, gender')
        .order('created_at', { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      return profiles;
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  }

  // Search users by email or name
  async searchUsers(query) {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, verified, trial_expires_at, created_at')
        .or(`email.ilike.%${query}%,full_name.ilike.%${query}%`)
        .limit(20);
      
      if (error) throw error;
      return profiles;
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }

  // Reset user password (send reset email)
  async resetUserPassword(email) {
    try {
      const { data, error } = await supabase.auth.admin.generateLink({
        type: 'recovery',
        email: email,
        options: {
          redirectTo: 'http://localhost:8080/reset-password'
        }
      });
      
      if (error) throw error;
      return { success: true, resetLink: data.properties.action_link };
    } catch (error) {
      console.error('Error resetting password:', error);
      return { success: false, error: error.message };
    }
  }

  // Update user verification status
  async updateUserVerification(userId, verified) {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ verified: verified })
        .eq('id', userId);
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error updating verification:', error);
      return { success: false, error: error.message };
    }
  }

  // Extend user trial period
  async extendTrialPeriod(userId, days = 30) {
    try {
      const newExpiryDate = new Date();
      newExpiryDate.setDate(newExpiryDate.getDate() + days);
      
      const { error } = await supabase
        .from('profiles')
        .update({ trial_expires_at: newExpiryDate.toISOString() })
        .eq('id', userId);
      
      if (error) throw error;
      return { success: true, newExpiryDate };
    } catch (error) {
      console.error('Error extending trial:', error);
      return { success: false, error: error.message };
    }
  }

  // Suspend/activate user account
  async toggleUserStatus(userId, active = true) {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ 
          verified: active,
          trial_expires_at: active ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null
        })
        .eq('id', userId);
      
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error toggling user status:', error);
      return { success: false, error: error.message };
    }
  }

  // Get user statistics
  async getUserStats() {
    try {
      const { count: totalUsers, error: totalError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });
      
      const { count: verifiedUsers, error: verifiedError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('verified', true);
      
      const { count: trialUsers, error: trialError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .not('trial_expires_at', 'is', null);
      
      if (totalError || verifiedError || trialError) {
        throw new Error('Error fetching statistics');
      }
      
      return {
        totalUsers: totalUsers || 0,
        verifiedUsers: verifiedUsers || 0,
        trialUsers: trialUsers || 0,
        unverifiedUsers: (totalUsers || 0) - (verifiedUsers || 0)
      };
    } catch (error) {
      console.error('Error fetching stats:', error);
      return null;
    }
  }
}

// Example usage
async function adminDemo() {
  const admin = new AdminUserManager();
  
  console.log('🔐 Admin User Management Demo');
  console.log('============================');
  
  // Get user statistics
  const stats = await admin.getUserStats();
  if (stats) {
    console.log('\\n📊 User Statistics:');
    console.log(`Total Users: ${stats.totalUsers}`);
    console.log(`Verified Users: ${stats.verifiedUsers}`);
    console.log(`Users with Trials: ${stats.trialUsers}`);
    console.log(`Unverified Users: ${stats.unverifiedUsers}`);
  }
  
  // Get recent users
  console.log('\\n👥 Recent Users:');
  const users = await admin.getAllUsers(5);
  users.forEach((user, index) => {
    console.log(`${index + 1}. ${user.full_name} (${user.email})`);
    console.log(`   ID: ${user.id}`);
    console.log(`   Verified: ${user.verified}`);
    console.log(`   Trial: ${user.trial_expires_at ? 'Active' : 'None'}`);
  });
  
  // Example: Reset password for a user
  if (users.length > 0) {
    console.log('\\n🔑 Password Reset Example:');
    const resetResult = await admin.resetUserPassword(users[0].email);
    if (resetResult.success) {
      console.log(`Password reset link for ${users[0].email}:`);
      console.log(resetResult.resetLink);
    } else {
      console.log('Reset failed:', resetResult.error);
    }
  }
}

// Export for use in other files
module.exports = { AdminUserManager };

// Run demo if called directly
if (require.main === module) {
  adminDemo().catch(console.error);
}
