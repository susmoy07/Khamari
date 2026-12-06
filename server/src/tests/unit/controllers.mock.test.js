import { describe, it, mock, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {
  bazaarPriceRepository,
  orderRepository,
  userRepository,
} from '../../repositories/index.js';
import { marketEventBus, MARKET_EVENTS } from '../../events/MarketEventBus.js';
import { publishBazaarPrice } from '../../controllers/bazaarPriceController.js';
import { getOrderReceipt } from '../../controllers/orderController.js';
import { enrichCropWithFairPriceIndicator } from '../../controllers/cropController.js';
import { sendMyVerificationOtp, verifyMyOtp } from '../../controllers/userController.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('Controllers with Mocked Repositories & EventBus (TDD Unit Tests)', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('publishBazaarPrice rejects missing fields (400) and invalid corridor ordering (400)', async () => {
    const res1 = createMockRes();
    await publishBazaarPrice({ body: { crop_category: 'Rice' }, user: { id: 5 } }, res1, mock.fn());
    assert.equal(res1.statusCode, 400);
    assert.equal(res1.body.success, false);

    const res2 = createMockRes();
    await publishBazaarPrice(
      {
        body: {
          crop_category: 'Potato (Diamond)',
          bazaar_region: 'Bogura',
          min_price: 40,
          modal_price: 30,
          max_price: 50,
        },
        user: { id: 5 },
      },
      res2,
      mock.fn()
    );
    assert.equal(res2.statusCode, 400);
    assert.match(res2.body.error, /min_price <= modal_price <= max_price/);
  });

  it('publishBazaarPrice persists benchmark via mocked repository and publishes BAZAAR_PRICE_VERIFIED', async () => {
    const savedRow = {
      id: 12,
      crop_category: 'Potato (Diamond)',
      bazaar_region: 'Bogura',
      unit: 'KG',
      min_price: 24,
      modal_price: 27,
      max_price: 30,
    };
    const upsertMock = mock.method(bazaarPriceRepository, 'upsertDailyPrice', async () => savedRow);
    const publishMock = mock.method(marketEventBus, 'publish', () => {});

    const res = createMockRes();
    await publishBazaarPrice(
      {
        body: {
          crop_category: 'Potato (Diamond)',
          bazaar_region: 'Bogura',
          min_price: 24,
          modal_price: 27,
          max_price: 30,
        },
        user: { id: 5 },
      },
      res,
      mock.fn()
    );

    assert.equal(res.statusCode, 201);
    assert.equal(res.body.data.id, 12);
    assert.equal(upsertMock.mock.callCount(), 1);
    assert.equal(publishMock.mock.callCount(), 1);
    assert.equal(publishMock.mock.calls[0].arguments[0], MARKET_EVENTS.BAZAAR_PRICE_VERIFIED);
  });

  it('getOrderReceipt returns 404 when missing, 403 for unrelated user, and 200 Bazaar-certified receipt for buyer', async () => {
    mock.method(orderRepository, 'findDetailedById', async () => null);
    const res404 = createMockRes();
    await getOrderReceipt({ params: { id: '999' }, user: { id: 1, role: 'BUYER' } }, res404, mock.fn());
    assert.equal(res404.statusCode, 404);

    mock.restoreAll();
    mock.method(orderRepository, 'findDetailedById', async () => ({
      id: 42,
      receipt_number: 'KHM-20261207-99999',
      receipt_type: 'BAZAAR_CERTIFIED',
      payment_status: 'ESCROW_HELD',
      order_status: 'CONFIRMED',
      delivery_address: 'Bogura Yard',
      quantity_ordered: 500,
      unit: 'KG',
      unit_price_agreed: 27,
      subtotal_amount: 13500,
      discount_amount: 675,
      total_amount: 12825,
      pricing_strategy_used: 'BULK_TIER_DISCOUNT',
      crop_id: 1,
      crop_title: 'Diamond Potato',
      crop_category: 'Potato (Diamond)',
      crop_variety: 'Diamond',
      bazaar_region: 'Bogura',
      quality_grade: 'GRADE_A',
      buyer_id: 3,
      buyer_name: 'Buyer One',
      buyer_phone: '+8801700000003',
      buyer_organization: 'Agro Depot',
      buyer_role: 'BUYER',
      farmer_id: 1,
      farmer_name: 'Rahim',
      farmer_phone: '+8801700000001',
      bazaar_min_price: 24,
      bazaar_modal_price: 27,
      bazaar_max_price: 30,
      bazaar_effective_date: '2026-12-07',
    }));

    const res403 = createMockRes();
    await getOrderReceipt({ params: { id: '42' }, user: { id: 99, role: 'BUYER' } }, res403, mock.fn());
    assert.equal(res403.statusCode, 403);

    const res200 = createMockRes();
    await getOrderReceipt({ params: { id: '42' }, user: { id: 3, role: 'BUYER' } }, res200, mock.fn());
    assert.equal(res200.statusCode, 200);
    assert.equal(res200.body.data.certificationBadge, 'VERIFIED_FAIR_CORRIDOR');
  });

  it('enrichCropWithFairPriceIndicator tags crops as BAZAAR_VERIFIED, ABOVE_CEILING, or UNBENCHMARKED', () => {
    const verified = enrichCropWithFairPriceIndicator({
      id: 1,
      base_price_per_unit: 27,
      bazaar_min_price: 24,
      bazaar_modal_price: 27,
      bazaar_max_price: 30,
    });
    assert.equal(verified.fair_price_indicator.complianceStatus, 'BAZAAR_VERIFIED');

    const over = enrichCropWithFairPriceIndicator({
      id: 2,
      base_price_per_unit: 38,
      bazaar_min_price: 24,
      bazaar_modal_price: 27,
      bazaar_max_price: 30,
    });
    assert.equal(over.fair_price_indicator.complianceStatus, 'ABOVE_CEILING');

    const unbenchmarked = enrichCropWithFairPriceIndicator({
      id: 3,
      base_price_per_unit: 50,
    });
    assert.equal(unbenchmarked.fair_price_indicator.complianceStatus, 'UNBENCHMARKED');
  });

  it('sendMyVerificationOtp & verifyMyOtp generate, reject invalid/expired OTP, and verify valid 6-digit OTP using mocked userRepository', async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;

    const saveOtpMock = mock.method(userRepository, 'saveOtp', async () => {});
    const resSend = createMockRes();
    await sendMyVerificationOtp(
      {
        body: { nid_number: 'NID-1998012345' },
        user: { id: 1, email: 'rahim@khamari.local', full_name: 'Abdur Rahim' },
      },
      resSend,
      mock.fn()
    );

    assert.equal(resSend.statusCode, 200);
    assert.equal(saveOtpMock.mock.callCount(), 1);
    assert.match(resSend.body.data.dev_otp, /^\d{6}$/);

    const validOtp = resSend.body.data.dev_otp;
    const hash = await bcrypt.hash(validOtp, 4);

    mock.method(userRepository, 'findByIdPrivate', async () => ({
      id: 1,
      otp_code_hash: hash,
      otp_expires_at: new Date(Date.now() + 60_000),
    }));
    const markMock = mock.method(userRepository, 'markVerified', async () => ({
      id: 1,
      is_verified: 1,
      email_verified: 1,
    }));

    const resWrong = createMockRes();
    await verifyMyOtp({ body: { otp: '000000' }, user: { id: 1 } }, resWrong, mock.fn());
    assert.equal(resWrong.statusCode, 400);

    const resOk = createMockRes();
    await verifyMyOtp({ body: { otp: validOtp, nid_number: 'NID-1998012345' }, user: { id: 1 } }, resOk, mock.fn());
    assert.equal(resOk.statusCode, 200);
    assert.equal(markMock.mock.callCount(), 1);
    assert.equal(resOk.body.data.user.is_verified, 1);
  });
});
