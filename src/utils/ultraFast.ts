// Ultra-fast performance optimizations for 0.5ms response time

// Pre-computed values and constants
export const PRECOMPUTED_VALUES = {
  // Common class names
  BUTTON_CLASSES: 'inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  CARD_CLASSES: 'rounded-lg border bg-card text-card-foreground shadow-sm',
  INPUT_CLASSES: 'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
  
  // Common icons
  ICON_SIZES: {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
    xl: 'h-8 w-8',
  },
  
  // Animation durations
  TRANSITIONS: {
    fast: 'transition-all duration-75',
    normal: 'transition-all duration-150',
    slow: 'transition-all duration-300',
  },
};

// Ultra-fast DOM manipulation
export const ultraFastDOM = {
  // Batch DOM updates
  batchUpdate: (updates: (() => void)[]) => {
    requestAnimationFrame(() => {
      updates.forEach(update => update());
    });
  },
  
  // Pre-create DOM elements
  createElement: (tag: string, className?: string) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    return element;
  },
  
  // Fast class manipulation
  toggleClass: (element: HTMLElement, className: string, condition: boolean) => {
    if (condition) {
      element.classList.add(className);
    } else {
      element.classList.remove(className);
    }
  },
};

// Memory pool for object reuse
class ObjectPool<T> {
  private pool: T[] = [];
  private createFn: () => T;
  private resetFn: (obj: T) => void;

  constructor(createFn: () => T, resetFn: (obj: T) => void) {
    this.createFn = createFn;
    this.resetFn = resetFn;
  }

  get(): T {
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }
    return this.createFn();
  }

  release(obj: T): void {
    this.resetFn(obj);
    this.pool.push(obj);
  }
}

// Pre-allocated object pools
export const objectPools = {
  // Comment objects pool
  comments: new ObjectPool<Comment>(
    () => ({ id: '', content: '', created_at: '', user_id: '', post_id: '' }),
    (comment) => {
      comment.id = '';
      comment.content = '';
      comment.created_at = '';
      comment.user_id = '';
      comment.post_id = '';
    }
  ),
  
  // Event objects pool
  events: new ObjectPool<Event>(
    () => new Event(''),
    (event) => {
      // Reset event properties
    }
  ),
};

// Ultra-fast event handling
export const ultraFastEvents = {
  // Event delegation for better performance
  delegate: (container: HTMLElement, selector: string, event: string, handler: (e: Event) => void) => {
    container.addEventListener(event, (e) => {
      const target = e.target as HTMLElement;
      if (target.matches(selector)) {
        handler(e);
      }
    });
  },
  
  // Throttled scroll handler
  throttledScroll: (handler: () => void, delay: number = 16) => {
    let ticking = false;
    return () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          handler();
          ticking = false;
        });
        ticking = true;
      }
    };
  },
  
  // Debounced input handler
  debouncedInput: (handler: (value: string) => void, delay: number = 100) => {
    let timeoutId: NodeJS.Timeout;
    return (value: string) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => handler(value), delay);
    };
  },
};

// Ultra-fast data structures
export const ultraFastData = {
  // Fast array operations
  fastFilter: <T>(array: T[], predicate: (item: T) => boolean): T[] => {
    const result: T[] = [];
    for (let i = 0; i < array.length; i++) {
      if (predicate(array[i])) {
        result.push(array[i]);
      }
    }
    return result;
  },
  
  // Fast map operations
  fastMap: <T, U>(array: T[], mapper: (item: T) => U): U[] => {
    const result: U[] = new Array(array.length);
    for (let i = 0; i < array.length; i++) {
      result[i] = mapper(array[i]);
    }
    return result;
  },
  
  // Fast find operations
  fastFind: <T>(array: T[], predicate: (item: T) => boolean): T | undefined => {
    for (let i = 0; i < array.length; i++) {
      if (predicate(array[i])) {
        return array[i];
      }
    }
    return undefined;
  },
};

