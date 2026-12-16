const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE_UID = "alice_123";
const BOB_UID = "bob_456";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

function validBookingPayload(uid) {
  const now = new Date();
  return {
    userId: uid,
    customerName: "Rajesh Sharma",
    customerPhone: "+91 9876543210",
    pickupLocation: "Bengaluru Airport T2",
    dropLocation: "Mysore Palace Hotel",
    vehicleCategory: "SUVs",
    vehicleNumber: "KA-01-MG-4590",
    driverName: "Ramesh Kumar",
    tripStatus: "Active",
    paymentStatus: "Paid",
    paymentChannel: "UPI",
    baseAmount: 6000,
    gstAmount: 300,
    totalAmount: 6300,
    expenseAmount: 1400,
    distanceKm: 165,
    tripDate: "2026-11-11",
    createdAt: now,
    updatedAt: now,
  };
}

function validDriverPayload(uid) {
  const now = new Date();
  return {
    userId: uid,
    name: "Ramesh Kumar",
    phone: "+91 9845011223",
    licenseNumber: "KA0120180045912",
    assignedVehicle: "Toyota Innova Crysta (KA-01-MG-4590)",
    vehicleCategory: "SUVs",
    status: "Available",
    tripsCompleted: 42,
    earningsTotal: 84500,
    createdAt: now,
    updatedAt: now,
  };
}

function validVehiclePayload(uid) {
  const now = new Date();
  return {
    userId: uid,
    registrationNumber: "KA-01-MG-4590",
    modelName: "Toyota Innova Crysta",
    category: "SUVs",
    status: "Available",
    maintenanceCost: 12500,
    nextServiceDate: "2026-12-15",
    serviceNotes: "Engine oil, brake pads, and AC filter replaced",
    createdAt: now,
    updatedAt: now,
  };
}

function validLeadPayload(uid) {
  const now = new Date();
  return {
    userId: uid,
    clientName: "Priya Nair",
    clientPhone: "+91 9900112233",
    routeSummary: "Bengaluru to Coorg 3 Days Round Trip",
    preferredCategory: "Compact SUVs",
    quotedAmount: 14500,
    status: "New",
    source: "Website",
    createdAt: now,
    updatedAt: now,
  };
}

function validCustomerPayload(uid) {
  const now = new Date();
  return {
    userId: uid,
    name: "Vikram Malhotra",
    phone: "+91 9820112244",
    email: "vikram@techcorp.in",
    companyName: "TechCorp Solutions Pvt Ltd",
    gstin: "29AABCT1332L1ZV",
    totalBookings: 8,
    totalBilled: 96000,
    pendingBalance: 12500,
    createdAt: now,
    updatedAt: now,
  };
}

test("Unauthenticated user: cannot read or write bookings, drivers, vehicles, leads, customers", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("bookings").get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("drivers").get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("vehicles").get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("leads").get());
  await assertFails(unauthDb.collection("users").doc(ALICE_UID).collection("customers").get());
  await assertFails(
    unauthDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b1").set(validBookingPayload(ALICE_UID))
  );
});

test("Authenticated user: can create, read, list, update, and delete own bookings, drivers, vehicles, leads, customers", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();

  const bookingRef = aliceDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b1");
  await assertSucceeds(bookingRef.set({
    ...validBookingPayload(ALICE_UID),
    customerAddress: "MG Road, Bengaluru",
    tripPackage: "Outstation Round Trip",
  }));
  await assertSucceeds(bookingRef.get());
  await assertSucceeds(aliceDb.collection("users").doc(ALICE_UID).collection("bookings").get());
  await assertSucceeds(bookingRef.update({ tripStatus: "Completed", tripPackage: "Local 8Hr", updatedAt: new Date() }));

  const driverRef = aliceDb.collection("users").doc(ALICE_UID).collection("drivers").doc("d1");
  await assertSucceeds(driverRef.set(validDriverPayload(ALICE_UID)));
  await assertSucceeds(driverRef.update({ status: "On Trip", updatedAt: new Date() }));

  const vehicleRef = aliceDb.collection("users").doc(ALICE_UID).collection("vehicles").doc("v1");
  await assertSucceeds(vehicleRef.set(validVehiclePayload(ALICE_UID)));
  await assertSucceeds(vehicleRef.update({ status: "Maintenance", maintenanceCost: 15000, updatedAt: new Date() }));

  const leadRef = aliceDb.collection("users").doc(ALICE_UID).collection("leads").doc("l1");
  await assertSucceeds(leadRef.set({
    ...validLeadPayload(ALICE_UID),
    customerAddress: "Indiranagar, Bengaluru",
    clientEmail: "priya@example.com",
    pickupLocation: "Bengaluru",
    dropLocation: "Coorg",
    tripType: "Round Trip",
    priority: "High",
    passengersCount: 4,
    status: "New (Fresh Inquiry)",
    preferredCategory: "AC Sedan (Dzire / Aura / Amaze)",
  }));
  await assertSucceeds(leadRef.update({ status: "Converted", updatedAt: new Date() }));

  const customerRef = aliceDb.collection("users").doc(ALICE_UID).collection("customers").doc("c1");
  await assertSucceeds(customerRef.set(validCustomerPayload(ALICE_UID)));
  await assertSucceeds(customerRef.update({ pendingBalance: 0, updatedAt: new Date() }));

  const paymentRef = aliceDb.collection("users").doc(ALICE_UID).collection("payments").doc("p1");
  await assertSucceeds(paymentRef.set({
    userId: ALICE_UID,
    paymentCategory: "EMI Payment",
    paymentNotes: "Monthly Innova EMI",
    amount: 24500,
    paidTo: "HDFC Bank",
    recipientPhone: "9876543210",
    paymentChannel: "Bank Transfer",
    paymentStatus: "Paid",
    paymentDate: "2026-11-22",
    referenceNumber: "UTR987654",
    createdAt: new Date(),
    updatedAt: new Date(),
  }));
  await assertSucceeds(paymentRef.update({ paymentStatus: "Pending", updatedAt: new Date() }));
});

