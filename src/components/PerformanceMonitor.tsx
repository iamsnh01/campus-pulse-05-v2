import React, { useEffect, useState, memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { measureWebVitals } from '@/utils/performance';

interface PerformanceMetrics {
  lcp: number | null;
  fid: number | null;
  cls: number | null;
  memoryUsage: number | null;
  renderTime: number | null;
}

const PerformanceMonitor = memo(() => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    lcp: null,
    fid: null,
    cls: null,
    memoryUsage: null,
    renderTime: null,
  });
  
  const [isVisible, setIsVisible] = useState(false);
  const [renderStart, setRenderStart] = useState<number>(0);

  useEffect(() => {
    setRenderStart(performance.now());
    
    // Only show in development
    if (process.env.NODE_ENV !== 'development') return;
    
    // Measure Web Vitals
    measureWebVitals();
    
    // Monitor memory usage
    const updateMemoryUsage = () => {
      if ('memory' in performance) {
        const memory = (performance as any).memory;
        setMetrics(prev => ({
          ...prev,
          memoryUsage: memory.usedJSHeapSize / 1024 / 1024, // MB
        }));
      }
    };
    
    updateMemoryUsage();
    const interval = setInterval(updateMemoryUsage, 5000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (renderStart > 0) {
      const renderTime = performance.now() - renderStart;
      setMetrics(prev => ({ ...prev, renderTime }));
    }
  }, [renderStart]);

  if (process.env.NODE_ENV !== 'development' || !isVisible) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsVisible(true)}
        className="fixed bottom-4 right-4 z-50"
      >
        📊 Perf
      </Button>
    );
  }

  const getPerformanceColor = (value: number | null, thresholds: { good: number; ok: number }) => {
    if (value === null) return 'bg-gray-500';
    if (value <= thresholds.good) return 'bg-green-500';
    if (value <= thresholds.ok) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Card className="fixed bottom-4 right-4 w-80 z-50 bg-background/95 backdrop-blur-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Performance Monitor</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(false)}
            className="h-6 w-6 p-0"
          >
            ×
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between">
            <span>LCP:</span>
            <Badge
              className={`text-white ${getPerformanceColor(metrics.lcp, { good: 2500, ok: 4000 })}`}
            >
              {metrics.lcp ? `${metrics.lcp.toFixed(0)}ms` : 'N/A'}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <span>FID:</span>
            <Badge
              className={`text-white ${getPerformanceColor(metrics.fid, { good: 100, ok: 300 })}`}
            >
              {metrics.fid ? `${metrics.fid.toFixed(0)}ms` : 'N/A'}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <span>CLS:</span>
            <Badge
              className={`text-white ${getPerformanceColor(metrics.cls, { good: 0.1, ok: 0.25 })}`}
            >
              {metrics.cls ? metrics.cls.toFixed(3) : 'N/A'}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <span>Memory:</span>
            <Badge
              className={`text-white ${getPerformanceColor(metrics.memoryUsage, { good: 50, ok: 100 })}`}
            >
              {metrics.memoryUsage ? `${metrics.memoryUsage.toFixed(1)}MB` : 'N/A'}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <span>Render:</span>
            <Badge
              className={`text-white ${getPerformanceColor(metrics.renderTime, { good: 16, ok: 33 })}`}
            >
              {metrics.renderTime ? `${metrics.renderTime.toFixed(1)}ms` : 'N/A'}
            </Badge>
          </div>
          
          <div className="flex items-center justify-between">
            <span>FPS:</span>
            <Badge className="text-white bg-blue-500">
              {Math.round(1000 / (metrics.renderTime || 16))}
            </Badge>
          </div>
        </div>
        
        <div className="pt-2 border-t">
          <div className="text-xs text-muted-foreground">
            <div>🟢 Good | 🟡 OK | 🔴 Poor</div>
            <div className="mt-1">
              LCP: &lt;2.5s | FID: &lt;100ms | CLS: &lt;0.1
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

PerformanceMonitor.displayName = 'PerformanceMonitor';

export default PerformanceMonitor;
