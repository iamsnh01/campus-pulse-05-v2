import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Touchpad, ArrowLeftRight, ZoomIn, RefreshCw, Zap, Globe } from 'lucide-react';
import { addIOSOptimizedEventListener } from '@/utils/iosCompatibility';

export const TouchGesturesDemo: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const swipeRef = useRef<HTMLDivElement>(null);

  // Swipe navigation
  const handleSwipe = (direction: 'left' | 'right') => {
    if (direction === 'left' && currentSlide < 2) {
      setCurrentSlide(prev => prev + 1);
    } else if (direction === 'right' && currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  };

  // Touch event handlers for swipe with iOS optimizations
  useEffect(() => {
    if (!swipeRef.current) return;

    let startX = 0;
    let isDragging = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      isDragging = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      
      const currentX = e.touches[0].clientX;
      const diffX = startX - currentX;

      if (Math.abs(diffX) > 50) {
        if (diffX > 0) {
          handleSwipe('left');
        } else {
          handleSwipe('right');
        }
        isDragging = false;
      }
    };

    const handleTouchEnd = () => {
      isDragging = false;
    };

    const element = swipeRef.current;
    
    // Use iOS-optimized event listeners for better performance
    addIOSOptimizedEventListener(element, 'touchstart', handleTouchStart);
    addIOSOptimizedEventListener(element, 'touchmove', handleTouchMove);
    addIOSOptimizedEventListener(element, 'touchend', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted p-fluid-md mobile-optimized">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-fluid-2xl">
          <h1 className="text-fluid-4xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Advanced Touch Gestures & Performance
          </h1>
          <p className="text-fluid-base text-muted-foreground mt-fluid-md max-w-4xl mx-auto">
            Experience native mobile touch gestures, performance optimizations, and cross-browser compatibility
          </p>
        </div>

        {/* Touch Gestures Section */}
        <div className="space-fluid-xl">
          <div className="text-center mb-fluid-lg">
            <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Advanced Touch Gestures</h2>
            <p className="text-fluid-base text-muted-foreground">
              Swipe navigation, pinch-to-zoom, pull-to-refresh, and swipe actions that users expect on mobile
            </p>
          </div>

          {/* Swipe Navigation */}
          <Card className="card-connectx">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5" />
                Swipe Navigation
              </CardTitle>
              <CardDescription>
                Swipe left/right to navigate between slides. Touch-friendly with smooth transitions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div ref={swipeRef} className="swipe-navigation bg-card border rounded-lg overflow-hidden">
                <div className="swipe-container" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
                  {['Slide 1', 'Slide 2', 'Slide 3'].map((slide, index) => (
                    <div key={index} className="swipe-slide flex items-center justify-center p-fluid-xl">
                      <div className="text-center">
                        <div className="text-fluid-3xl font-bold text-primary mb-fluid-md">{slide}</div>
                        <p className="text-fluid-base text-muted-foreground">
                          Swipe left or right to navigate between slides
                        </p>
                        <Badge className="mt-fluid-md" variant="outline">
                          Touch Gesture
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="swipe-indicators">
                  {[0, 1, 2].map((index) => (
                    <button
                      key={index}
                      className={`swipe-indicator ${currentSlide === index ? 'active' : ''}`}
                      onClick={() => setCurrentSlide(index)}
                    />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pinch to Zoom */}
          <Card className="card-connectx">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ZoomIn className="w-5 h-5" />
                Pinch-to-Zoom Images
              </CardTitle>
              <CardDescription>
                Use two fingers to pinch and zoom images. Touch-friendly with smooth scaling.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="pinch-zoom-container bg-card border rounded-lg overflow-hidden">
                <div className="aspect-ratio-16-9">
                  <img
                    src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop"
                    alt="Pinch to zoom demo"
                    className="pinch-zoom-image w-full h-full object-cover"
                  />
                </div>
              </div>
              
              <div className="text-center mt-fluid-md">
                <p className="text-fluid-sm text-muted-foreground">
                  Use two fingers to pinch and zoom this image
                </p>
                <Badge className="mt-fluid-sm" variant="secondary">
                  Pinch Gesture
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Performance Section */}
          <Card className="card-connectx">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5" />
                Performance Optimizations
              </CardTitle>
              <CardDescription>
                Optimized images, lazy loading, and efficient CSS for fast mobile performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-fluid-md">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="layout-stable bg-card border rounded-lg overflow-hidden">
                    <img
                      src={`https://images.unsplash.com/photo-${1500000000000 + i}?w=400&h=300&fit=crop&auto=format`}
                      alt={`Optimized image ${i + 1}`}
                      className="image-optimized"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
              
              <div className="text-center mt-fluid-md">
                <p className="text-fluid-sm text-muted-foreground">
                  Images are optimized with GPU acceleration and prevent layout shifts
                </p>
                <Badge className="mt-fluid-sm" variant="secondary">
                  Performance Optimized
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Cross-Browser Section */}
          <Card className="card-connectx">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Cross-Browser Compatibility
              </CardTitle>
              <CardDescription>
                Consistent appearance across Safari iOS, Chrome Android, and other mobile browsers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-fluid-md">
                <div className="safari-ios bg-card border rounded-lg p-fluid-md text-center">
                  <div className="text-fluid-lg font-semibold mb-fluid-sm">Safari iOS</div>
                  <div className="text-fluid-sm text-muted-foreground">
                    -webkit-optimizations
                  </div>
                  <Badge className="mt-fluid-sm" variant="outline">iOS Optimized</Badge>
                </div>
                
                <div className="chrome-android bg-card border rounded-lg p-fluid-md text-center">
                  <div className="text-fluid-lg font-semibold mb-fluid-sm">Chrome Android</div>
                  <div className="text-fluid-sm text-muted-foreground">
                    -webkit-optimizations
                  </div>
                  <Badge className="mt-fluid-sm" variant="outline">Android Optimized</Badge>
                </div>
                
                <div className="firefox-mobile bg-card border rounded-lg p-fluid-md text-center">
                  <div className="text-fluid-lg font-semibold mb-fluid-sm">Firefox Mobile</div>
                  <div className="text-fluid-sm text-muted-foreground">
                    -moz-optimizations
                  </div>
                  <Badge className="mt-fluid-sm" variant="outline">Firefox Optimized</Badge>
                </div>
                
                <div className="edge-mobile bg-card border rounded-lg p-fluid-md text-center">
                  <div className="text-fluid-lg font-semibold mb-fluid-sm">Edge Mobile</div>
                  <div className="text-fluid-sm text-muted-foreground">
                    -ms-optimizations
                  </div>
                  <Badge className="mt-fluid-sm" variant="outline">Edge Optimized</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TouchGesturesDemo;
