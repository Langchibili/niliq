import assert from 'node:assert/strict';
import test from 'node:test';
import publicOtp from '../src/policies/public-otp.ts';
import publicPlaceDetection from '../src/policies/public-place-detection.ts';

test('public OTP policy uses the Koa request method and matches the allowed route', () => {
  assert.equal(
    publicOtp({
      request: {
        method: 'POST',
        path: '/api/auth-flow/request-otp',
        url: '/api/auth-flow/request-otp?source=app',
      },
    }),
    true,
  );
});

test('public OTP policy allows the route form without API prefix or trailing slash', () => {
  assert.equal(
    publicOtp({
      request: {
        method: 'POST',
        path: '/auth-flow/verify-otp/',
        url: '/auth-flow/verify-otp/',
      },
    }),
    true,
  );
});

test('public OTP policy rejects other methods and unlisted routes', () => {
  assert.equal(
    publicOtp({ request: { method: 'GET', path: '/api/auth-flow/request-otp' } }),
    false,
  );
  assert.equal(
    publicOtp({ request: { method: 'POST', path: '/api/auth-flow/admin-export' } }),
    false,
  );
});

test('public place detection policy uses the Koa request method and accepts a prefixed route', () => {
  assert.equal(
    publicPlaceDetection({
      request: { method: 'GET', path: '/api/places/detect/', url: '/api/places/detect/' },
    }),
    true,
  );
  assert.equal(
    publicPlaceDetection({ request: { method: 'POST', path: '/api/places/detect' } }),
    false,
  );
});
