import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect, useState, Suspense, lazy, memo } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./contexts/ThemeContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { initVersionCheck } from "./utils/forceUpdate";

// Lazy load all pages for better performance
const CampusMeetup = lazy(() => import("@/pages/CampusMeetup"));
const Landing = lazy(() => import("./pages/Landing").then(m => ({ default: m.Landing })));
const Feed = lazy(() => import("./pages/Feed").then(m => ({ default: m.Feed })));
const Discover = lazy(() => import("./pages/Discover").then(m => ({ default: m.Discover })));
const CampusWall = lazy(() => import("./pages/CampusWall").then(m => ({ default: m.CampusWall })));
const StudentVerification = lazy(() => import("./pages/StudentVerification").then(m => ({ default: m.StudentVerification })));
const Messages = lazy(() => import("./pages/Messages"));
const EnhancedMessages = lazy(() => import("./pages/EnhancedMessages").then(m => ({ default: m.EnhancedMessages })));
const Contact = lazy(() => import("./pages/Contact"));
const Verification = lazy(() => import("./pages/Verification").then(m => ({ default: m.Verification })));
const SmartMatch = lazy(() => import("./pages/SmartMatch").then(m => ({ default: m.SmartMatch })));
const SettingsPage = lazy(() => import("./pages/Settings").then(m => ({ default: m.SettingsPage })));
const Profile = lazy(() => import("./pages/Profile").then(m => ({ default: m.Profile })));
const Clubs = lazy(() => import("./pages/Clubs"));
const ClubDetail = lazy(() => import("./pages/ClubDetail").then(m => ({ default: m.ClubDetail })));
const ClubManage = lazy(() => import("./pages/ClubManage").then(m => ({ default: m.ClubManage })));
const WorkingGroupManage = lazy(() => import("./pages/WorkingGroupManage").then(m => ({ default: m.WorkingGroupManage })));
const Notifications = lazy(() => import("./pages/Notifications").then(m => ({ default: m.Notifications })));
const Onboarding = lazy(() => import("./pages/Onboarding").then(m => ({ default: m.Onboarding })));
const Auth = lazy(() => import("./pages/Auth").then(m => ({ default: m.Auth })));
const ResetPassword = lazy(() => import("./pages/ResetPassword").then(m => ({ default: m.ResetPassword })));
const AdminLogin = lazy(() => import("./pages/AdminLogin").then(m => ({ default: m.AdminLogin })));
const AdminCollegeManagement = lazy(() => import("./pages/AdminCollegeManagement").then(m => ({ default: m.AdminCollegeManagement })));
const LensOfTruth = lazy(() => import("./pages/LensOfTruth"));
const NotFound = lazy(() => import("./pages/NotFound"));
const GlobalFeed = lazy(() => import("./pages/GlobalFeed"));
const PublicClub = lazy(() => import("./pages/PublicClub"));
const EventForm = lazy(() => import("./pages/EventForm"));
const WebRTCTest = lazy(() => import("./pages/WebRTCTest"));
const PostDetail = lazy(() => import("./pages/PostDetail"));
const ModernCSSDemo = lazy(() => import("./components/ModernCSSDemo"));
const ProgressiveEnhancementDemo = lazy(() => import("./components/ProgressiveEnhancementDemo"));
const TouchGesturesDemo = lazy(() => import("./components/TouchGesturesDemo"));

// Import route components
import { AdminProtectedRoute } from "./components/AdminProtectedRoute";
import { ProtectedRoute } from "./components/ProtectedRoute";

// Import global components
import { useGlobalCallListener } from "./hooks/useGlobalCallListener";
import { useActivityTracker } from "./hooks/useActivityTracker";
import { useRealtimeNotifications } from "./hooks/useRealtimeNotifications";
import { IncomingCallDialog } from "./components/IncomingCallDialog";
import { CallInterface } from "./components/calling/CallInterface";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { NotificationPermissionRequest } from "./components/NotificationPermissionRequest";
import PerformanceMonitor from "./components/PerformanceMonitor";
import { addResourceHints, measureWebVitals } from "./utils/performance";
import { ultraFastInit } from "./utils/ultraFast";
import { ultraFastInit as ultraOptimizedInit } from "./utils/ultraOptimized";
import { microInit } from "./utils/microOptimizations";
import "./utils/performanceTest";
import "./utils/ultraPerformanceTest";

// Temporarily disabled globalErrorHandler to prevent infinite recursion
// let globalErrorHandler: any = null;
// try {
//   const { globalErrorHandler: handler } = require("./utils/globalErrorHandler");
//   globalErrorHandler = handler;
// } catch (error) {
//   console.warn("Global error handler failed to load:", error);
// }

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Loading component for Suspense
const PageLoader = memo(() => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading...</p>
    </div>
  </div>
));
PageLoader.displayName = 'PageLoader';

