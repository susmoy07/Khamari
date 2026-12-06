import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BasePricingStrategy,
  StandardWholesaleStrategy,
  BulkTierDiscountStrategy,
  InstitutionalContractStrategy,
  PricingStrategyContext,
} from '../../strategies/pricingStrategy.js';

describe('PricingStrategy (TDD Unit Tests)', () => {
  const sampleCrop = {
    id: 1,
    base_price_per_unit: 30,
    bulk_threshold_qty: 500,
    bulk_discount_pct: 5,
  };

  const benchmark = {
    min_price: 24,
    modal_price: 28,
    max_price: 32,
  };

  it('validates Bazaar price corridor across FLOOR, VERIFIED, CEILING, and UNBENCHMARKED states', () => {
    const validator = new BasePricingStrategy('CORRIDOR');

    const below = validator.validatePriceCorridor(21, benchmark);
    assert.equal(below.isValid, false);
    assert.equal(below.complianceStatus, 'BELOW_FLOOR');

    const valid = validator.validatePriceCorridor(28, benchmark);
    assert.equal(valid.isValid, true);
    assert.equal(valid.complianceStatus, 'BAZAAR_VERIFIED');
    assert.equal(valid.varianceFromModalPct, 0);

    const above = validator.validatePriceCorridor(35, benchmark);
    assert.equal(above.isValid, false);
    assert.equal(above.complianceStatus, 'ABOVE_CEILING');

    const unbenchmarked = validator.validatePriceCorridor(50, null);
    assert.equal(unbenchmarked.isValid, true);
    assert.equal(unbenchmarked.complianceStatus, 'UNBENCHMARKED');
  });

  it('computes StandardWholesaleStrategy totals with 0% discount', () => {
    const strategy = new StandardWholesaleStrategy();
    const res = strategy.calculateOrderTotals(sampleCrop, 200);
    assert.equal(res.strategyUsed, 'STANDARD_WHOLESALE');
    assert.equal(res.subtotalAmount, 6000);
    assert.equal(res.discountAmount, 0);
    assert.equal(res.totalAmount, 6000);
  });

  it('computes BulkTierDiscountStrategy totals using negotiated unit price and bulk discount', () => {
    const strategy = new BulkTierDiscountStrategy();
    const res = strategy.calculateOrderTotals(sampleCrop, 600, 28);
    assert.equal(res.strategyUsed, 'BULK_TIER_DISCOUNT');
    assert.equal(res.subtotalAmount, 16800);
    assert.equal(res.discountPct, 5);
    assert.equal(res.discountAmount, 840);
    assert.equal(res.totalAmount, 15960);
  });

  it('computes InstitutionalContractStrategy with extra 2% institutional discount capped at 25%', () => {
    const strategy = new InstitutionalContractStrategy();
    const res = strategy.calculateOrderTotals(sampleCrop, 500, 30);
    assert.equal(res.strategyUsed, 'INSTITUTIONAL_CONTRACT');
    assert.equal(res.discountPct, 7);
    assert.equal(res.subtotalAmount, 15000);
    assert.equal(res.discountAmount, 1050);
    assert.equal(res.totalAmount, 13950);

    const highDiscountCrop = { base_price_per_unit: 100, bulk_threshold_qty: 10, bulk_discount_pct: 28 };
    const capped = strategy.calculateOrderTotals(highDiscountCrop, 20);
    assert.equal(capped.discountPct, 25);
  });

  it('resolves the right strategy automatically via PricingStrategyContext', () => {
    assert.ok(
      PricingStrategyContext.resolveStrategy('INSTITUTION', sampleCrop, 50) instanceof
        InstitutionalContractStrategy
    );
    assert.ok(
      PricingStrategyContext.resolveStrategy('BUYER', sampleCrop, 500) instanceof
        BulkTierDiscountStrategy
    );
    assert.ok(
      PricingStrategyContext.resolveStrategy('BUYER', sampleCrop, 100) instanceof
        StandardWholesaleStrategy
    );
  });

  it('evaluates full trade totals and corridor compliance together', () => {
    const trade = PricingStrategyContext.evaluateTrade({
      buyerRole: 'BUYER',
      crop: sampleCrop,
      quantity: 600,
      agreedUnitPrice: 28,
      bazaarBenchmark: benchmark,
    });
    assert.equal(trade.strategyUsed, 'BULK_TIER_DISCOUNT');
    assert.equal(trade.totalAmount, 15960);
    assert.equal(trade.corridor.complianceStatus, 'BAZAAR_VERIFIED');
  });
});
