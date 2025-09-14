# Channels, Mentions & Notifications System

## 🎯 Overview
This document outlines the comprehensive communication system implemented for campus clubs, featuring professional-grade channel management, intelligent mentions, and sophisticated notification routing similar to Discord but tailored for academic communities.

## 🏗️ 1. Channel Taxonomy (Recommended Defaults)

### #general (Default Channel)
- **Purpose**: Everyday chat + important club-wide updates
- **Default Posting**: Everyone can post
- **Default Notifications**: Mentions Only
- **Mention Permissions**: 
  - ❌ @everyone (disabled by default)
  - ❌ @here (disabled by default)
  - ✅ @role (limited to ≤3 roles)
  - ✅ @user (always allowed)
- **Safety Features**: Cooldown protection, audience limits

### #announcements (Broadcast Channel)
- **Purpose**: Official updates only
- **Default Posting**: Admins/PR only
- **Default Notifications**: Priority (always push unless user mutes)
- **Mention Permissions**:
  - ✅ @everyone (with confirmation & cooldown)
  - ❌ @here (less useful in official updates)
  - ✅ @role (up to 5 roles)
  - ✅ @user (always allowed)
- **Special Features**: Priority bypass for muted users

### #events
- **Purpose**: Event listings + RSVPs
- **Default Notifications**: Mentions Only
- **Mention Permissions**: Limited role mentions, no mass pings
- **Use Cases**: Event planning, attendee coordination

### Committee/Project Channels
- **Purpose**: Team coordination
- **Default Notifications**: All Messages (for team members only)
- **Access Control**: Role-based membership
- **Features**: Project discussions, task coordination

## 🎭 2. Mention Types & Rules

### Supported Mention Types

#### @everyone
- **Behavior**: Notifies all members who can view the channel
- **Strength**: Strongest ping; heavily permissioned
- **Cooldown**: 1 use per 10 minutes per user
- **Confirmation**: Modal with audience count and safety warning

#### @here
- **Behavior**: Notifies currently online members who can view the channel
- **Respects**: Invisible/DND status
- **Cooldown**: 1 use per 5 minutes per user
- **Use Cases**: Urgent team coordination, immediate responses

#### @role (e.g., @Core Team, @Event Volunteers)
- **Behavior**: Pings members with that role
- **Requirements**: Role must be mentionable OR sender must have "Mention roles" permission
- **Limits**: Max 5 roles per message (configurable per channel)
- **Examples**: @mods, @staff, @organizers

#### @user (e.g., @Asha Gupta)
- **Behavior**: Pings exactly that person
- **Permissions**: Always allowed unless sender is blocked by target
- **Use Cases**: Direct communication, specific notifications

### System Aliases
- **@mods**: Resolves to admin + moderator roles
- **@staff**: Resolves to admin + moderator + secretary + treasurer
- **@organizers**: Resolves to event_head + pr_lead + admin
- **Configurable**: Admins can create custom aliases

### Advanced Features
- **Silent Mentions**: "Send without push" option
  - Shows in-app highlight but no push notification
  - Useful for acknowledgments without disruption
- **Escaped Mentions**: Prefix with backslash to prevent ping
  - Examples: \@everyone, \@Core Team
  - Renders as plain text

## 🔐 3. Mention Permissions & Safety

### Per-Channel Permissions
Each channel has granular mention controls:

```json
{
  "allow_everyone": false,
  "allow_here": false,
  "allow_role_mentions": true,
  "allow_user_mentions": true,
  "max_role_mentions": 3,
  "max_audience": 100
}
```

### Role-Based Permissions
- **President/VP**: Full mention access
- **Admins**: @everyone with confirmation
- **Moderators**: @here and role mentions
- **Members**: User mentions only
- **Guests**: No mention permissions

### Anti-Abuse Controls

#### Confirmation Modals
- **@everyone**: "This will notify 380 members — proceed?"
- **Audience Count**: Shows exact number of recipients
- **Safety Warning**: "Use #announcements instead?" suggestion

