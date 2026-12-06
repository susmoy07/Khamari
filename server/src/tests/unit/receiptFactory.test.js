import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ReceiptFactory } from '../../factories/receiptFactory.js';

describe('ReceiptFactory (TDD Unit Tests)', () => {
  const baseOrder = {
    id: 42,
    receipt_number: 'KHM-20261207-12345',
    payment_status: 'ESCROW_HELD',
    order_status: 'CONFIRMED',
    delivery_address: 'Kawran Bazar Shed 3, Dhaka',
    quantity_ordered: 500,
    unit: 'KG',
    unit_price_agreed: 27,
    subtotal_amount: 13500,
    discount_amount: 675,
    total_amount: 12825,
    pricing_strategy_used: 'BULK_TIER_DISCOUNT',
    created_at: '2026-12-07T00:00:00.000Z',
  };

  const crop = {
    id: 1,
    title: 'Bogura Diamond Potatoes',
    crop_category: 'Potato (Diamond)',
    variety: 'Diamond',
    bazaar_region: 'Bogura',
    quality_grade: 'GRADE_A',
  };

  const farmer = { id: 1, full_name: 'Abdur Rahim', phone: '+8801711000001' };
  const buyer = {
    id: 3,
    full_name: 'Dhaka Agro Traders',
    phone: '+8801711000003',
    organization_name: 'Dhaka Agro Wholesale',
    role: 'BUYER',
  };

  it('resolves receipt type based on buyer role and Bazaar benchmark presence', () => {
    assert.equal(ReceiptFactory.resolveReceiptType('INSTITUTION', true), 'INSTITUTIONAL_TAX');
    assert.equal(ReceiptFactory.resolveReceiptType('BUYER', true), 'BAZAAR_CERTIFIED');
    assert.equal(ReceiptFactory.resolveReceiptType('BUYER', false), 'WHOLESALE_STANDARD');
  });

  it('creates WHOLESALE_STANDARD receipt with gatePassCode and escrow instructions', () => {
    const receipt = ReceiptFactory.createReceipt({
      order: { ...baseOrder, receipt_type: 'WHOLESALE_STANDARD' },
      crop,
      buyer,
      farmer,
    });

    assert.equal(receipt.documentTitle, 'Wholesale Agricultural Trade & Gate-Pass Receipt');
    assert.equal(receipt.gatePassCode, 'GP-KHM-20261207-12345');
    assert.equal(receipt.lineItem.totalAmount, 12825);
  });

  it('creates INSTITUTIONAL_TAX receipt with procurementVoucherId and 0% VAT exemption', () => {
    const receipt = ReceiptFactory.createReceipt({
      order: { ...baseOrder, receipt_type: 'INSTITUTIONAL_TAX' },
      crop,
      buyer: { ...buyer, role: 'INSTITUTION' },
      farmer,
    });

    assert.equal(receipt.documentTitle, 'Institutional Kitchen Procurement & Tax Invoice');
    assert.equal(receipt.procurementVoucherId, 'PROC-KHM-20261207-12345');
    assert.equal(receipt.vatRatePct, 0.0);
    assert.equal(receipt.authorizedSignatoryRequired, true);
  });

  it('creates BAZAAR_CERTIFIED receipt embedding verified regional corridor snapshot', () => {
    const receipt = ReceiptFactory.createReceipt({
      order: { ...baseOrder, receipt_type: 'BAZAAR_CERTIFIED' },
      crop,
      buyer,
      farmer,
      bazaarBenchmark: {
        bazaar_region: 'Bogura',
        min_price: 24,
        modal_price: 27,
        max_price: 30,
        effective_date: '2026-12-07',
      },
    });

    assert.equal(receipt.certificationBadge, 'VERIFIED_FAIR_CORRIDOR');
    assert.deepEqual(receipt.bazaarCorridorSnapshot, {
      region: 'Bogura',
      minPrice: 24,
      modalPrice: 27,
      maxPrice: 30,
      effectiveDate: '2026-12-07',
    });
  });
});
