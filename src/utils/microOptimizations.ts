// Micro-optimizations for achieving 0.5ms response time

// Pre-computed constants for zero-allocation operations
export const MICRO_CONSTANTS = {
  // Common class names
  BUTTON_CLASSES: 'inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  CARD_CLASSES: 'rounded-lg border bg-card text-card-foreground shadow-sm',
  NAV_CLASSES: 'inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  
  // Common styles
  HARDWARE_ACCELERATION: 'transform: translateZ(0); will-change: transform;',
  HOVER_EFFECT: 'transform: translateZ(0) translateY(-1px);',
  ACTIVE_EFFECT: 'transform: translateZ(0) scale(0.98);',
  
  // Common dimensions
  ICON_SIZES: {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
    xl: 'h-8 w-8',
  },
};

// Micro-optimized DOM operations
export const microDOM = {
  // Pre-created style objects
  styleCache: new Map<string, Record<string, string>>(),
  
  // Get cached style object
  getStyle: (key: string, styles: Record<string, string>): Record<string, string> => {
    if (!microDOM.styleCache.has(key)) {
      microDOM.styleCache.set(key, styles);
    }
    return microDOM.styleCache.get(key)!;
  },
  
  // Ultra-fast class manipulation
  toggleClass: (element: HTMLElement, className: string, condition: boolean): void => {
    if (condition) {
      element.classList.add(className);
    } else {
      element.classList.remove(className);
    }
  },
  
  // Ultra-fast style updates with caching
  updateStyle: (element: HTMLElement, styleKey: string, styles: Record<string, string>): void => {
    const cachedStyles = microDOM.getStyle(styleKey, styles);
    const style = element.style;
    
    for (const [property, value] of Object.entries(cachedStyles)) {
      style.setProperty(property, value);
    }
  },
  
  // Ultra-fast attribute manipulation
  setAttribute: (element: HTMLElement, name: string, value: string): void => {
    element.setAttribute(name, value);
  },
  
  // Ultra-fast text content update
  setTextContent: (element: HTMLElement, text: string): void => {
    element.textContent = text;
  },
};

// Micro-optimized event handling
export const microEvents = {
  // Pre-allocated event handlers
  handlers: new Map<string, (e: Event) => void>(),
  
  // Register event handler
  register: (key: string, handler: (e: Event) => void): void => {
    microEvents.handlers.set(key, handler);
  },
  
  // Get event handler
  get: (key: string): ((e: Event) => void) | undefined => {
    return microEvents.handlers.get(key);
  },
  
  // Ultra-fast event delegation
  delegate: (container: HTMLElement, selector: string, event: string, handlerKey: string): void => {
    const handler = microEvents.get(handlerKey);
    if (!handler) {
      microEvents.register(handlerKey, (e) => {
        const target = e.target as HTMLElement;
        if (target.matches(selector)) {
          handler(e);
        }
      });
    }
    
    container.addEventListener(event, microEvents.get(handlerKey)!, { passive: true });
  },
};

// Micro-optimized data operations
export const microData = {
  // Pre-allocated arrays for zero-allocation operations
  arrays: {
    small: new Array(10),
    medium: new Array(100),
    large: new Array(1000),
  },
  
  // Pre-allocated objects for zero-allocation operations
  objects: {
    comment: { id: '', content: '', created_at: '', user_id: '', post_id: '' },
    user: { id: '', username: '', full_name: '', avatar_url: '' },
    reaction: { id: '', comment_id: '', user_id: '', reaction_type: '' },
  },
  
  // Ultra-fast array operations
  fastFilter: <T>(array: T[], predicate: (item: T) => boolean): T[] => {
    const result: T[] = [];
    const length = array.length;
    
    for (let i = 0; i < length; i++) {
      if (predicate(array[i])) {
        result.push(array[i]);
      }
    }
    
    return result;
  },
  
  // Ultra-fast map operations
  fastMap: <T, U>(array: T[], mapper: (item: T) => U): U[] => {
    const result: U[] = new Array(array.length);
    const length = array.length;
    
    for (let i = 0; i < length; i++) {
      result[i] = mapper(array[i]);
    }
    
    return result;
  },
  
  // Ultra-fast find operations
  fastFind: <T>(array: T[], predicate: (item: T) => boolean): T | undefined => {
    const length = array.length;
    
    for (let i = 0; i < length; i++) {
      if (predicate(array[i])) {
        return array[i];
      }
    }
    
    return undefined;
  },
};

