import { performance } from 'perf_hooks';

// Mock delays
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchReviews() { await delay(100); }
async function fetchStats() { await delay(100); }
async function fetchUserReview() { await delay(100); }

async function runSequential() {
    const start = performance.now();
    await fetchReviews();
    await fetchStats();
    await fetchUserReview();
    const end = performance.now();
    return end - start;
}

async function runConcurrent() {
    const start = performance.now();
    await Promise.all([
        fetchReviews(),
        fetchStats(),
        fetchUserReview()
    ]);
    const end = performance.now();
    return end - start;
}

export async function runBenchmark() {
    console.log("Running Sequential...");
    const seqTime = await runSequential();
    console.log(`Sequential: ${seqTime.toFixed(2)}ms`);

    console.log("Running Concurrent...");
    const concTime = await runConcurrent();
    console.log(`Concurrent: ${concTime.toFixed(2)}ms`);

    console.log(`Improvement: ${((seqTime - concTime) / seqTime * 100).toFixed(2)}%`);
}

if (require.main === module) {
    void runBenchmark();
}