#### Cooldown System
- **@everyone**: 10 minutes between uses
- **@here**: 5 minutes between uses
- **Mass Role Mentions**: 2 minutes between uses
- **Per-User Tracking**: Individual cooldowns

#### Rate Limiting
- **Role Pings**: ≤5 roles per message
- **Total Audience**: Warn if >500 recipients
- **Spam Guard**: Auto-mute for back-to-back mass pings
- **Mod Approval**: Required for repeated violations

#### Audit Logging
- **Complete Tracking**: Who used what, when, where
- **Audience Counts**: Record of notification reach
- **Admin Review**: Accessible to club leadership

## 🔔 4. Notification Levels & Preferences

### Per-Channel Notification Settings
Each member can customize per-channel preferences:

#### All Messages
- **Behavior**: Every message triggers badge and push
- **Use Cases**: Active projects, urgent channels
- **Default**: Committee/project channels

#### Mentions Only (Default for #general)
- **Behavior**: Only @mentions, replies, and keywords
- **Use Cases**: General discussion, social channels
- **Keywords**: Custom alert words (e.g., "auditions", "hackathon")

#### Priority
- **Behavior**: Always push unless explicitly muted
- **Use Cases**: #announcements, emergency channels
- **Bypass**: Can override quiet hours and DND

#### Muted
- **Behavior**: No notifications (optional priority exception)
- **Use Cases**: Archive channels, low-priority discussions
- **Priority Bypass**: Users can opt to receive critical updates

### Global Notification Settings

#### Do Not Disturb
- **Behavior**: Suppress all push notifications
- **Desktop Banners**: Optional (can still show)
- **Priority Override**: Can allow critical notifications

#### Quiet Hours
- **Default**: 11pm–7am
- **Priority Bypass**: Can receive critical updates
- **Configurable**: User-defined time ranges

#### Smart Handoff
- **Mobile Push**: Only when desktop inactive
- **Cross-Platform**: Seamless notification management
- **Battery Optimization**: Respects device settings

#### Email Digest
- **Frequency**: Never, Daily, Weekly
- **Content**: Missed priority notifications
- **Summaries**: Channel activity overviews

### Admin Defaults
- **Join Defaults**: Set per-channel notification levels
- **Minimum Levels**: Enforce minimum notification settings
- **Broadcast Channels**: Cannot mute below "Mentions Only"

## 🚀 5. Notification Routing Logic

### Message Processing Pipeline

#### 1. Parse & Classify
```typescript
interface MessageMentions {
  everyone: boolean;
  here: boolean;
  users: string[];
  roles: string[];
  priority: boolean;
  silent: boolean;
}
```

#### 2. Build Candidate Audience
- **Start**: Channel-visible members
- **@everyone**: All visible members (minus muted if policy allows)
- **@here**: Visible + currently online members
- **Role Mentions**: Add role holders
- **User Mentions**: Add specific users
- **Replies**: Add conversation participants

#### 3. Apply Recipient Preferences
- **Channel Level**: Respect per-channel settings
- **Global Settings**: Apply DND and quiet hours
- **Priority Logic**: Handle priority bypasses
- **Deduplication**: Remove duplicate notifications

#### 4. Send Notifications
- **WebSocket**: In-app banners + badges
- **Mobile Push**: If enabled and appropriate
- **Email**: Only for missed priority or digests

### Priority & Bundling
- **Priority Marking**: #announcements posts automatically marked
- **Bundling**: Multiple pings within 30-60s → single push
- **Cooldown Guard**: Collapse repeated @everyone from same author
- **Smart Grouping**: Logical notification clustering

## 🛡️ 6. Safety & Compliance Features

### #general Safety Policy
- **Posting**: Everyone can post (optionally add slowmode 5-15s)
- **Mentions Allowed**:
  - ✅ @user and limited @role (≤30 members)
  - ❌ @everyone/@here by default
- **Admin Override**: Temporary @everyone with confirmation
- **Safety Measures**:
  - Confirmation modal with audience count
  - Cooldown preview and safety warning
  - "Use #announcements instead?" suggestion
  - Audit logging and admin notification

