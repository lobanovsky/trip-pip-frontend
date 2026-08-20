import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { register, resendVerification, verifyEmail } from './auth.js';

async function captureRequest(run, responseBody = {}) {
  const original = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify(responseBody), { status: 200 });
  };
  try {
    await run();
    return captured;
  } finally {
    globalThis.fetch = original;
  }
}

describe('registration API', () => {
  test('registers an agency with the backend field names', async () => {
    const input = {
      agencyName: 'Тур и мир',
      fullName: 'Анна Иванова',
      email: 'owner@example.test',
      password: 'long-password',
    };
    const request = await captureRequest(() => register(input));

    assert.equal(request.url, '/api/auth/register');
    assert.equal(request.options.method, 'POST');
    assert.deepEqual(JSON.parse(request.options.body), input);
  });

  test('verifies a token and resends verification', async () => {
    const verifyRequest = await captureRequest(() => verifyEmail('token-123'));
    assert.equal(verifyRequest.url, '/api/auth/verify-email');
    assert.deepEqual(JSON.parse(verifyRequest.options.body), { token: 'token-123' });

    const resendRequest = await captureRequest(() => resendVerification('owner@example.test'));
    assert.equal(resendRequest.url, '/api/auth/resend-verification');
    assert.deepEqual(JSON.parse(resendRequest.options.body), { email: 'owner@example.test' });
  });
});
