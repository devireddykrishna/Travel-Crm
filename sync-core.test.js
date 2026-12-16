const test = require('node:test');
const assert = require('node:assert/strict');
const syncCore = require('./public/travel-crm-website/sync-core.js');

test('toFirestoreBooking strips id, preserves exact Trip Expenses, and enforces schema bounds', () => {
  const payload = syncCore.toFirestoreBooking({
    id: 'bk_web_101',
    customerName: 'Arjun Travels',
    customerPhone: '+91 98450 11122',
    pickupLocation: 'Bangalore',
    dropLocation: 'Mysore',
    vehicleCategory: 'Sedans',
    tripStatus: 'Completed',
    paymentStatus: 'Paid',
    baseAmount: 3500,
    tollCharges: 0,
    parkingCharges: 0,
    gstAmount: 175,
    gstPercent: 5,
    totalAmount: 3675,
    fuelExpense: 0,
    driverBata: 0,
    tollExpense: 280,
    parkingExpense: 0,
    otherExpense: 0,
    tripDate: '15-12-2026',
    pickupTime: '08:30 AM'
  }, 'uid_abc', 2, 1734200000000);

  assert.equal('id' in payload, false, 'Firestore payload must never include id key');
  assert.equal(payload.userId, 'uid_abc');
  assert.equal(payload.vehicleCategory, 'Sedans');
  assert.equal(payload.tollExpense, 280);
  assert.equal(payload.driverBata, 0);
  assert.equal(payload.parkingExpense, 0);
  assert.equal(payload.expenseAmount, 280);
  assert.equal(payload.gstPercent, 5);
  assert.equal(payload.pickupTime, '08:30 AM');
  assert.equal(payload.version, 2);
  assert.equal(payload.clientUpdatedAtMs, 1734200000000);
});

test('planSafeMigration prevents duplicates by ID and natural key while uploading genuinely missing records', () => {
  const cloud = [
    {
      id: 'android-doc-1',
      customerName: 'Raghavendra Rao',
      customerPhone: '+91 98450 22334',
      tripDate: '15-12-2026',
      pickupLocation: 'Airport',
      dropLocation: 'Whitefield',
      totalAmount: 1800,
      baseAmount: 1800
    }
  ];
  const local = [
    // Existing cloud ID -> skip
    { id: 'android-doc-1', customerName: 'Raghavendra Rao', customerPhone: '9845022334', tripDate: '15-12-2026', pickupLocation: 'Airport', dropLocation: 'Whitefield', totalAmount: 1800, baseAmount: 1800 },
    // Different ID, same natural key -> skip
    { id: 'web-local-dup', customerName: '  raghavendra rao ', customerPhone: '9845022334', tripDate: '15-12-2026', pickupLocation: 'Airport', dropLocation: 'Whitefield', totalAmount: 1800, baseAmount: 1800 },
    // Genuinely missing -> create
    { id: 'web-only-1', customerName: 'Lakshmi Devi', customerPhone: '9988776655', tripDate: '16-12-2026', pickupLocation: 'MG Road', dropLocation: 'Coorg', totalAmount: 6500, baseAmount: 6500 }
  ];

  const { toCreate, skippedDuplicates } = syncCore.planSafeMigration('bookings', local, cloud);
  assert.equal(toCreate.length, 1);
  assert.equal(toCreate[0].id, 'web-only-1');
  assert.equal(skippedDuplicates.length, 2);
});

test('computeCollectionDiff produces exact creates, updates with incremented version, and deletes', () => {
  const reg = new Map();
  const existingBooking = {
    id: 'bk_1',
    customerName: 'Original Client',
    baseAmount: 1000,
    totalAmount: 1000,
    tripDate: '15-12-2026'
  };
  reg.set('bk_1', {
    signature: syncCore.canonicalSignature('bookings', existingBooking),
    version: 3,
    clientUpdatedAtMs: 1000
  });
  reg.set('bk_deleted', {
    signature: 'old',
    version: 1,
    clientUpdatedAtMs: 1000
  });

  const diff = syncCore.computeCollectionDiff('bookings', reg, [
    { ...existingBooking, customerName: 'Updated Client' },
    { id: 'bk_new', customerName: 'Brand New', baseAmount: 2000, totalAmount: 2000, tripDate: '16-12-2026' }
  ]);

  assert.equal(diff.creates.length, 1);
  assert.equal(diff.creates[0].id, 'bk_new');
  assert.equal(diff.updates.length, 1);
  assert.equal(diff.updates[0].id, 'bk_1');
  assert.equal(diff.updates[0].nextVersion, 4);
  assert.equal(diff.deletes.length, 1);
  assert.equal(diff.deletes[0].id, 'bk_deleted');
});

test('resolveSyncConflict uses timestamp then version deterministically', () => {
  const existing = { clientUpdatedAtMs: 1000, version: 2 };
  assert.equal(syncCore.resolveSyncConflict(existing, { clientUpdatedAtMs: 2000, version: 1 }), 'incoming');
  assert.equal(syncCore.resolveSyncConflict(existing, { clientUpdatedAtMs: 500, version: 9 }), 'existing');
  assert.equal(syncCore.resolveSyncConflict(existing, { clientUpdatedAtMs: 1000, version: 3 }), 'incoming');
  assert.equal(syncCore.resolveSyncConflict(existing, { clientUpdatedAtMs: 1000, version: 1 }), 'existing');
});
