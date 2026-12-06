import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { BaseRepository } from '../../repositories/BaseRepository.js';
import { OrderRepository } from '../../repositories/OrderRepository.js';

function createMockPool({ connectionExecuteImpl, poolExecuteImpl } = {}) {
  const connection = {
    beginTransaction: mock.fn(async () => {}),
    commit: mock.fn(async () => {}),
    rollback: mock.fn(async () => {}),
    release: mock.fn(() => {}),
    execute: mock.fn(connectionExecuteImpl || (async () => [[], []])),
  };

  const pool = {
    getConnection: mock.fn(async () => connection),
    execute: mock.fn(poolExecuteImpl || (async () => [[], []])),
  };

  return { pool, connection };
}

describe('Repository Pattern with Mocked MySQL Pool (TDD Unit Tests)', () => {
  it('BaseRepository.withTransaction commits on success and always releases connection', async () => {
    const { pool, connection } = createMockPool();
    const repo = new BaseRepository(pool, 'Crops');

    const value = await repo.withTransaction(async (conn) => {
      assert.equal(conn, connection);
      return 'tx-ok';
    });

    assert.equal(value, 'tx-ok');
    assert.equal(connection.beginTransaction.mock.callCount(), 1);
    assert.equal(connection.commit.mock.callCount(), 1);
    assert.equal(connection.rollback.mock.callCount(), 0);
    assert.equal(connection.release.mock.callCount(), 1);
  });

  it('BaseRepository.withTransaction rolls back on failure and still releases connection', async () => {
    const { pool, connection } = createMockPool();
    const repo = new BaseRepository(pool, 'Crops');

    await assert.rejects(
      () =>
        repo.withTransaction(async () => {
          throw new Error('Simulated SQL deadlock');
        }),
      /Simulated SQL deadlock/
    );

    assert.equal(connection.beginTransaction.mock.callCount(), 1);
    assert.equal(connection.commit.mock.callCount(), 0);
    assert.equal(connection.rollback.mock.callCount(), 1);
    assert.equal(connection.release.mock.callCount(), 1);
  });

  it('BaseRepository.findById and deleteById execute parameterized queries against pool', async () => {
    const { pool } = createMockPool({
      poolExecuteImpl: async (sql) => {
        if (sql.startsWith('SELECT')) return [[{ id: 10, title: 'Rice' }]];
        return [{ affectedRows: 1 }];
      },
    });
    const repo = new BaseRepository(pool, 'Crops');

    const row = await repo.findById(10);
    assert.equal(row.id, 10);
    const deleted = await repo.deleteById(10);
    assert.equal(deleted, true);
  });

  it('OrderRepository.createOrderAtomic locks stock via CropRepository, updates negotiation, and returns detailed order', async () => {
    let callIdx = 0;
    const { pool, connection } = createMockPool({
      connectionExecuteImpl: async () => {
        callIdx += 1;
        if (callIdx === 1) return [[{ id: 7, status: 'OPEN' }]]; // SELECT Negotiations FOR UPDATE
        if (callIdx === 2) return [{ affectedRows: 1 }]; // UPDATE Negotiations
        if (callIdx === 3) return [{ insertId: 101 }]; // INSERT INTO Orders
        return [[{ id: 101, receipt_number: 'KHM-TEST', total_amount: 13500 }]]; // findDetailedById
      },
    });

    const mockCropRepo = {
      lockAndDeductStock: mock.fn(async () => ({ id: 1, unit: 'KG', remaining: 1500 })),
    };

    const orderRepo = new OrderRepository(pool, mockCropRepo, {});
    const { order, updatedCrop } = await orderRepo.createOrderAtomic({
      crop_id: 1,
      negotiation_id: 7,
      buyer_id: 3,
      farmer_id: 1,
      quantity_ordered: 500,
      unit_price_agreed: 27,
      subtotal_amount: 13500,
      discount_amount: 0,
      total_amount: 13500,
      pricing_strategy_used: 'STANDARD_WHOLESALE',
      receipt_type: 'BAZAAR_CERTIFIED',
      delivery_address: 'Bogura Depot 2',
    });

    assert.equal(mockCropRepo.lockAndDeductStock.mock.callCount(), 1);
    assert.equal(updatedCrop.remaining, 1500);
    assert.equal(order.id, 101);
    assert.equal(connection.commit.mock.callCount(), 1);
    assert.equal(connection.rollback.mock.callCount(), 0);
  });

  it('OrderRepository.createOrderAtomic rolls back transaction if crop stock lock throws', async () => {
    const { pool, connection } = createMockPool();
    const mockCropRepo = {
      lockAndDeductStock: mock.fn(async () => {
        throw new Error('Insufficient stock available.');
      }),
    };

    const orderRepo = new OrderRepository(pool, mockCropRepo, {});
    await assert.rejects(
      () =>
        orderRepo.createOrderAtomic({
          crop_id: 1,
          buyer_id: 3,
          farmer_id: 1,
          quantity_ordered: 99999,
          unit_price_agreed: 27,
          subtotal_amount: 100,
          discount_amount: 0,
          total_amount: 100,
          pricing_strategy_used: 'STANDARD_WHOLESALE',
          receipt_type: 'WHOLESALE_STANDARD',
          delivery_address: 'Dhaka',
        }),
      /Insufficient stock available/
    );

    assert.equal(connection.rollback.mock.callCount(), 1);
    assert.equal(connection.commit.mock.callCount(), 0);
  });
});
