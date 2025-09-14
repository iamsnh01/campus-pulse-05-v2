import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Fingerprint, // Use instead of Touch
  Smartphone, 
  Zap, 
  Globe, 
  Hand, // Use instead of Swipe
  ZoomIn, 
  RefreshCw, 
  Settings,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Star,
  Heart,
  Share2,
  Download
} from 'lucide-react';

export const AdvancedTouchGesturesDemo: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'gestures' | 'performance' | 'compatibility'>('gestures');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState({
    fps: 60,
    memory: 0,
    loadTime: 0
  });

  const swipeRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<HTMLDivElement>(null);
  const pullToRefreshRef = useRef<HTMLDivElement>(null);
  const swipeActionsRef = useRef<HTMLDivElement>(null);

  const tabs = [
    { id: 'gestures', label: 'Touch Gestures', icon: Fingerprint },
    { id: 'performance', label: 'Performance', icon: Zap },
    { id: 'compatibility', label: 'Cross-Browser', icon: Globe }
  ];

  // Performance monitoring
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    
    const measurePerformance = () => {
      const currentTime = performance.now();
      frameCount++;
      
      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        const memory = (performance as any).memory ? Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024) : 0;
        
        setPerformanceMetrics(prev => ({
          ...prev,
          fps,
          memory
        }));
        
        frameCount = 0;
        lastTime = currentTime;
      }
      
      requestAnimationFrame(measurePerformance);
    };
    
    requestAnimationFrame(measurePerformance);
  }, []);

  // Swipe navigation
  const handleSwipe = useCallback((direction: 'left' | 'right') => {
    if (direction === 'left' && currentSlide < 2) {
      setCurrentSlide(prev => prev + 1);
    } else if (direction === 'right' && currentSlide > 0) {
      setCurrentSlide(prev => prev - 1);
    }
  }, [currentSlide]);

  // Touch event handlers for swipe
  useEffect(() => {
    if (!swipeRef.current) return;

    let startX = 0;
    let startY = 0;
    let isDragging = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      isDragging = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      
      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const diffX = startX - currentX;
      const diffY = startY - currentY;

      // Check if horizontal swipe is more significant than vertical
      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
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
    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleSwipe]);

  // Pinch to zoom
  useEffect(() => {
    if (!pinchRef.current) return;

    let initialDistance = 0;
    let initialScale = 1;
    let currentScale = 1;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        initialDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        initialScale = currentScale;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const currentDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        
        const scale = (currentDistance / initialDistance) * initialScale;
        currentScale = Math.min(Math.max(scale, 0.5), 3);
        
        const img = pinchRef.current?.querySelector('img');
        if (img) {
          img.style.transform = `scale(${currentScale})`;
          img.classList.toggle('zoomed', currentScale > 1);
        }
      }
    };

    const element = pinchRef.current;
    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  // Pull to refresh
  useEffect(() => {
    if (!pullToRefreshRef.current) return;

    let startY = 0;
    let currentY = 0;
    let isPulling = false;

    const handleTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      currentY = e.touches[0].clientY;
      const diffY = currentY - startY;
      
      if (diffY > 0 && window.scrollY === 0) {
        isPulling = true;
        const indicator = pullToRefreshRef.current?.querySelector('.pull-to-refresh-indicator');
        if (indicator) {
          indicator.classList.add('pulling');
        }
      }
    };

    const handleTouchEnd = () => {
      if (isPulling) {
        setIsRefreshing(true);
        const indicator = pullToRefreshRef.current?.querySelector('.pull-to-refresh-indicator');
        if (indicator) {
          indicator.classList.remove('pulling');
          indicator.classList.add('refreshing');
        }
        
        // Simulate refresh
        setTimeout(() => {
          setIsRefreshing(false);
          if (indicator) {
            indicator.classList.remove('refreshing');
          }
        }, 2000);
        
        isPulling = false;
      }
    };

    const element = pullToRefreshRef.current;
    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  // Swipe actions
  useEffect(() => {
    if (!swipeActionsRef.current) return;

    let startX = 0;
    let currentX = 0;
    let isDragging = false;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      isDragging = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;
      
      currentX = e.touches[0].clientX;
      const diffX = startX - currentX;
      
      if (diffX > 0) {
        const content = swipeActionsRef.current?.querySelector('.swipe-actions-content') as HTMLElement;
        if (content) {
          const translateX = Math.min(diffX, 120);
          content.style.transform = `translateX(-${translateX}px)`;
        }
      }
    };

    const handleTouchEnd = () => {
      isDragging = false;
      const content = swipeActionsRef.current?.querySelector('.swipe-actions-content') as HTMLElement;
      if (content) {
        const currentTranslate = parseInt(content.style.transform.replace('translateX(-', '').replace('px)', '') || '0');
        if (currentTranslate > 60) {
          content.style.transform = 'translateX(-120px)';
        } else {
          content.style.transform = 'translateX(0)';
        }
      }
    };

    const element = swipeActionsRef.current;
    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });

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

        {/* Tab Navigation */}
        <div className="flex flex-wrap justify-center gap-fluid-sm mb-fluid-xl">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? 'default' : 'outline'}
                onClick={() => setActiveTab(tab.id as any)}
                className="flex items-center gap-2 px-fluid-md py-fluid-sm touch-friendly"
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </Button>
            );
          })}
        </div>

        {/* Performance Monitor */}
        <div className="performance-monitor">
          <div className="performance-metric">
            <span>FPS:</span>
            <span className={performanceMetrics.fps >= 50 ? 'text-green-500' : 'text-red-500'}>
              {performanceMetrics.fps}
            </span>
          </div>
          <div className="performance-metric">
            <span>Memory:</span>
            <span>{performanceMetrics.memory}MB</span>
          </div>
          <div className="performance-metric">
            <span>Load:</span>
            <span>{performanceMetrics.loadTime}ms</span>
          </div>
        </div>

        {/* Content Sections */}
        {activeTab === 'gestures' && <TouchGesturesSection 
          currentSlide={currentSlide}
          swipeRef={swipeRef}
          pinchRef={pinchRef}
          pullToRefreshRef={pullToRefreshRef}
          swipeActionsRef={swipeActionsRef}
          isRefreshing={isRefreshing}
        />}
        {activeTab === 'performance' && <PerformanceSection />}
        {activeTab === 'compatibility' && <CrossBrowserSection />}
      </div>
    </div>
  );
};

