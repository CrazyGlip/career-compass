
// Store metrics in memory to display them in UI later
const metrics = {
    lcp: 0,
    cls: 0,
    loadTime: 0,
    fcp: 0
};

export const initPerformanceMonitoring = () => {
    if (typeof window === 'undefined' || !window.performance) return;

    // 1. Measure Basic Load Time
    window.addEventListener('load', () => {
        const timing = window.performance.timing;
        metrics.loadTime = timing.loadEventEnd - timing.navigationStart;
        console.log(`%c🚀 [Perf] Load Time: ${metrics.loadTime}ms`, 'color: #10b981; font-weight: bold;');
    });

    // 2. Measure FCP (First Contentful Paint)
    try {
        const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
                if (entry.name === 'first-contentful-paint') {
                    metrics.fcp = entry.startTime;
                }
            }
        });
        observer.observe({ type: 'paint', buffered: true });
    } catch (e) {}

    // 3. Measure Largest Contentful Paint (LCP)
    try {
        const observer = new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries();
            const lastEntry = entries[entries.length - 1];
            if (lastEntry) {
                metrics.lcp = lastEntry.startTime;
                console.log(`%c🎨 [Perf] LCP: ${metrics.lcp.toFixed(2)}ms`, 'color: #3b82f6; font-weight: bold;');
            }
        });
        observer.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) {
        console.warn('LCP Observer not supported');
    }

    // 4. Measure Cumulative Layout Shift (CLS)
    try {
        const observer = new PerformanceObserver((entryList) => {
            for (const entry of entryList.getEntries()) {
                if (!(entry as any).hadRecentInput) {
                    metrics.cls += (entry as any).value;
                }
            }
        });
        observer.observe({ type: 'layout-shift', buffered: true });
    } catch (e) {}
};

export const getPerformanceReport = (): string => {
    // Fallback if load event hasn't fired yet or relying on Navigation Timing API Level 2
    if (metrics.loadTime === 0 && window.performance.getEntriesByType) {
        const navEntries = window.performance.getEntriesByType('navigation');
        if (navEntries.length > 0) {
            metrics.loadTime = (navEntries[0] as PerformanceNavigationTiming).loadEventEnd;
        }
    }

    return `
=== 📊 PERFORMANCE REPORT ===
🚀 Load Time: ${metrics.loadTime.toFixed(2)} ms
   (Target: < 1500ms)

🎨 LCP (Largest Paint): ${metrics.lcp.toFixed(2)} ms
   (Target: < 2500ms)

🖌️ FCP (First Paint): ${metrics.fcp.toFixed(2)} ms

📐 CLS (Shift): ${metrics.cls.toFixed(4)}
   (Target: < 0.1)
   
💾 Memory Used: ${ (performance as any).memory ? Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024) + ' MB' : 'N/A'}
=============================
`.trim();
};