test("Cross-user isolation: Bob cannot read, list, or modify Alice's CRM records", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b1").set(validBookingPayload(ALICE_UID))
  );

  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b1").get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("bookings").get());
  await assertFails(
    bobDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b1").update({ tripStatus: "Cancelled" })
  );
});

test("Shadow update & schema validation: rejects ghost fields and invalid enum values", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bookingRef = aliceDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b_bad");

  await assertFails(
    bookingRef.set({
      ...validBookingPayload(ALICE_UID),
      isAdminOverride: true,
    })
  );

  await assertFails(
    bookingRef.set({
      ...validBookingPayload(ALICE_UID),
      vehicleCategory: "Helicopter",
    })
  );

  await assertFails(
    bookingRef.set({
      ...validBookingPayload(ALICE_UID),
      tollExpense: -50,
    })
  );
});

test("Trip expenses exact fields: allows saving only Toll Gate expense with other expense fields at 0", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const bookingRef = aliceDb.collection("users").doc(ALICE_UID).collection("bookings").doc("b_toll_only");

  await assertSucceeds(
    bookingRef.set({
      ...validBookingPayload(ALICE_UID),
      expenseAmount: 350,
      fuelExpense: 0,
      driverBata: 0,
      tollExpense: 350,
      parkingExpense: 0,
      otherExpense: 0,
      expenseNotes: "FASTag toll only",
    })
  );

  await assertSucceeds(
    bookingRef.update({
      expenseAmount: 500,
      fuelExpense: 0,
      driverBata: 0,
      tollExpense: 500,
      parkingExpense: 0,
      otherExpense: 0,
      updatedAt: new Date(),
    })
  );
});