// Touch Gestures Section
const TouchGesturesSection: React.FC<{
  currentSlide: number;
  swipeRef: React.RefObject<HTMLDivElement>;
  pinchRef: React.RefObject<HTMLDivElement>;
  pullToRefreshRef: React.RefObject<HTMLDivElement>;
  swipeActionsRef: React.RefObject<HTMLDivElement>;
  isRefreshing: boolean;
}> = ({ currentSlide, swipeRef, pinchRef, pullToRefreshRef, swipeActionsRef, isRefreshing }) => {
  const [localSlide, setCurrentSlide] = useState(currentSlide);
  
  useEffect(() => {
    setCurrentSlide(currentSlide);
  }, [currentSlide]);
  
  return (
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
          <Hand className="w-5 h-5" />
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
        
        <div className="flex justify-center gap-fluid-md mt-fluid-md">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentSlide(prev => Math.max(0, prev - 1))}
            disabled={currentSlide === 0}
            className="touch-friendly"
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentSlide(prev => Math.min(2, prev + 1))}
            disabled={currentSlide === 2}
            className="touch-friendly"
          >
            Next
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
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
        <div ref={pinchRef} className="pinch-zoom-container bg-card border rounded-lg overflow-hidden">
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

    {/* Pull to Refresh */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCw className="w-5 h-5" />
          Pull-to-Refresh
        </CardTitle>
        <CardDescription>
          Pull down from the top to refresh content. Native mobile behavior.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div ref={pullToRefreshRef} className="pull-to-refresh bg-card border rounded-lg overflow-hidden">
          <div className="pull-to-refresh-indicator">
            {isRefreshing ? (
              <div className="pull-to-refresh-spinner" />
            ) : (
              <div className="flex items-center gap-fluid-sm">
                <RefreshCw className="w-5 h-5" />
                <span className="text-fluid-sm">Pull to refresh</span>
              </div>
            )}
          </div>
          
          <div className="p-fluid-xl">
            <div className="text-center">
              <div className="text-fluid-lg font-semibold mb-fluid-sm">Content Area</div>
              <p className="text-fluid-sm text-muted-foreground">
                Pull down from the top to trigger refresh
              </p>
              {isRefreshing && (
                <Badge className="mt-fluid-sm" variant="default">
                  Refreshing...
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Swipe Actions */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Hand className="w-5 h-5" />
          Swipe Actions
        </CardTitle>
        <CardDescription>
          Swipe left on items to reveal action buttons. Common mobile pattern.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-fluid-md">
          {['Item 1', 'Item 2', 'Item 3'].map((item, index) => (
            <div key={index} ref={swipeActionsRef} className="swipe-actions bg-card border rounded-lg overflow-hidden">
              <div className="swipe-actions-content p-fluid-md">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-fluid-base font-medium">{item}</div>
                    <div className="text-fluid-sm text-muted-foreground">
                      Swipe left to reveal actions
                    </div>
                  </div>
                  <Badge variant="outline">Swipe</Badge>
                </div>
              </div>
              
              <div className="swipe-actions-background">
                <button className="swipe-action-button">
                  <Star className="w-4 h-4" />
                </button>
                <button className="swipe-action-button">
                  <Heart className="w-4 h-4" />
                </button>
                <button className="swipe-action-button">
                  <Share2 className="w-4 h-4" />
                </button>
                <button className="swipe-action-button">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  </div>
  );
};

// Performance Section
const PerformanceSection: React.FC = () => (
  <div className="space-fluid-xl">
    <div className="text-center mb-fluid-lg">
      <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Performance Optimizations</h2>
      <p className="text-fluid-base text-muted-foreground">
        Optimized images, lazy loading, and efficient CSS for fast mobile performance
      </p>
    </div>

    {/* Optimized Images */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Optimized Images
        </CardTitle>
        <CardDescription>
          Images optimized for performance with GPU acceleration and layout stability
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

    {/* Lazy Loading */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="w-5 h-5" />
          Lazy Loading
        </CardTitle>
        <CardDescription>
          Images load progressively with shimmer effects and smooth transitions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-fluid-md">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="image-lazy loaded bg-card border rounded-lg overflow-hidden">
              <img
                src={`https://images.unsplash.com/photo-${1600000000000 + i}?w=600&h=400&fit=crop&auto=format`}
                alt={`Lazy loaded image ${i + 1}`}
                className="w-full h-48 object-cover"
                loading="lazy"
              />
            </div>
          ))}
        </div>
        
        <div className="text-center mt-fluid-md">
          <p className="text-fluid-sm text-muted-foreground">
            Images load with shimmer effects and smooth opacity transitions
          </p>
          <Badge className="mt-fluid-sm" variant="outline">
            Lazy Loading
          </Badge>
        </div>
      </CardContent>
    </Card>

    {/* Efficient Animations */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Efficient Animations
        </CardTitle>
        <CardDescription>
          GPU-accelerated animations with will-change and transform optimizations
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-fluid-md">
          {['Hover', 'Scale', 'Rotate'].map((type, i) => (
            <div
              key={i}
              className="animate-efficient bg-card border rounded-lg p-fluid-lg text-center cursor-pointer touch-friendly"
            >
              <div className="text-fluid-lg font-semibold mb-fluid-sm">{type}</div>
              <div className="text-fluid-sm text-muted-foreground">
                Hover to see GPU acceleration
              </div>
            </div>
          ))}
        </div>
        
        <div className="text-center mt-fluid-md">
          <p className="text-fluid-sm text-muted-foreground">
            Animations use GPU acceleration and efficient CSS properties
          </p>
          <Badge className="mt-fluid-sm" variant="secondary">
            GPU Accelerated
          </Badge>
        </div>
      </CardContent>
    </Card>
  </div>
);

// Cross-Browser Compatibility Section
const CrossBrowserSection: React.FC = () => (
  <div className="space-fluid-xl">
    <div className="text-center mb-fluid-lg">
      <h2 className="text-fluid-2xl font-semibold mb-fluid-sm">Cross-Browser Compatibility</h2>
      <p className="text-fluid-base text-muted-foreground">
        Consistent appearance and functionality across Safari iOS, Chrome Android, and other mobile browsers
      </p>
    </div>

    {/* Browser Detection */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="w-5 h-5" />
          Browser Detection
        </CardTitle>
        <CardDescription>
          Automatic detection and optimization for different mobile browsers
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

    {/* Accessibility Features */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Accessibility & Preferences
        </CardTitle>
        <CardDescription>
          Support for user preferences like reduced motion, high contrast, and dark mode
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-fluid-md">
          <div className="bg-card border rounded-lg p-fluid-md text-center">
            <div className="text-fluid-lg font-semibold mb-fluid-sm">Reduced Motion</div>
            <div className="text-fluid-sm text-muted-foreground">
              Respects user motion preferences
            </div>
            <Badge className="mt-fluid-sm" variant="outline">Accessibility</Badge>
          </div>
          
          <div className="bg-card border rounded-lg p-fluid-md text-center">
            <div className="text-fluid-lg font-semibold mb-fluid-sm">High Contrast</div>
            <div className="text-fluid-sm text-muted-foreground">
              Enhanced borders and outlines
            </div>
            <Badge className="mt-fluid-sm" variant="outline">Accessibility</Badge>
          </div>
          
          <div className="bg-card border rounded-lg p-fluid-md text-center">
            <div className="text-fluid-lg font-semibold mb-fluid-sm">Dark Mode</div>
            <div className="text-fluid-sm text-muted-foreground">
              Automatic theme detection
            </div>
            <Badge className="mt-fluid-sm" variant="outline">Accessibility</Badge>
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Touch Device Optimization */}
    <Card className="card-connectx">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="w-5 h-5" />
          Touch Device Optimization
        </CardTitle>
        <CardDescription>
          Automatic optimization for touch devices with proper touch targets and gestures
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="touch-device bg-card border rounded-lg p-fluid-md">
          <div className="text-center">
            <div className="text-fluid-lg font-semibold mb-fluid-sm">Touch Optimized</div>
            <p className="text-fluid-sm text-muted-foreground mb-fluid-md">
              This interface automatically optimizes for touch devices
            </p>
            
            <div className="flex flex-wrap justify-center gap-fluid-sm">
              <button className="touch-target-sm bg-primary text-primary-foreground px-fluid-md py-fluid-sm rounded-lg">
                Small Target
              </button>
              <button className="touch-target-md bg-secondary text-secondary-foreground px-fluid-md py-fluid-sm rounded-lg">
                Medium Target
              </button>
              <button className="touch-target-lg bg-accent text-accent-foreground px-fluid-md py-fluid-sm rounded-lg">
                Large Target
              </button>
            </div>
            
            <Badge className="mt-fluid-md" variant="secondary">
              Touch Device Detected
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

export default AdvancedTouchGesturesDemo;