const AppContent = () => {
  const { incomingCall, incomingCallInfo, acceptCall, rejectCall } = useGlobalCallListener();
  const { incrementProfileView, awardBadge } = useActivityTracker();
  const [activeCall, setActiveCall] = useState<{
    callId: string;
    callType: 'audio' | 'video';
    recipientId: string;
    recipientName: string;
    recipientAvatar?: string;
    isIncoming: boolean;
  } | null>(null);
  
  // Initialize real-time notifications
  useRealtimeNotifications();
  
  const handleAcceptCall = async () => {
    const callInfo = await acceptCall();
    if (callInfo && incomingCall && incomingCallInfo) {
      // Open the call interface
      setActiveCall({
        callId: callInfo.callId,
        callType: callInfo.callType,
        recipientId: incomingCall.caller_id,
        recipientName: incomingCallInfo.name,
        recipientAvatar: incomingCallInfo.avatar,
        isIncoming: true
      });
    }
  };

  const handleRejectCall = () => {
    rejectCall();
  };

  return (
    <ErrorBoundary>
      <NotificationProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/verification" element={<Verification />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            {/* <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>} /> */}
            <Route path="/admin/colleges" element={<AdminProtectedRoute><AdminCollegeManagement /></AdminProtectedRoute>} />
            <Route path="/student-verification" element={<ProtectedRoute><StudentVerification /></ProtectedRoute>} />
            <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
            <Route path="/post/:postId" element={<ProtectedRoute><PostDetail /></ProtectedRoute>} />
            <Route path="/discover" element={<ProtectedRoute><Discover /></ProtectedRoute>} />
            <Route path="/campus-wall" element={<ProtectedRoute><CampusWall /></ProtectedRoute>} />
            <Route path="/meetup" element={<ProtectedRoute><CampusMeetup /></ProtectedRoute>} />
            <Route path="/clubs" element={<ProtectedRoute><Clubs /></ProtectedRoute>} />
            <Route path="/clubs/:id" element={<ProtectedRoute><ClubDetail /></ProtectedRoute>} />
            <Route path="/clubs/:clubId/manage" element={<ProtectedRoute><ClubManage /></ProtectedRoute>} />
            <Route path="/clubs/:clubId/groups/:groupId/manage" element={<ProtectedRoute><WorkingGroupManage /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
            <Route path="/enhanced-messages" element={<ProtectedRoute><EnhancedMessages /></ProtectedRoute>} />
            <Route path="/smart-match" element={<ProtectedRoute><SmartMatch /></ProtectedRoute>} />
            <Route path="/lens-of-truth" element={<LensOfTruth />} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/profile/:userId" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
            <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
            <Route path="/global" element={<ProtectedRoute><GlobalFeed /></ProtectedRoute>} />
            <Route path="/c/:slug" element={<ProtectedRoute><PublicClub /></ProtectedRoute>} />
            <Route path="/event-form/:eventId" element={<ProtectedRoute><EventForm /></ProtectedRoute>} />
            <Route path="/webrtc-test" element={<ProtectedRoute><WebRTCTest /></ProtectedRoute>} />
            <Route path="/css-demo" element={<ModernCSSDemo />} />
            <Route path="/progressive-demo" element={<ProgressiveEnhancementDemo />} />
            <Route path="/touch-gestures-demo" element={<TouchGesturesDemo />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </NotificationProvider>

      {/* Global Incoming Call Dialog */}
      {incomingCall && incomingCallInfo && !activeCall && (
        <IncomingCallDialog
          isOpen={true}
          callerName={incomingCallInfo.name}
          callerAvatar={incomingCallInfo.avatar}
          callType={incomingCall.call_type}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
        />
      )}

      {/* Active Call Interface */}
      {activeCall && (
        <CallInterface
          isOpen={true}
          onClose={() => setActiveCall(null)}
          callType={activeCall.callType}
          recipientId={activeCall.recipientId}
          recipientName={activeCall.recipientName}
          recipientAvatar={activeCall.recipientAvatar}
          isIncoming={activeCall.isIncoming}
          callId={activeCall.callId}
        />
      )}

      {/* Notification Permission Request */}
      <NotificationPermissionRequest />
    </ErrorBoundary>
  );
};

function App() {
  // Initialize ultra-fast performance optimizations
  useEffect(() => {
    initVersionCheck();
    addResourceHints();
    measureWebVitals();
    ultraFastInit();
    ultraOptimizedInit();
    microInit();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <TooltipProvider>
            <BrowserRouter>
              <AppContent />
              <Toaster />
              <Sonner />
              <PerformanceMonitor />
            </BrowserRouter>
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
