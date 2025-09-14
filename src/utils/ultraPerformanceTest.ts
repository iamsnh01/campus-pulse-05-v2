// Ultra-performance test for 0.5ms response time verification

import { ultraFastPerformance, ultraFastDOM, ultraFastData, ultraFastRender } from './ultraOptimized';

export const ultraPerformanceTest = {
  // Test navigation response time with ultra-fast optimizations
  testUltraFastNavigation: () => {
    const start = performance.now();
    
    // Simulate ultra-fast navigation click
    const navItem = ultraFastDOM.getElement('div', 'nav-item ultra-fast');
    ultraFastDOM.updateStyle(navItem, {
      transform: 'translateZ(0)',
      willChange: 'transform, background-color',
      backgroundColor: 'rgba(0, 0, 0, 0.05)',
    });
    
    // Simulate hover state
    ultraFastDOM.updateStyle(navItem, {
      transform: 'translateZ(0) translateY(-1px)',
      backgroundColor: 'rgba(0, 0, 0, 0.1)',
    });
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`⚡ Ultra-fast navigation response time: ${responseTime.toFixed(3)}ms`);
    
    // Return element to pool
    ultraFastDOM.releaseElement(navItem, 'div', 'nav-item ultra-fast');
    
    return responseTime;
  },
  
  // Test ultra-fast button click response time
  testUltraFastButton: () => {
    const start = performance.now();
    
    // Simulate ultra-fast button click
    const button = ultraFastDOM.getElement('button', 'btn-ultra-fast');
    ultraFastDOM.updateStyle(button, {
      transform: 'translateZ(0) scale(0.98)',
      backgroundColor: 'rgba(0, 0, 0, 0.1)',
    });
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`⚡ Ultra-fast button response time: ${responseTime.toFixed(3)}ms`);
    
    // Return element to pool
    ultraFastDOM.releaseElement(button, 'button', 'btn-ultra-fast');
    
    return responseTime;
  },
  
  // Test ultra-fast comment rendering
  testUltraFastComments: (commentCount: number = 100) => {
    const start = performance.now();
    
    // Simulate ultra-fast comment rendering
    const comments = ultraFastData.fastMap(Array(commentCount), (_, i) => ({
      id: `comment-${i}`,
      content: `Comment ${i}`,
      user: { name: `User ${i}` },
    }));
    
    // Render comments using ultra-fast methods
    const renderedComments = ultraFastData.fastMap(comments, (comment) => {
      const card = ultraFastDOM.getElement('div', 'card-ultra-fast ultra-fast-list-item');
      ultraFastDOM.updateStyle(card, {
        transform: 'translateZ(0)',
        willChange: 'transform, box-shadow',
      });
      
      card.innerHTML = `
        <div class="flex space-x-2">
          <div class="w-8 h-8 bg-gray-200 rounded-full"></div>
          <div class="flex-1">
            <div class="h-4 bg-gray-200 rounded mb-2"></div>
            <div class="h-3 bg-gray-100 rounded w-3/4"></div>
          </div>
        </div>
      `;
      
      return card;
    });
    
    const end = performance.now();
    const responseTime = end - start;
    const avgTimePerComment = responseTime / commentCount;
    
    console.log(`⚡ Ultra-fast comment rendering time: ${responseTime.toFixed(3)}ms for ${commentCount} comments`);
    console.log(`⚡ Average time per comment: ${avgTimePerComment.toFixed(3)}ms`);
    
    // Return elements to pool
    renderedComments.forEach(card => {
      ultraFastDOM.releaseElement(card, 'div', 'card-ultra-fast ultra-fast-list-item');
    });
    
    return responseTime;
  },
  
  // Test ultra-fast data operations
  testUltraFastDataOperations: () => {
    const testData = Array.from({ length: 1000 }, (_, i) => ({
      id: i,
      name: `Item ${i}`,
      value: Math.random(),
    }));
    
    const start = performance.now();
    
    // Test ultra-fast filter
    const filtered = ultraFastData.fastFilter(testData, item => item.value > 0.5);
    
    // Test ultra-fast map
    const mapped = ultraFastData.fastMap(filtered, item => ({
      ...item,
      doubled: item.value * 2,
    }));
    
    // Test ultra-fast find
    const found = ultraFastData.fastFind(mapped, item => item.doubled > 1.5);
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`⚡ Ultra-fast data operations time: ${responseTime.toFixed(3)}ms`);
    console.log(`⚡ Filtered: ${filtered.length}, Mapped: ${mapped.length}, Found: ${found ? 'Yes' : 'No'}`);
    
    return responseTime;
  },
  
  // Test ultra-fast virtual scrolling
  testUltraFastVirtualScroll: () => {
    const items = Array.from({ length: 10000 }, (_, i) => ({ id: i, content: `Item ${i}` }));
    const containerHeight = 400;
    const itemHeight = 50;
    const scrollTop = 1000;
    
    const start = performance.now();
    
    const result = ultraFastRender.virtualScroll(items, containerHeight, itemHeight, scrollTop);
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`⚡ Ultra-fast virtual scroll time: ${responseTime.toFixed(3)}ms`);
    console.log(`⚡ Rendered ${result.items.length} items out of ${items.length} total`);
    
    return responseTime;
  },
  
  // Test ultra-fast text measurement
  testUltraFastTextMeasurement: () => {
    const texts = [
      'Short text',
      'This is a medium length text that should take some time to measure',
      'This is a very long text that contains many characters and should take even more time to measure accurately',
    ];
    
    const start = performance.now();
    
    const measurements = ultraFastData.fastMap(texts, text => 
      ultraFastRender.measureText(text, '14px system-ui')
    );
    
    const end = performance.now();
    const responseTime = end - start;
    
    console.log(`⚡ Ultra-fast text measurement time: ${responseTime.toFixed(3)}ms`);
    console.log(`⚡ Measured ${measurements.length} texts`);
    
    return responseTime;
  },
  
  // Run comprehensive ultra-performance test
  runUltraPerformanceTest: () => {
    console.log('⚡ Starting ultra-performance test for 0.5ms target...');
    
    const results = {
      navigation: ultraPerformanceTest.testUltraFastNavigation(),
      button: ultraPerformanceTest.testUltraFastButton(),
      comments: ultraPerformanceTest.testUltraFastComments(100),
      dataOps: ultraPerformanceTest.testUltraFastDataOperations(),
      virtualScroll: ultraPerformanceTest.testUltraFastVirtualScroll(),
      textMeasurement: ultraPerformanceTest.testUltraFastTextMeasurement(),
    };
    
    // Calculate average response time
    const avgResponseTime = Object.values(results).reduce((sum, time) => sum + time, 0) / Object.values(results).length;
    
    // Check if we meet the 0.5ms target
    const meetsTarget = avgResponseTime <= 0.5;
    const targetAchieved = Object.values(results).every(time => time <= 0.5);
    
    console.log(`⚡ Average response time: ${avgResponseTime.toFixed(3)}ms`);
    console.log(`⚡ All operations under 0.5ms: ${targetAchieved ? '✅ YES' : '❌ NO'}`);
    console.log(`⚡ Performance target (0.5ms): ${meetsTarget ? '✅ ACHIEVED' : '❌ NOT ACHIEVED'}`);
    
    // Performance grade
    let grade = 'F';
    if (avgResponseTime <= 0.5) grade = 'A+';
    else if (avgResponseTime <= 1.0) grade = 'A';
    else if (avgResponseTime <= 2.0) grade = 'B';
    else if (avgResponseTime <= 5.0) grade = 'C';
    else if (avgResponseTime <= 10.0) grade = 'D';
    
    console.log(`⚡ Performance Grade: ${grade}`);
    
    return {
      ...results,
      avgResponseTime,
      meetsTarget,
      targetAchieved,
      grade,
      timestamp: new Date().toISOString(),
    };
  },
};

// Auto-run ultra-performance test in development
if (process.env.NODE_ENV === 'development') {
  // Run test after page load
  window.addEventListener('load', () => {
    setTimeout(() => {
      ultraPerformanceTest.runUltraPerformanceTest();
    }, 2000);
  });
}

export default ultraPerformanceTest;
