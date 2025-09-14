const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables. Please check your .env file.');
  console.error('Required: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function enhanceExistingClubs() {
  console.log('🚀 Starting enhancement of existing clubs with new features...\n');

  try {
    // 1. Check if event enhancement tables exist
    console.log('📋 Checking database schema...');
    
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', ['event_tickets', 'event_feedback', 'user_points', 'points_history', 'achievements', 'certificates']);

    if (tablesError) {
      console.error('❌ Error checking tables:', tablesError);
      return;
    }

    const existingTables = tables.map(t => t.table_name);
    console.log('✅ Existing enhancement tables:', existingTables);

    // 2. Get all existing clubs
    console.log('\n🏛️ Fetching existing clubs...');
    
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

    // 3. Initialize gamification data for existing clubs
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
              // Initialize user points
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

        // Check for existing events and initialize event enhancement data
        const { data: events, error: eventsError } = await supabase
          .from('club_events')
          .select('id, title, created_by')
          .eq('club_id', club.id);

        if (eventsError) {
          console.error(`   ❌ Error fetching events for ${club.name}:`, eventsError);
        } else if (events && events.length > 0) {
          console.log(`   📅 Found ${events.length} existing events`);
          
          // Initialize event enhancement data for existing events
          for (const event of events) {
            try {
              // Check if event tickets exist
              const { data: existingTickets } = await supabase
                .from('event_tickets')
                .select('id')
                .eq('event_id', event.id);

              if (!existingTickets || existingTickets.length === 0) {
                // Create a default free ticket for the event creator
                const { error: ticketError } = await supabase
                  .from('event_tickets')
                  .insert({
                    event_id: event.id,
                    user_id: event.created_by,
                    ticket_type: 'free',
                    price: 0,
                    qr_code: `EVENT_${event.id}_USER_${event.created_by}_${Date.now()}`,
                    status: 'active',
                    checked_in: false
                  });

                if (ticketError) {
                  console.error(`     ❌ Error creating default ticket for event ${event.title}:`, ticketError);
                } else {
                  console.log(`     🎫 Created default free ticket for event creator`);
                }
              }
            } catch (eventError) {
              console.error(`     ❌ Error processing event ${event.title}:`, eventError);
            }
          }
        }

        enhancedClubs++;
        console.log(`   ✅ Successfully enhanced ${club.name}`);

      } catch (clubError) {
        console.error(`❌ Error processing club ${club.name}:`, clubError);
        errors++;
      }
    }

    // 4. Summary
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