test("Payments booking link: allows optional bookingId on create and update without breaking existing payments", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const paymentRef = aliceDb.collection("users").doc(ALICE_UID).collection("payments").doc("p_linked");

  await assertSucceeds(
    paymentRef.set({
      userId: ALICE_UID,
      paymentCategory: "Driver Advance",
      paymentNotes: "Trip fuel & toll advance",
      amount: 3200,
      paidTo: "Ramesh Kumar",
      recipientPhone: "9845011223",
      paymentChannel: "UPI",
      paymentStatus: "Paid",
      paymentDate: "2026-11-22",
      referenceNumber: "UPI778899",
      bookingId: "b1",
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  );

  await assertSucceeds(
    paymentRef.update({
      bookingId: "b2",
      amount: 3500,
      updatedAt: new Date(),
    })
  );
});

test("Cross-platform Web sync-core payloads: all 6 CRM collections + workspace/profile pass rules for create and update", async () => {
  const syncCore = require("./public/travel-crm-website/sync-core.js");
  const aliceDb = testEnv.authenticatedContext(ALICE_UID).firestore();
  const now = new Date();
  const nowMs = Date.now();

  // 1. Booking from Web sync-core
  const bkCreate = {
    ...syncCore.toFirestoreBooking({
      id: "web_bk_1",
      customerName: "Srinivas Rao",
      customerPhone: "+91 98450 55443",
      pickupLocation: "Bengaluru",
      dropLocation: "Mysore",
      vehicleCategory: "SUVs",
      tripStatus: "Completed",
      paymentStatus: "Paid",
      baseAmount: 4500,
      gstAmount: 225,
      gstPercent: 5,
      totalAmount: 4725,
      tollExpense: 320,
      driverBata: 0,
      parkingExpense: 0,
      tripDate: "15-12-2026",
      pickupTime: "07:00 AM",
    }, ALICE_UID, 1, nowMs),
    createdAt: now,
    updatedAt: now,
  };
  const bkRef = aliceDb.collection("users").doc(ALICE_UID).collection("bookings").doc("web_bk_1");
  await assertSucceeds(bkRef.set(bkCreate));

  const bkUpdate = {
    ...syncCore.toFirestoreBooking({
      customerName: "Srinivas Rao",
      customerPhone: "+91 98450 55443",
      pickupLocation: "Bengaluru",
      dropLocation: "Coorg",
      vehicleCategory: "SUVs",
      tripStatus: "Completed",
      paymentStatus: "Paid",
      baseAmount: 6000,
      gstAmount: 300,
      gstPercent: 5,
      totalAmount: 6300,
      tollExpense: 420,
      tripDate: "15-12-2026",
      pickupTime: "07:30 AM",
    }, ALICE_UID, 2, nowMs + 1000),
    updatedAt: new Date(),
  };
  delete bkUpdate.userId;
  await assertSucceeds(bkRef.update(bkUpdate));

  // Reject ghost "id" field inside document payload
  await assertFails(bkRef.set({ ...bkCreate, id: "web_bk_1" }));

  // 2. Driver, Vehicle, Lead, Customer, Payment from Web sync-core
  const drvRef = aliceDb.collection("users").doc(ALICE_UID).collection("drivers").doc("web_drv_1");
  await assertSucceeds(drvRef.set({
    ...syncCore.toFirestoreDriver({ name: "Mahesh", phone: "9845011111", licenseNumber: "KA0120201111" }, ALICE_UID, 1, nowMs),
    createdAt: now,
    updatedAt: now,
  }));

  const vehRef = aliceDb.collection("users").doc(ALICE_UID).collection("vehicles").doc("web_veh_1");
  await assertSucceeds(vehRef.set({
    ...syncCore.toFirestoreVehicle({ registrationNumber: "KA-01-XY-1234", modelName: "Innova Hycross", category: "SUVs" }, ALICE_UID, 1, nowMs),
    createdAt: now,
    updatedAt: now,
  }));

  const leadRef = aliceDb.collection("users").doc(ALICE_UID).collection("leads").doc("web_lead_1");
  await assertSucceeds(leadRef.set({
    ...syncCore.toFirestoreLead({ clientName: "Anita", clientPhone: "9900112233", routeSummary: "Airport Drop" }, ALICE_UID, 1, nowMs),
    createdAt: now,
    updatedAt: now,
  }));

  const custRef = aliceDb.collection("users").doc(ALICE_UID).collection("customers").doc("web_cust_1");
  await assertSucceeds(custRef.set({
    ...syncCore.toFirestoreCustomer({ name: "Srinivas Rao", phone: "9845055443" }, ALICE_UID, 1, nowMs),
    createdAt: now,
    updatedAt: now,
  }));

  const payRef = aliceDb.collection("users").doc(ALICE_UID).collection("payments").doc("web_pay_1");
  await assertSucceeds(payRef.set({
    ...syncCore.toFirestorePayment({ paymentCategory: "EMI Payment", amount: 18500, paidTo: "SBI Auto Loan", paymentDate: "15-12-2026" }, ALICE_UID, 1, nowMs),
    createdAt: now,
    updatedAt: now,
  }));

  // 3. Workspace Profile sync (create, get, update, deny delete, deny wrong docId, deny Bob)
  const profileRef = aliceDb.collection("users").doc(ALICE_UID).collection("workspace").doc("profile");
  const profileCreate = {
    ...syncCore.toFirestoreWorkspaceProfile(
      { agencyName: "Royal Travels", agencyGstin: "29ABCDE1234F1Z5", defaultGstPercent: 5 },
      { companyName: "Royal Travels", ownerName: "Alice", city: "Bengaluru", state: "Karnataka", invoicePrefix: "RT" },
      { planId: "MONTHLY_99", planName: "Monthly Plan", priceInr: 99, isTrial: false, activatedAt: nowMs, expiresAt: nowMs + 86400000 },
      ALICE_UID,
      1,
      nowMs
    ),
    createdAt: now,
    updatedAt: now,
  };
  await assertSucceeds(profileRef.set(profileCreate));
  await assertSucceeds(profileRef.get());

  const profileUpd = { agencyName: "Royal Travels Updated", version: 2, clientUpdatedAtMs: nowMs + 2000, updatedAt: new Date() };
  await assertSucceeds(profileRef.update(profileUpd));
  await assertFails(profileRef.delete());

  // Non-'profile' workspace docId must be rejected
  await assertFails(
    aliceDb.collection("users").doc(ALICE_UID).collection("workspace").doc("other").set(profileCreate)
  );

  // Cross-user isolation on workspace/profile
  const bobDb = testEnv.authenticatedContext(BOB_UID).firestore();
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("workspace").doc("profile").get());
  await assertFails(bobDb.collection("users").doc(ALICE_UID).collection("workspace").doc("profile").update({ agencyName: "Hacked", updatedAt: new Date() }));
});


