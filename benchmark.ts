const simulateUpload = async (id: number, delayMs: number = 200) => {
    return new Promise<string>(resolve => {
        setTimeout(() => {
            resolve(`url_for_${id}`);
        }, delayMs);
    });
};

async function sequentialUploads(count: number): Promise<string[]> {
    const imageUrls: string[] = [];
    for (let i = 0; i < count; i++) {
        // Simulating uploadBytes and getDownloadURL
        const url = await simulateUpload(i);
        imageUrls.push(url);
    }
    return imageUrls;
}

async function concurrentUploads(count: number): Promise<string[]> {
    const uploadPromises = Array.from({ length: count }).map((_, i) => simulateUpload(i));
    const imageUrls = await Promise.all(uploadPromises);
    return imageUrls;
}

async function runBenchmark() {
    const NUM_IMAGES = 5; // e.g., typical number of images uploaded for an item
    console.log(`Starting benchmark for uploading ${NUM_IMAGES} images...`);

    // Warm-up (if needed, though simple setTimeout is fine)

    const startSeq = performance.now();
    await sequentialUploads(NUM_IMAGES);
    const endSeq = performance.now();
    const seqTime = endSeq - startSeq;

    console.log(`Sequential uploads took: ${seqTime.toFixed(2)} ms`);

    const startConc = performance.now();
    await concurrentUploads(NUM_IMAGES);
    const endConc = performance.now();
    const concTime = endConc - startConc;

    console.log(`Concurrent uploads took: ${concTime.toFixed(2)} ms`);
    console.log(`Improvement: ${((seqTime - concTime) / seqTime * 100).toFixed(2)}% faster`);
}

runBenchmark();
