# 🚀 Real-Time Notification System

A comprehensive real-time notification system that provides instant alerts for messages, connection requests, and posts from connections.

## ✨ Features

### 🔔 **Real-Time Notifications**
- **Instant Delivery**: Notifications appear in real-time without page refresh
- **Multiple Types**: Messages, connection requests, posts, likes, comments
- **Smart Filtering**: Only shows relevant notifications for each user
- **Audio Alerts**: Gentle notification sounds for new alerts

### 📱 **Notification Types**
1. **Messages** - New direct messages from other users
2. **Connection Requests** - Someone wants to connect with you
3. **Posts** - New posts from your connections
4. **Likes** - Someone liked your post
5. **Comments** - New comments on posts
6. **Connection Accepted** - Your connection request was accepted

### 🎯 **Smart Features**
- **Unread Count**: Shows number of unread notifications
- **Mark as Read**: Click to mark individual notifications as read
- **Mark All Read**: Bulk action to mark all notifications as read
- **Clear Notifications**: Remove individual or all notifications
- **Smart Navigation**: Click notifications to go directly to relevant content

## 🏗️ Architecture

### **Frontend Components**
- `NotificationContext` - Global notification state management
- `NotificationBell` - UI component showing notification count and dropdown
- Real-time subscriptions for instant updates

### **Backend Infrastructure**
- `notifications` table with proper indexing
- Row Level Security (RLS) policies
- Database functions for CRUD operations
- Real-time subscriptions via Supabase

## 🚀 Setup Instructions

### 1. **Database Setup**
Run the setup script to create the notifications table and functions:

```bash
node scripts/setup-notifications.cjs
```

**Prerequisites:**
- Set `VITE_SUPABASE_SERVICE_ROLE_KEY` in your `.env` file
- Ensure you have the `exec_sql` RPC function available in Supabase

### 2. **Frontend Integration**
The notification system is automatically integrated into the app via:

- `NotificationProvider` wraps the entire application
- `NotificationBell` appears in the navigation header
- Real-time subscriptions are automatically established

### 3. **Environment Variables**
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

## 📊 Database Schema

### **notifications Table**
```sql
CREATE TABLE notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('message', 'connection_request', 'post', 'like', 'comment', 'connection_accepted')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  related_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  related_post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  related_message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);
```

### **Indexes**
- `idx_notifications_user_id` - Fast user lookups
- `idx_notifications_created_at` - Time-based sorting
- `idx_notifications_read` - Unread count queries
- `idx_notifications_type` - Type-based filtering

### **RLS Policies**
- Users can only view their own notifications
- Users can only update their own notifications
- Users can only delete their own notifications

## ⚙️ Database Functions

### **create_notification**
Creates a new notification for a user.

```sql
SELECT create_notification(
  'user-uuid',
  'message',
  'New Message',
  'Someone sent you a message',
  'sender-uuid',
  NULL,
  'message-uuid'
);
```

### **mark_notifications_read**
Marks notifications as read.

```sql
-- Mark all as read
SELECT mark_notifications_read('user-uuid');

-- Mark specific notifications as read
SELECT mark_notifications_read('user-uuid', ARRAY['notif-1', 'notif-2']);
```

### **clear_notifications**
Removes notifications.

```sql
-- Clear all notifications
SELECT clear_notifications('user-uuid');

-- Clear specific notifications
SELECT clear_notifications('user-uuid', ARRAY['notif-1', 'notif-2']);
```

## 🔄 Real-Time Subscriptions

The system automatically subscribes to:

1. **New Notifications** - Direct database notifications
2. **New Messages** - Real-time message alerts
3. **Connection Requests** - Instant connection alerts
4. **New Posts** - Posts from connections

## 🎨 UI Components

### **NotificationBell**
- Shows unread count badge
- Dropdown with all notifications
- Mark as read functionality
- Clear individual notifications
- Smart navigation to relevant content

### **Notification Context**
- Global state management
- Real-time updates
- Toast notifications
- Audio alerts

## 📱 Usage Examples

### **Creating Notifications**
```typescript
import { useNotifications } from '@/contexts/NotificationContext';

const { refreshNotifications } = useNotifications();

// The system automatically creates notifications for:
// - New messages
// - Connection requests
// - Posts from connections
// - Likes and comments
```

### **Custom Notifications**
```typescript
// You can create custom notifications using the database function
const { data, error } = await supabase.rpc('create_notification', {
  p_user_id: userId,
  p_type: 'custom',
  p_title: 'Custom Title',
  p_message: 'Custom message content',
  p_metadata: { customData: 'value' }
});
```

## 🔧 Customization

### **Adding New Notification Types**
1. Update the `type` CHECK constraint in the database
2. Add new type to the `Notification` interface
3. Update the `getNotificationIcon` and `getNotificationColor` functions
4. Add handling in the `handleNotificationClick` function

### **Modifying Notification Behavior**
- Edit `NotificationContext.tsx` for subscription logic
- Modify `NotificationBell.tsx` for UI changes
- Update database functions for backend changes

## 🚨 Troubleshooting

### **Common Issues**

1. **Notifications not appearing**
   - Check if `NotificationProvider` wraps your app
   - Verify database setup completed successfully
   - Check browser console for errors

2. **Real-time not working**
   - Ensure Supabase real-time is enabled
   - Check network connectivity
   - Verify RLS policies are correct

3. **Permission errors**
   - Run the setup script with service role key
   - Check if functions were created successfully
   - Verify user authentication

### **Debug Mode**
Enable debug logging by adding to your environment:
```env
VITE_DEBUG_NOTIFICATIONS=true
```

## 📈 Performance Considerations

- **Indexes**: All queries are properly indexed
- **Pagination**: Notifications are limited to 50 most recent
- **Lazy Loading**: Notifications are fetched on demand
- **Real-time**: Uses efficient Supabase subscriptions

## 🔮 Future Enhancements

- **Push Notifications**: Browser push notifications
- **Email Notifications**: Email alerts for important events
- **Notification Preferences**: User-configurable notification settings
- **Advanced Filtering**: Filter by type, date, importance
- **Notification Groups**: Group related notifications
- **Snooze Functionality**: Temporarily hide notifications

## 📚 API Reference

### **NotificationContext Methods**
- `notifications` - Array of all notifications
- `unreadCount` - Number of unread notifications
- `markAsRead(id)` - Mark specific notification as read
- `markAllAsRead()` - Mark all notifications as read
- `clearNotification(id)` - Remove specific notification
- `clearAllNotifications()` - Remove all notifications
- `refreshNotifications()` - Refresh notification list

### **Database Functions**
- `create_notification()` - Create new notification
- `mark_notifications_read()` - Mark notifications as read
- `clear_notifications()` - Remove notifications

## 🤝 Contributing

When adding new notification types or features:

1. Update the database schema if needed
2. Modify the TypeScript interfaces
3. Update the UI components
4. Add proper error handling
5. Test real-time functionality
6. Update this documentation

---

**🎉 The notification system is now fully integrated and ready to provide real-time alerts for all user activities!**
