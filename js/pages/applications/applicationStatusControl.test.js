import test from 'node:test';
import assert from 'node:assert/strict';
import { applicationStatusState } from './applicationStatusControl.js';

const statuses = ['inquiry', 'selection', 'approval', 'booked', 'preparation', 'completed', 'cancelled'];

test('marks the selected stage and every stage before it as completed', () => {
  const state = applicationStatusState(statuses, 'booked');

  assert.equal(state.cancelled, false);
  assert.deepEqual(
    state.steps.map(({ status, current, completed }) => ({ status, current, completed })),
    [
      { status: 'inquiry', current: false, completed: true },
      { status: 'selection', current: false, completed: true },
      { status: 'approval', current: false, completed: true },
      { status: 'booked', current: true, completed: true },
      { status: 'preparation', current: false, completed: false },
      { status: 'completed', current: false, completed: false },
    ],
  );
});

test('keeps the work scale neutral when the application is cancelled', () => {
  const state = applicationStatusState(statuses, 'cancelled');

  assert.equal(state.cancelled, true);
  assert.equal(state.steps.some((step) => step.current || step.completed), false);
});

test('uses the order received from references and separates cancellation', () => {
  const state = applicationStatusState(['selection', 'cancelled', 'inquiry'], 'inquiry');

  assert.deepEqual(state.steps.map((step) => step.status), ['selection', 'inquiry']);
});
