import { useReviewsStore } from './src/features/reviews/store.ts';
import * as services from './src/features/reviews/services.ts';

// Monkey patch services
services.getReviewsForTarget = async () => {
    await new Promise(r => setTimeout(r, 100));
    return [];
};
services.getUserReviewForTarget = async () => {
    await new Promise(r => setTimeout(r, 100));
    return { targetId: '1', targetType: 'course' };
};
services.getReviewStats = async () => {
    await new Promise(r => setTimeout(r, 100));
    return null;
};
services.createReview = async () => {
    await new Promise(r => setTimeout(r, 100));
};
services.updateReview = async () => {
    await new Promise(r => setTimeout(r, 100));
};
services.deleteReview = async () => {
    await new Promise(r => setTimeout(r, 100));
};

async function run() {
    const store = useReviewsStore.getState();
    useReviewsStore.setState({ userReview: { targetId: '1', targetType: 'course' } });

    console.log("Benchmarking deleteReview...");
    const startDelete = Date.now();
    await store.deleteReview('1', '1');
    const endDelete = Date.now();
    console.log(`deleteReview took: ${endDelete - startDelete}ms`);

    useReviewsStore.setState({ userReview: { targetId: '1', targetType: 'course' } });

    console.log("Benchmarking updateReview...");
    const startUpdate = Date.now();
    await store.updateReview('1', 5, 'comment', '1');
    const endUpdate = Date.now();
    console.log(`updateReview took: ${endUpdate - startUpdate}ms`);

    console.log("Benchmarking createReview...");
    const startCreate = Date.now();
    await store.createReview('1', 'course', 'author1', {}, 5, 'comment', '1');
    const endCreate = Date.now();
    console.log(`createReview took: ${endCreate - startCreate}ms`);
}

run();
