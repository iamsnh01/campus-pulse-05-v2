import React, { useState, useEffect, Suspense, lazy, useMemo, useCallback } from 'react';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { Camera, MessageCircle, Image as ImageIcon, Trophy, Users, TrendingUp, AlertCircle, Loader2 } from 'lucide-react';

// Lazy load components for better performance
const PhotographerChat = lazy(() => import('@/components/lens-of-truth/PhotographerChat'));
const PhotoGallery = lazy(() => import('@/components/lens-of-truth/PhotoGallery'));
const PhotoUpload = lazy(() => import('@/components/lens-of-truth/PhotoUpload'));
const UserProfileModal = lazy(() => import('@/components/lens-of-truth/UserProfileModal'));
const PhotoRankings = lazy(() => import('@/components/lens-of-truth/PhotoRankings'));

export default function LensOfTruth() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('chat');
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [selectedUser, setSelectedUser] = useState<{
    id: string;
    username: string;
    avatar?: string;
  } | null>(null);
  
  // Track loaded tabs to prevent unnecessary re-renders
  const [loadedTabs, setLoadedTabs] = useState<Set<string>>(new Set(['chat']));
  
  // Function to refresh rankings when new photos are uploaded
  const refreshRankings = useCallback(() => {
    // This will trigger a refresh of the PhotoRankings component
    // by changing the key, which forces a re-render
    setActiveTab(prev => prev);
  }, []);

  // Handle tab change with performance optimization
  const handleTabChange = useCallback((newTab: string) => {
    if (newTab === activeTab) return; // Prevent unnecessary re-renders
    
    // Mark tab as loaded immediately to prevent re-rendering
    setLoadedTabs(prev => new Set([...prev, newTab]));
    setActiveTab(newTab);
  }, [activeTab]);

  // Loading component for lazy-loaded tabs
  const TabLoading = useMemo(() => () => (
    <div className="flex items-center justify-center py-8 sm:py-16">
      <div className="text-center">
        <Loader2 className="w-8 h-8 sm:w-6 sm:h-6 animate-spin text-primary mx-auto mb-3" />
        <p className="text-sm sm:text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  ), []);

  // Allow guest access for chat functionality

  return (
    <Layout>
      <div className="min-h-screen w-full px-2 sm:px-3 lg:px-4 xl:px-6 py-2 sm:py-3 lg:py-4 overflow-x-hidden">
        <div className="max-w-7xl mx-auto h-full">
          {/* Page Header */}
          <div className="mb-3 sm:mb-4 lg:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-gradient-to-r from-primary to-primary/70 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-110 group flex-shrink-0">
                <Camera className="w-4 h-4 sm:w-5 sm:w-5 lg:w-6 lg:h-6 text-primary-foreground transition-transform duration-300 group-hover:rotate-12" />
                <div className="absolute inset-0 bg-gradient-to-r from-primary/40 to-primary/30 rounded-full opacity-0 group-hover:opacity-30 transition-opacity duration-300" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg lg:text-xl xl:text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent hover:from-primary/80 hover:to-primary/60 transition-all duration-300 truncate">
                  Lens of Truth
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground transition-colors duration-300 hover:text-primary truncate">
                  Photographer Community
                </p>
              </div>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPhotoUpload(true)}
              className="group relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg hover:border-primary bg-background border-border text-foreground hover:bg-accent hover:text-accent-foreground flex-shrink-0 w-full sm:w-auto justify-center"
            >
              <ImageIcon className="w-3 w-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
              <span className="text-xs sm:text-sm transition-colors duration-300">Share Photo</span>
            </Button>
          </div>

          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <div className="border-b px-1 sm:px-4 lg:px-6 animate-in fade-in duration-200">
              <TabsList className="grid w-full grid-cols-3 bg-muted border border-border p-1 rounded-lg shadow-sm touch-manipulation">
                <TabsTrigger 
                  value="chat" 
                  className="flex items-center justify-center gap-1 sm:gap-2 transition-all duration-200 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:scale-105 hover:scale-102 hover:shadow-md text-xs sm:text-sm text-muted-foreground hover:text-foreground py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                >
                  <MessageCircle className="w-4 h-4 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:scale-110" />
                  <span className="hidden sm:inline">Live Chat</span>
                  <span className="sm:hidden">Chat</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="gallery" 
                  className="flex items-center justify-center gap-1 sm:gap-2 transition-all duration-200 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:scale-105 hover:scale-102 hover:shadow-md text-xs sm:text-sm text-muted-foreground hover:text-foreground py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                >
                  <ImageIcon className="w-4 h-4 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:scale-110" />
                  <span className="hidden sm:inline">Photo Gallery</span>
                  <span className="sm:hidden">Gallery</span>
                </TabsTrigger>
                <TabsTrigger 
                  value="rankings" 
                  className="flex items-center justify-center gap-1 sm:gap-2 transition-all duration-200 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-lg data-[state=active]:scale-105 hover:scale-102 hover:shadow-md text-xs sm:text-sm text-muted-foreground hover:text-foreground py-2 sm:py-1 min-h-[44px] sm:min-h-0"
                >
                  <Trophy className="w-4 h-4 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:scale-110" />
                  <span className="hidden sm:inline">Rankings</span>
                  <span className="sm:hidden">Ranks</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="chat" className="mt-2 sm:mt-0 animate-in fade-in duration-200">
              <Suspense fallback={<TabLoading />}>
                <PhotographerChat key="chat" />
              </Suspense>
            </TabsContent>

            <TabsContent value="gallery" className="mt-2 sm:mt-0 animate-in fade-in duration-200">
              <Suspense fallback={<TabLoading />}>
                {loadedTabs.has('gallery') ? (
                  <PhotoGallery key="gallery" />
                ) : (
                  <div className="flex items-center justify-center py-8 sm:py-16">
                    <div className="text-center">
                      <ImageIcon className="w-10 h-10 sm:w-8 sm:h-8 text-muted-foreground mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">Click to load Photo Gallery</p>
                    </div>
                  </div>
                )}
              </Suspense>
            </TabsContent>

            <TabsContent value="rankings" className="mt-2 sm:mt-0 animate-in fade-in duration-200">
              <Suspense fallback={<TabLoading />}>
                {loadedTabs.has('rankings') ? (
                  <PhotoRankings key="rankings" />
                ) : (
                  <div className="flex items-center justify-center py-8 sm:py-16">
                    <div className="text-center">
                      <Trophy className="w-10 h-10 sm:w-8 sm:h-8 text-muted-foreground mx-auto mb-3" />
                      <p className="text-sm text-muted-foreground">Click to load Rankings</p>
                    </div>
                  </div>
                )}
              </Suspense>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Photo Upload Modal */}
      {showPhotoUpload && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-auto bg-background rounded-lg mx-2">
            <div className="p-3 sm:p-4 border-b flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold truncate">Share Your Photography</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPhotoUpload(false)}
                className="flex-shrink-0 p-2"
              >
                ✕
              </Button>
            </div>
            
            <div className="p-3 sm:p-4">
              <Suspense fallback={<TabLoading />}>
                <PhotoUpload
                  onPhotoUploaded={() => {
                    setShowPhotoUpload(false);
                    // Refresh the gallery if it's active
                    if (activeTab === 'gallery') {
                      // You could add a refresh function here
                    }
                  }}
                  onRefreshRankings={refreshRankings}
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {selectedUser && (
        <Suspense fallback={<TabLoading />}>
          <UserProfileModal
            userId={selectedUser.id}
            username={selectedUser.username}
            avatar={selectedUser.avatar}
            isOpen={!!selectedUser}
            onClose={() => setSelectedUser(null)}
          />
        </Suspense>
      )}
    </Layout>
  );
}
