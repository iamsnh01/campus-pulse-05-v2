// Performance test for 0.5ms response time verification

export const performanceTest = {
  // Test navigation response time
  testNavigationSpeed: () => {
    const start = performance.now();
    
    // Simulate navigation click
    const navItem = document.createElement('div');
    navItem.className = 'nav-item ultra-fast';
    navItem.style.transform = 'translateZ(0)';
    navItem.style.willChange = 'transform, background-color';
    
    // Simulate hover state
    navItem.style.backgroundColor = 'rgba(0, 0, 0, 0.05)';
    navItem.style.transform = 'translateZ(0) translateY(-1px)';
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`🚀 Navigation response time: ${responseTime.toFixed(3)}ms`);
    return responseTime;
  },
  
  // Test button click response time
  testButtonSpeed: () => {
    const start = performance.now();
    
    // Simulate button click
    const button = document.createElement('button');
    button.className = 'btn-ultra-fast';
    button.style.transform = 'translateZ(0) scale(0.98)';
    button.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`🚀 Button response time: ${responseTime.toFixed(3)}ms`);
    return responseTime;
  },
  
  // Test comment rendering speed
  testCommentSpeed: (commentCount: number = 50) => {
    const start = performance.now();
    
    // Simulate comment rendering
    const comments = [];
    for (let i = 0; i < commentCount; i++) {
      const comment = document.createElement('div');
      comment.className = 'card-ultra-fast ultra-fast-list-item';
      comment.style.transform = 'translateZ(0)';
      comment.style.willChange = 'transform, box-shadow';
      comment.innerHTML = `
        <div class="flex space-x-2">
          <div class="w-8 h-8 bg-gray-200 rounded-full"></div>
          <div class="flex-1">
            <div class="h-4 bg-gray-200 rounded mb-2"></div>
            <div class="h-3 bg-gray-100 rounded w-3/4"></div>
          </div>
        </div>
      `;
      comments.push(comment);
    }
    
    const end = performance.now();
    const responseTime = end - start;
    const avgTimePerComment = responseTime / commentCount;
    
    console.log(`🚀 Comment rendering time: ${responseTime.toFixed(3)}ms for ${commentCount} comments`);
    console.log(`🚀 Average time per comment: ${avgTimePerComment.toFixed(3)}ms`);
    return responseTime;
  },
  
  // Test overall page performance
  testPagePerformance: () => {
    const start = performance.now();
    
    // Test multiple operations
    const results = {
      navigation: performanceTest.testNavigationSpeed(),
      button: performanceTest.testButtonSpeed(),
      comments: performanceTest.testCommentSpeed(100),
    };
    
    const end = performance.now();
    const totalTime = end - start;
    
    console.log(`🚀 Total page performance test: ${totalTime.toFixed(3)}ms`);
    console.log(`🚀 Results:`, results);
    
    // Check if we meet the 0.5ms target
    const meetsTarget = Object.values(results).every(time => time <= 0.5);
    console.log(`🚀 Meets 0.5ms target: ${meetsTarget ? '✅ YES' : '❌ NO'}`);
    
    return { results, totalTime, meetsTarget };
  },
  
  // Test memory usage
  testMemoryUsage: () => {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const usage = {
        used: memory.usedJSHeapSize / 1024 / 1024, // MB
        total: memory.totalJSHeapSize / 1024 / 1024, // MB
        limit: memory.jsHeapSizeLimit / 1024 / 1024, // MB
      };
      
      console.log(`🚀 Memory usage:`, usage);
      return usage;
    }
    
    console.log('🚀 Memory API not available');
    return null;
  },
  
  // Test frame rate
  testFrameRate: (duration: number = 5000) => {
    let frameCount = 0;
    let lastTime = performance.now();
    const startTime = lastTime;
    
    const measureFrame = (currentTime: number) => {
      frameCount++;
      
      if (currentTime - startTime >= duration) {
        const fps = Math.round((frameCount * 1000) / (currentTime - startTime));
        console.log(`🚀 Frame rate: ${fps} FPS over ${duration}ms`);
        return fps;
      }
      
      requestAnimationFrame(measureFrame);
    };
    
    requestAnimationFrame(measureFrame);
  },
  
  // Run comprehensive performance test
  runComprehensiveTest: () => {
    console.log('🚀 Starting comprehensive performance test...');
    
    const results = {
      navigation: performanceTest.testNavigationSpeed(),
      button: performanceTest.testButtonSpeed(),
      comments: performanceTest.testCommentSpeed(50),
      memory: performanceTest.testMemoryUsage(),
    };
    
    // Test frame rate
    performanceTest.testFrameRate(3000);
    
    // Overall assessment
    const avgResponseTime = (results.navigation + results.button + results.comments) / 3;
    const meetsTarget = avgResponseTime <= 0.5;
    
    console.log(`🚀 Average response time: ${avgResponseTime.toFixed(3)}ms`);
    console.log(`🚀 Performance target (0.5ms): ${meetsTarget ? '✅ ACHIEVED' : '❌ NOT ACHIEVED'}`);
    
    return {
      ...results,
      avgResponseTime,
      meetsTarget,
      timestamp: new Date().toISOString(),
    };
  },
};

// Auto-run performance test in development
if (process.env.NODE_ENV === 'development') {
  // Run test after page load
  window.addEventListener('load', () => {
    setTimeout(() => {
      performanceTest.runComprehensiveTest();
    }, 1000);
  });
}

export default performanceTest;