// Micro-optimized rendering
export const microRender = {
  // Pre-created DOM elements pool
  elementPool: new Map<string, HTMLElement[]>(),
  
  // Get element from pool
  getElement: (tag: string, className?: string): HTMLElement => {
    const key = `${tag}-${className || ''}`;
    const pool = microRender.elementPool.get(key) || [];
    
    if (pool.length > 0) {
      return pool.pop()!;
    }
    
    const element = document.createElement(tag);
    if (className) element.className = className;
    return element;
  },
  
  // Return element to pool
  releaseElement: (element: HTMLElement, tag: string, className?: string): void => {
    const key = `${tag}-${className || ''}`;
    const pool = microRender.elementPool.get(key) || [];
    
    // Reset element
    element.innerHTML = '';
    element.className = className || '';
    element.removeAttribute('style');
    
    pool.push(element);
    microRender.elementPool.set(key, pool);
  },
  
  // Ultra-fast text measurement
  measureText: (text: string, font: string = '14px system-ui'): { width: number; height: number } => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    ctx.font = font;
    
    const metrics = ctx.measureText(text);
    return {
      width: metrics.width,
      height: parseInt(font) * 1.2,
    };
  },
};

// Micro-optimized animations
export const microAnimations = {
  // Pre-allocated animation objects
  animations: new Map<string, Animation>(),
  
  // Ultra-fast animation
  animate: (element: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions = {}): Animation => {
    element.style.willChange = 'transform, opacity';
    
    const animation = element.animate(keyframes, {
      duration: 100,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
      ...options,
    });
    
    animation.addEventListener('finish', () => {
      element.style.willChange = 'auto';
    });
    
    return animation;
  },
  
  // Ultra-fast fade in
  fadeIn: (element: HTMLElement, duration: number = 100): Animation => {
    return microAnimations.animate(element, [
      { opacity: 0, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration });
  },
  
  // Ultra-fast slide in
  slideIn: (element: HTMLElement, direction: 'left' | 'right' | 'up' | 'down' = 'left', duration: number = 100): Animation => {
    const transforms = {
      left: ['translateX(-100%)', 'translateX(0)'],
      right: ['translateX(100%)', 'translateX(0)'],
      up: ['translateY(-100%)', 'translateY(0)'],
      down: ['translateY(100%)', 'translateY(0)'],
    };
    
    return microAnimations.animate(element, [
      { transform: transforms[direction][0] },
      { transform: transforms[direction][1] },
    ], { duration });
  },
};

// Micro-optimized performance monitoring
export const microPerformance = {
  // Ultra-fast timing
  measure: <T>(name: string, fn: () => T): T => {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`⚡ ${name}: ${(end - start).toFixed(3)}ms`);
    }
    
    return result;
  },
  
  // Ultra-fast memory monitoring
  memoryUsage: () => {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      return {
        used: Math.round(memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round(memory.totalJSHeapSize / 1024 / 1024),
        limit: Math.round(memory.jsHeapSizeLimit / 1024 / 1024),
      };
    }
    return null;
  },
};

// Micro-optimized initialization
export const microInit = () => {
  // Pre-allocate common elements
  const commonElements = [
    { tag: 'div', className: 'card-ultra-fast' },
    { tag: 'button', className: 'btn-ultra-fast' },
    { tag: 'span', className: 'text-ultra-fast' },
    { tag: 'div', className: 'nav-item' },
  ];
  
  commonElements.forEach(({ tag, className }) => {
    for (let i = 0; i < 100; i++) {
      const element = microRender.getElement(tag, className);
      microRender.releaseElement(element, tag, className);
    }
  });
  
  // Pre-register common event handlers
  microEvents.register('nav-click', (e) => {
    const target = e.target as HTMLElement;
    if (target.matches('.nav-item')) {
      microAnimations.scaleIn(target, 50);
    }
  });
  
  microEvents.register('btn-click', (e) => {
    const target = e.target as HTMLElement;
    if (target.matches('.btn-ultra-fast')) {
      microAnimations.scaleIn(target, 50);
    }
  });
  
  console.log('⚡ Micro-optimizations initialized');
};

// Export all micro-optimizations
export default {
  MICRO_CONSTANTS,
  microDOM,
  microEvents,
  microData,
  microRender,
  microAnimations,
  microPerformance,
  microInit,
};
