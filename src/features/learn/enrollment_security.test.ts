import { readFileSync } from 'fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

const PROJECT_ID = 'mano-empreendedor-app-pwa';
let testEnv: RulesTestEnvironment;

// Requires Firestore emulator on 127.0.0.1:8080 (`firebase emulators:start --only firestore`).
// Run with: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm test -- src/features/learn/enrollment_security.test.ts
describe.skip('Firestore Rules Security (emulator)', () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: readFileSync('firestore.rules', 'utf8'),
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  afterAll(async () => {
    if (testEnv) await testEnv.cleanup();
  });

  it('should allow valid enrollment update (add 1 lesson)', async () => {
    const context = testEnv.authenticatedContext('user1');
    const db = context.firestore();

    // Setup initial state (as admin/bypass)
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore()
        .doc('courses/c1/enrollments/user1_c1')
        .set({
          userId: 'user1',
          courseId: 'c1',
          completed_lessons: [],
          progress: 0,
          lastAccessedAt: new Date(),
        });
    });

    // Attempt to add 1 lesson and update progress - SHOULD SUCCEED
    await assertSucceeds(
      db.doc('courses/c1/enrollments/user1_c1').update({
        completed_lessons: ['lesson1'],
        progress: 10,
        lastAccessedAt: new Date(),
      })
    );
  });

  it('should allow valid enrollment update (only timestamp)', async () => {
    const context = testEnv.authenticatedContext('user1');
    const db = context.firestore();

    // Setup initial state
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore()
        .doc('courses/c1/enrollments/user1_c1')
        .set({
          userId: 'user1',
          courseId: 'c1',
          completed_lessons: ['lesson1'],
          progress: 10,
          lastAccessedAt: new Date(),
        });
    });

    // Attempt to update only timestamp - SHOULD SUCCEED
    await assertSucceeds(
      db.doc('courses/c1/enrollments/user1_c1').update({
        lastAccessedAt: new Date(),
      })
    );
  });

  it('should prevent enrollment spoofing (progress jump without lessons)', async () => {
    const context = testEnv.authenticatedContext('user1');
    const db = context.firestore();

    // Setup initial state
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore()
        .doc('courses/c1/enrollments/user1_c1')
        .set({
          userId: 'user1',
          courseId: 'c1',
          completed_lessons: [],
          progress: 0,
          lastAccessedAt: new Date(),
        });
    });

    // Attempt to set progress to 100 without adding lessons - SHOULD FAIL
    await assertFails(
      db.doc('courses/c1/enrollments/user1_c1').update({
        progress: 100,
        lastAccessedAt: new Date(),
      })
    );
  });

  it('should prevent enrollment spoofing (bulk add lessons)', async () => {
    const context = testEnv.authenticatedContext('user1');
    const db = context.firestore();

    // Setup initial state
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore()
        .doc('courses/c1/enrollments/user1_c1')
        .set({
          userId: 'user1',
          courseId: 'c1',
          completed_lessons: [],
          progress: 0,
          lastAccessedAt: new Date(),
        });
    });

    // Attempt to add 2 lessons at once - SHOULD FAIL
    await assertFails(
      db.doc('courses/c1/enrollments/user1_c1').update({
        completed_lessons: ['lesson1', 'lesson2'],
        progress: 20,
        lastAccessedAt: new Date(),
      })
    );
  });

  it('should prevent enrollment spoofing (remove lessons)', async () => {
    const context = testEnv.authenticatedContext('user1');
    const db = context.firestore();

    // Setup initial state
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore()
        .doc('courses/c1/enrollments/user1_c1')
        .set({
          userId: 'user1',
          courseId: 'c1',
          completed_lessons: ['lesson1'],
          progress: 10,
          lastAccessedAt: new Date(),
        });
    });

    // Attempt to remove lesson - SHOULD FAIL
    await assertFails(
      db.doc('courses/c1/enrollments/user1_c1').update({
        completed_lessons: [],
        progress: 0,
        lastAccessedAt: new Date(),
      })
    );
  });

  it('should prevent changing userId', async () => {
    const context = testEnv.authenticatedContext('user1');
    const db = context.firestore();

    // Setup initial state
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore()
        .doc('courses/c1/enrollments/user1_c1')
        .set({
          userId: 'user1',
          courseId: 'c1',
          completed_lessons: [],
          progress: 0,
          lastAccessedAt: new Date(),
        });
    });

    // Attempt to change userId - SHOULD FAIL
    await assertFails(
      db.doc('courses/c1/enrollments/user1_c1').update({
        userId: 'user2',
        lastAccessedAt: new Date(),
      })
    );
  });
});
