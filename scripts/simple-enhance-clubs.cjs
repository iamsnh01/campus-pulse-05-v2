const { createClient } = require('@supabase/supabase-js');

// Configuration - Update these values with your Supabase details
const SUPABASE_URL = 'YOUR_SUPABASE_URL_HERE';
const SUPABASE_SERVICE_KEY = 'YOUR_SUPABASE_SERVICE_ROLE_KEY_HERE';

if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE' || SUPABASE_SERVICE_KEY === 'YOUR_SUPABASE_SERVICE_ROLE_KEY_HERE') {
  console.log('❌ Please update the script with your Supabase credentials first!');
  console.log('📝 Edit the script and replace:');
  console.log('   - YOUR_SUPABASE_URL_HERE with your actual Supabase URL');
  console.log('   - YOUR_SUPABASE_SERVICE_ROLE_KEY_HERE with your service role key');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function enhanceExistingClubs() {
  console.log('🚀 Starting enhancement of existing clubs with new features...\n');

  try {
    // Get all existing clubs
    console.log('🏛️ Fetching existing clubs...');
    
    const { data: clubs, error: clubsError } = await supabase
      .from('clubs')
      .select('*')
      .order('created_at', { ascending: true });

    if (clubsError) {
      console.error('❌ Error fetching clubs:', clubsError);
      return;
    }

    if (!clubs || clubs.length === 0) {
      console.log('ℹ️ No existing clubs found. New clubs will automatically have these features.');
      return;
    }

    console.log(`✅ Found ${clubs.length} existing clubs:`);
    clubs.forEach(club => {
      console.log(`   - ${club.name} (${club.type}) - ${club.college}`);
    });

    // Initialize gamification data for existing clubs
    console.log('\n🎯 Initializing gamification data for existing clubs...');
    
    let enhancedClubs = 0;
    let errors = 0;

    for (const club of clubs) {
      try {
        console.log(`\n🔄 Processing: ${club.name}`);
        
        // Get club members
        const { data: members, error: membersError } = await supabase
          .from('club_members')
          .select('user_id, role')
          .eq('club_id', club.id);

        if (membersError) {
          console.error(`   ❌ Error fetching members for ${club.name}:`, membersError);
          errors++;
          continue;
        }

        if (!members || members.length === 0) {
          console.log(`   ℹ️ No members found for ${club.name}`);
          continue;
        }

        console.log(`   👥 Found ${members.length} members`);

        // Initialize user points for each member
        for (const member of members) {
          try {
            // Check if user points already exist
            const { data: existingPoints } = await supabase
              .from('user_points')
              .select('id')
              .eq('user_id', member.user_id)
              .eq('club_id', club.id)
              .single();

            if (!existingPoints) {
              // Initialize user points based on role
              const initialPoints = member.role === 'owner' ? 100 : 
                                  member.role === 'admin' ? 75 : 
                                  member.role === 'team_lead' ? 50 : 25;

              const initialBadges = member.role === 'owner' ? ['newcomer', 'event_organizer'] :
                                   member.role === 'admin' ? ['newcomer'] :
                                   ['newcomer'];

              const { error: pointsError } = await supabase
                .from('user_points')
                .insert({
                  user_id: member.user_id,
                  club_id: club.id,
                  points: initialPoints,
                  level: initialPoints >= 100 ? 2 : 1,
                  badges: initialBadges,
                  total_events_attended: 0,
                  total_events_organized: 0,
                  total_hours_volunteered: 0,
                  last_activity: new Date().toISOString()
                });

              if (pointsError) {
                console.error(`     ❌ Error initializing points for user ${member.user_id}:`, pointsError);
              } else {
                console.log(`     ✅ Initialized points for member (${initialPoints} pts, Level ${initialPoints >= 100 ? 2 : 1})`);
              }

              // Create initial achievements for owners/admins
              if (member.role === 'owner' || member.role === 'admin') {
                const { error: achievementError } = await supabase
                  .from('achievements')
                  .insert({
                    user_id: member.user_id,
                    club_id: club.id,
                    badge_type: member.role === 'owner' ? 'event_organizer' : 'newcomer',
                    earned_at: new Date().toISOString(),
                    description: member.role === 'owner' ? 'Club Owner - Event Organizer' : 'Club Admin - Newcomer'
                  });

                if (achievementError) {
                  console.error(`     ❌ Error creating achievement for user ${member.user_id}:`, achievementError);
                } else {
                  console.log(`     🏆 Created achievement: ${member.role === 'owner' ? 'Event Organizer' : 'Newcomer'}`);
                }
              }
            } else {
              console.log(`     ℹ️ User points already exist for member`);
            }
          } catch (memberError) {
            console.error(`     ❌ Error processing member ${member.user_id}:`, memberError);
          }
        }

        enhancedClubs++;
        console.log(`   ✅ Successfully enhanced ${club.name}`);

      } catch (clubError) {
        console.error(`❌ Error processing club ${club.name}:`, clubError);
        errors++;
      }
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('🎉 CLUB ENHANCEMENT COMPLETED!');
    console.log('='.repeat(60));
    console.log(`✅ Successfully enhanced: ${enhancedClubs} clubs`);
    console.log(`❌ Errors encountered: ${errors} clubs`);
    console.log(`📊 Total clubs processed: ${clubs.length}`);
    
    if (enhancedClubs > 0) {
      console.log('\n🎯 New features now available for all enhanced clubs:');
      console.log('   • 🎫 Event ticketing system with QR codes');
      console.log('   • 📱 QR code check-in for attendance');
      console.log('   • 📝 Post-event feedback and photo galleries');
      console.log('   • 🏆 Gamification with points, badges, and levels');
      console.log('   • 🏅 Achievement system with 10 badge types');
      console.log('   • 📊 Leaderboards for member competition');
      console.log('   • 📜 Downloadable certificates');
      console.log('   • 🎯 5-level progression system');
      console.log('   • ⚡ Automatic point awarding');
    }

    console.log('\n🚀 All existing clubs now have access to the enhanced event system!');

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run the enhancement
enhanceExistingClubs()
  .then(() => {
    console.log('\n✨ Enhancement process completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Enhancement process failed:', error);
    process.exit(1);
  });