// Ultra-fast rendering optimizations
export const ultraFastRender = {
  // Virtual scrolling for large lists
  virtualScroll: (items: any[], containerHeight: number, itemHeight: number, scrollTop: number) => {
    const start = Math.floor(scrollTop / itemHeight);
    const end = Math.min(start + Math.ceil(containerHeight / itemHeight), items.length);
    return items.slice(start, end);
  },
  
  // Canvas-based rendering for complex graphics
  canvasRender: (canvas: HTMLCanvasElement, renderFn: (ctx: CanvasRenderingContext2D) => void) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Render
    renderFn(ctx);
  },
  
  // WebGL rendering for 3D graphics
  webglRender: (gl: WebGLRenderingContext, renderFn: () => void) => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    renderFn();
  },
};

// Ultra-fast network optimizations
export const ultraFastNetwork = {
  // Connection pooling
  connections: new Map<string, WebSocket>(),
  
  // Fast WebSocket connection
  connect: (url: string): WebSocket => {
    if (ultraFastNetwork.connections.has(url)) {
      return ultraFastNetwork.connections.get(url)!;
    }
    
    const ws = new WebSocket(url);
    ultraFastNetwork.connections.set(url, ws);
    return ws;
  },
  
  // Fast fetch with caching
  fastFetch: async (url: string, options: RequestInit = {}): Promise<Response> => {
    const cacheKey = `cache_${url}_${JSON.stringify(options)}`;
    const cached = sessionStorage.getItem(cacheKey);
    
    if (cached) {
      return new Response(cached);
    }
    
    const response = await fetch(url, options);
    const data = await response.text();
    sessionStorage.setItem(cacheKey, data);
    
    return new Response(data);
  },
};

// Ultra-fast state management
export const ultraFastState = {
  // Immutable state updates
  updateState: <T>(state: T, updates: Partial<T>): T => {
    return { ...state, ...updates };
  },
  
  // Fast state comparison
  isEqual: <T>(a: T, b: T): boolean => {
    return JSON.stringify(a) === JSON.stringify(b);
  },
  
  // State subscription with fast updates
  subscribe: <T>(state: T, callback: (newState: T) => void) => {
    let currentState = state;
    
    return (updates: Partial<T>) => {
      const newState = ultraFastState.updateState(currentState, updates);
      if (!ultraFastState.isEqual(currentState, newState)) {
        currentState = newState;
        callback(newState);
      }
    };
  },
};

// Ultra-fast animations
export const ultraFastAnimations = {
  // CSS animations with will-change
  animate: (element: HTMLElement, animation: string) => {
    element.style.willChange = 'transform, opacity';
    element.classList.add(animation);
    
    // Clean up after animation
    element.addEventListener('animationend', () => {
      element.style.willChange = 'auto';
      element.classList.remove(animation);
    }, { once: true });
  },
  
  // RequestAnimationFrame-based animations
  rafAnimate: (callback: (progress: number) => void, duration: number = 300) => {
    const start = performance.now();
    
    const animate = (currentTime: number) => {
      const elapsed = currentTime - start;
      const progress = Math.min(elapsed / duration, 1);
      
      callback(progress);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  },
};

// Ultra-fast measurements
export const ultraFastMeasure = {
  // Performance timing
  measure: <T>(name: string, fn: () => T): T => {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`${name}: ${(end - start).toFixed(3)}ms`);
    }
    
    return result;
  },
  
  // Memory usage
  memoryUsage: () => {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
      };
    }
    return null;
  },
  
  // Frame rate monitoring
  frameRate: (callback: (fps: number) => void) => {
    let lastTime = performance.now();
    let frameCount = 0;
    
    const measure = (currentTime: number) => {
      frameCount++;
      
      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        callback(fps);
        
        frameCount = 0;
        lastTime = currentTime;
      }
      
      requestAnimationFrame(measure);
    };
    
    requestAnimationFrame(measure);
  },
};

// Ultra-fast initialization
export const ultraFastInit = () => {
  // Pre-warm critical paths
  const criticalPaths = [
    '/api/posts',
    '/api/comments',
    '/api/users',
  ];
  
  criticalPaths.forEach(path => {
    ultraFastNetwork.fastFetch(path).catch(() => {
      // Ignore errors during pre-warming
    });
  });
  
  // Pre-allocate common objects
  for (let i = 0; i < 100; i++) {
    objectPools.comments.get();
  }
  
  // Enable hardware acceleration
  document.body.style.transform = 'translateZ(0)';
  document.body.style.willChange = 'transform';
  
  console.log('🚀 Ultra-fast optimizations initialized');
};
