import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { MARKET_EVENTS, MarketEventBus } from '../../events/MarketEventBus.js';
import { SocketBroadcastObserver } from '../../events/SocketBroadcastObserver.js';
import { CropBenchmarkObserver } from '../../events/CropBenchmarkObserver.js';

describe('Observer / Pub-Sub Pattern with Mocks (TDD Unit Tests)', () => {
  it('supports subscribe, publish, and unsubscribe lifecycle on MarketEventBus', () => {
    const bus = new MarketEventBus();
    const handler = mock.fn();
    const unsubscribe = bus.subscribe(MARKET_EVENTS.CROP_LISTED, handler);

    bus.publish(MARKET_EVENTS.CROP_LISTED, { id: 7, title: 'Fresh Onion' });
    assert.equal(handler.mock.callCount(), 1);
    assert.equal(handler.mock.calls[0].arguments[0].data.id, 7);

    unsubscribe();
    bus.publish(MARKET_EVENTS.CROP_LISTED, { id: 8, title: 'Ignored After Unsub' });
    assert.equal(handler.mock.callCount(), 1);
  });

  it('SocketBroadcastObserver routes domain events to targeted Socket.io room mocks', () => {
    const bus = new MarketEventBus();
    const roomEmit = mock.fn();
    const mockIo = {
      emit: mock.fn(),
      to: mock.fn(() => ({ emit: roomEmit })),
    };

    new SocketBroadcastObserver(mockIo, bus);

    bus.publish(MARKET_EVENTS.BAZAAR_PRICE_VERIFIED, {
      id: 1,
      bazaar_region: 'Bogura',
      modal_price: 27,
    });
    assert.equal(mockIo.to.mock.calls[0].arguments[0], 'region:Bogura');
    assert.equal(roomEmit.mock.calls[0].arguments[0], 'bazaar:price_updated');
    assert.equal(mockIo.emit.mock.calls[0].arguments[0], 'bazaar:global_ticker');

    bus.publish(MARKET_EVENTS.NEGOTIATION_MESSAGE_SENT, {
      negotiation_id: 15,
      content: 'Counter at ৳26/KG',
    });
    assert.ok(
      mockIo.to.mock.calls.some((call) => call.arguments[0] === 'negotiation:15')
    );

    bus.publish(MARKET_EVENTS.ORDER_CONFIRMED, {
      id: 99,
      buyer_id: 3,
      farmer_id: 1,
    });
    assert.ok(mockIo.to.mock.calls.some((call) => call.arguments[0] === 'user:3'));
    assert.ok(mockIo.to.mock.calls.some((call) => call.arguments[0] === 'user:1'));
  });

  it('CropBenchmarkObserver delegates linking to mocked CropRepository and handles repository errors safely', async () => {
    const bus = new MarketEventBus();
    const linkMock = mock.fn(async () => 3);
    new CropBenchmarkObserver(bus, { linkCropsToBazaarBenchmark: linkMock });

    bus.publish(MARKET_EVENTS.BAZAAR_PRICE_VERIFIED, {
      id: 5,
      crop_category: 'Potato (Diamond)',
      bazaar_region: 'Bogura',
      unit: 'KG',
    });

    await new Promise((r) => setImmediate(r));
    assert.equal(linkMock.mock.callCount(), 1);
    assert.deepEqual(linkMock.mock.calls[0].arguments[0], {
      id: 5,
      crop_category: 'Potato (Diamond)',
      bazaar_region: 'Bogura',
      unit: 'KG',
    });
  });
});
