import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { openapiSpec } from '../../docs/openapi.js';

describe('OpenAPI 3.0 Specification (Swagger Self-Directed Tool)', () => {
  it('declares OpenAPI 3.0.3, Bearer JWT security scheme, and domain schemas', () => {
    assert.equal(openapiSpec.openapi, '3.0.3');
    assert.equal(openapiSpec.components.securitySchemes.bearerAuth.type, 'http');
    assert.equal(openapiSpec.components.securitySchemes.bearerAuth.scheme, 'bearer');
    assert.ok(openapiSpec.components.schemas.User);
    assert.ok(openapiSpec.components.schemas.Crop);
    assert.ok(openapiSpec.components.schemas.Order);
    assert.ok(openapiSpec.components.schemas.DigitalReceipt);
  });

  it('documents core API paths across auth, bazaar prices, crops, negotiations, orders, and user OTP', () => {
    const paths = Object.keys(openapiSpec.paths);
    const expected = [
      '/api/health',
      '/api/auth/login',
      '/api/bazaar-prices',
      '/api/crops',
      '/api/negotiations',
      '/api/orders',
      '/api/orders/{id}/receipt',
      '/api/users/me/send-otp',
      '/api/users/me/verify-otp',
    ];
    for (const route of expected) {
      assert.ok(paths.includes(route), `Missing OpenAPI path: ${route}`);
    }
    assert.ok(openapiSpec.tags.length >= 7);
  });
});
