const originalDelete = async (images: string[]) => {
    const start = performance.now();
    for (const imageUrl of images) {
        try {
            // simulate async network request (e.g. 50ms per deletion)
            await new Promise(resolve => setTimeout(resolve, 50));
        } catch {}
    }
    const end = performance.now();
    return end - start;
};

const optimizedDelete = async (images: string[]) => {
    const start = performance.now();
    await Promise.allSettled(
        images.map(async (_imageUrl) => {
            try {
                // simulate async network request (e.g. 50ms per deletion)
                await new Promise(resolve => setTimeout(resolve, 50));
            } catch {}
        })
    );
    const end = performance.now();
    return end - start;
};

async function run() {
    const images = Array.from({ length: 10 }, (_, i) => `image${i}.jpg`);

    console.log("Running baseline (sequential)...");
    const baseline = await originalDelete(images);
    console.log(`Baseline: ${baseline.toFixed(2)}ms`);

    console.log("Running optimized (concurrent)...");
    const optimized = await optimizedDelete(images);
    console.log(`Optimized: ${optimized.toFixed(2)}ms`);

    const improvement = baseline / optimized;
    console.log(`Improvement: ${improvement.toFixed(2)}x faster`);
}

run();

export {};