### #announcements Safety Policy
- **Posting**: Only President/VP/PR/Faculty
- **Mentions**:
  - ✅ @everyone and @role (with confirmation & cooldown)
  - ❌ @here (less useful in official updates)
- **Priority**: Mark all posts priority by default
- **User Options**: Always receive pushes even if muted elsewhere
- **Cross-Posting**: Optional "Also post to: #general, #events, partner clubs"

### Anti-Abuse Measures
- **Progressive Enforcement**: Warning → Cooldown → Mute → Ban
- **Admin Oversight**: All mass mentions logged and reviewable
- **User Education**: Clear guidelines and best practices
- **Automatic Detection**: Pattern recognition for abuse

## 🎨 7. User Interface Components

### Channel Management Interface
- **Visual Organization**: Channels grouped by type and category
- **Permission Display**: Clear indication of mention capabilities
- **Quick Actions**: Create, edit, archive, pin channels
- **Settings Panel**: Granular permission configuration

### Mention Alias Management
- **Alias Creation**: Easy setup of @mods, @staff, etc.
- **Role Mapping**: Visual role selection interface
- **Mentionability**: Toggle mention permissions per alias
- **Bulk Operations**: Efficient alias management

### Notification Preferences
- **Per-Channel Settings**: Individual notification level control
- **Global Options**: DND, quiet hours, smart handoff
- **Keyword Alerts**: Custom notification triggers
- **Priority Overrides**: Critical notification preferences

## 🔧 8. Technical Implementation

### Database Schema
- **6 New Tables**: Complete notification and mention tracking
- **JSONB Permissions**: Flexible permission storage
- **RLS Policies**: Database-level security enforcement
- **Performance Indexes**: Fast permission checking

### Key Functions
- **`can_use_mention`**: Permission validation
- **`get_notification_audience`**: Audience calculation
- **`check_mention_limits`**: Cooldown and rate limiting
- **`is_club_manager`**: Manager role verification

### Real-Time Features
- **WebSocket Notifications**: Instant in-app updates
- **Push Notifications**: Mobile and desktop alerts
- **Presence Tracking**: Online status for @here mentions
- **Live Updates**: Real-time channel activity

## 📱 9. Mobile & Accessibility

### Mobile Optimization
- **Touch-Friendly**: Optimized for mobile devices
- **Push Notifications**: Native mobile alerts
- **Responsive Design**: Works on all screen sizes
- **Battery Efficient**: Smart notification timing

### Accessibility Features
- **Screen Reader Support**: Proper ARIA labels
- **Keyboard Navigation**: Full keyboard support
- **High Contrast**: Accessible color schemes
- **Font Scaling**: Responsive text sizing

## 🚀 10. Next Steps & Implementation

### To Complete Setup
1. **Run New Migrations**:
   - `20250818043000_mentions_notifications.sql`
   - `20250818043500_default_channels.sql`

2. **Initialize Default Channels**:
   - #general, #announcements, #events
   - Default mention aliases (@mods, @staff, @organizers)
   - Recommended notification settings

3. **Configure Club-Specific Settings**:
   - Custom channel types
   - Role-based mention permissions
   - Notification level defaults

4. **Train Club Leaders**:
   - Mention best practices
   - Anti-abuse guidelines
   - Notification management

### Potential Enhancements
- **Advanced Analytics**: Mention usage tracking
- **Smart Notifications**: AI-powered relevance scoring
- **Integration APIs**: Connect with external tools
- **Advanced Moderation**: Automated content filtering

---

## 📞 Support & Best Practices

### Technical Requirements
- Supabase project with latest migrations
- Proper RLS policy configuration
- Real-time subscription setup
- Push notification service configuration

### Best Practices
- Start with recommended channel policies
- Gradually customize based on club needs
- Regular mention usage reviews
- Clear communication guidelines
- Regular notification preference audits

### Safety Guidelines
- Use @everyone sparingly and thoughtfully
- Respect quiet hours and user preferences
- Monitor mention usage patterns
- Educate members on proper mention etiquette
- Regular abuse prevention reviews

This comprehensive system provides enterprise-level communication management with professional-grade safety features, perfect for scaling campus communities while maintaining respectful and efficient communication.
