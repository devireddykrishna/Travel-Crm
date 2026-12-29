package com.example.data

import android.content.Context
import android.util.Log
import com.example.R
import com.example.auth.EmailAuthStore
import com.example.auth.SubscriptionStore
import com.example.auth.UserAccountsStore
import com.example.data.local.CrmDao
import com.example.data.local.CrmDatabase
import com.example.data.local.toDomain
import com.example.data.local.toEntity
import com.google.firebase.Firebase
import com.google.firebase.Timestamp
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.MetadataChanges
import com.google.firebase.firestore.firestoreSettings
import com.google.firebase.firestore.persistentCacheSettings
import com.google.firebase.firestore.snapshots
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

class CrmRepository private constructor(
  private val db: FirebaseFirestore?,
  private val localDao: CrmDao?,
  private val activeUserId: String?,
) {

  val isCloudMode: Boolean = db != null

  constructor(db: FirebaseFirestore) : this(db = db, localDao = null, activeUserId = null)

  constructor(dao: CrmDao, userId: String) : this(db = null, localDao = dao, activeUserId = userId)

  constructor(context: Context, userId: String) : this(
    db = null,
    localDao = CrmDatabase.getInstance(context).crmDao(),
    activeUserId = userId,
  )

  constructor(context: Context) : this(
    db = configurePersistentFirestore(context),
    localDao = safeLocalDao(context),
    activeUserId = null,
  )

  private val auth by lazy { Firebase.auth }

  private val _syncStatus = MutableStateFlow(
    CloudSyncStatus(
      mode = if (isCloudMode) CloudSyncMode.SYNCING else CloudSyncMode.LOCAL_ONLY
    )
  )
  val syncStatus: StateFlow<CloudSyncStatus> = _syncStatus.asStateFlow()

  private fun updateCloudMetadata(hasPendingWrites: Boolean, isFromCache: Boolean) {
    if (!isCloudMode) return
    val nextMode = when {
      hasPendingWrites && isFromCache -> CloudSyncMode.OFFLINE_PENDING
      hasPendingWrites -> CloudSyncMode.SYNCING
      isFromCache -> CloudSyncMode.OFFLINE_PENDING
      else -> CloudSyncMode.SYNCED
    }
    _syncStatus.value = _syncStatus.value.copy(
      mode = nextMode,
      hasPendingWrites = hasPendingWrites,
      isFromCache = isFromCache,
      lastError = null
    )
  }

  private fun recordSyncError(message: String?) {
    if (!isCloudMode) return
    _syncStatus.value = _syncStatus.value.copy(
      mode = CloudSyncMode.ERROR,
      lastError = message ?: "Cloud sync error"
    )
  }

  private fun requireUserId(): String {
    if (!isCloudMode) {
      return activeUserId?.takeIf { it.isNotBlank() }
        ?: throw IllegalStateException("User must be signed in before accessing database.")
    }
    return auth.currentUser?.uid
      ?: throw IllegalStateException("User must be signed in before accessing database.")
  }

  // --- REALTIME OBSERVATION FLOWS (CLOUD FIRESTORE WITH METADATA + LOCAL ROOM BACKUP) ---

  fun observeBookings(userId: String = requireUserId()): Flow<List<Booking>> = flow {
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      emitAll(
        dao.observeBookings(userId).map { rows ->
          rows.map { it.toDomain() }.filterNot { isSeededOrDefaultBooking(it) }
        }
      )
      return@flow
    }
    val firestore = checkNotNull(db)
    val path = "users/$userId/bookings"
    emitAll(
      firestore.collection("users").document(userId).collection("bookings")
        .snapshots(MetadataChanges.INCLUDE)
        .map { snapshot ->
          updateCloudMetadata(snapshot.metadata.hasPendingWrites(), snapshot.metadata.isFromCache())
          val list = snapshot.toObjects(Booking::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .filterNot { isSeededOrDefaultBooking(it) }
            .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
          mirrorBookingsToLocalBackup(userId, list)
          list
        }
        .catch { error ->
          recordSyncError(error.message)
          logStreamErrorIfAuthenticated(error, userId, path)
          throw error
        }
    )
  }.flowOn(Dispatchers.Default)

  fun observeDrivers(userId: String = requireUserId()): Flow<List<Driver>> = flow {
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      emitAll(
        dao.observeDrivers(userId).map { rows ->
          rows.map { it.toDomain() }.filterNot { isSeededOrDefaultDriver(it) }
        }
      )
      return@flow
    }
    val firestore = checkNotNull(db)
    val path = "users/$userId/drivers"
    emitAll(
      firestore.collection("users").document(userId).collection("drivers")
        .snapshots(MetadataChanges.INCLUDE)
        .map { snapshot ->
          updateCloudMetadata(snapshot.metadata.hasPendingWrites(), snapshot.metadata.isFromCache())
          val list = snapshot.toObjects(Driver::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .filterNot { isSeededOrDefaultDriver(it) }
            .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
          mirrorDriversToLocalBackup(userId, list)
          list
        }
        .catch { error ->
          recordSyncError(error.message)
          logStreamErrorIfAuthenticated(error, userId, path)
          throw error
        }
    )
  }.flowOn(Dispatchers.Default)

  fun observeVehicles(userId: String = requireUserId()): Flow<List<Vehicle>> = flow {
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      emitAll(
        dao.observeVehicles(userId).map { rows ->
          rows.map { it.toDomain() }.filterNot { isSeededOrDefaultVehicle(it) }
        }
      )
      return@flow
    }
    val firestore = checkNotNull(db)
    val path = "users/$userId/vehicles"
    emitAll(
      firestore.collection("users").document(userId).collection("vehicles")
        .snapshots(MetadataChanges.INCLUDE)
        .map { snapshot ->
          updateCloudMetadata(snapshot.metadata.hasPendingWrites(), snapshot.metadata.isFromCache())
          val list = snapshot.toObjects(Vehicle::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .filterNot { isSeededOrDefaultVehicle(it) }
            .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
          mirrorVehiclesToLocalBackup(userId, list)
          list
        }
        .catch { error ->
          recordSyncError(error.message)
          logStreamErrorIfAuthenticated(error, userId, path)
          throw error
        }
    )
  }.flowOn(Dispatchers.Default)

  fun observeLeads(userId: String = requireUserId()): Flow<List<Lead>> = flow {
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      emitAll(
        dao.observeLeads(userId).map { rows ->
          rows.map { it.toDomain() }.filterNot { isSeededOrDefaultLead(it) }
        }
      )
      return@flow
    }
    val firestore = checkNotNull(db)
    val path = "users/$userId/leads"
    emitAll(
      firestore.collection("users").document(userId).collection("leads")
        .snapshots(MetadataChanges.INCLUDE)
        .map { snapshot ->
          updateCloudMetadata(snapshot.metadata.hasPendingWrites(), snapshot.metadata.isFromCache())
          val list = snapshot.toObjects(Lead::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .filterNot { isSeededOrDefaultLead(it) }
            .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
          mirrorLeadsToLocalBackup(userId, list)
          list
        }
        .catch { error ->
          recordSyncError(error.message)
          logStreamErrorIfAuthenticated(error, userId, path)
          throw error
        }
    )
  }.flowOn(Dispatchers.Default)

  fun observeCustomers(userId: String = requireUserId()): Flow<List<Customer>> = flow {
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      emitAll(
        dao.observeCustomers(userId).map { rows ->
          rows.map { it.toDomain() }.filterNot { isSeededOrDefaultCustomer(it) }
        }
      )
      return@flow
    }
    val firestore = checkNotNull(db)
    val path = "users/$userId/customers"
    emitAll(
      firestore.collection("users").document(userId).collection("customers")
        .snapshots(MetadataChanges.INCLUDE)
        .map { snapshot ->
          updateCloudMetadata(snapshot.metadata.hasPendingWrites(), snapshot.metadata.isFromCache())
          val list = snapshot.toObjects(Customer::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .filterNot { isSeededOrDefaultCustomer(it) }
            .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
          mirrorCustomersToLocalBackup(userId, list)
          list
        }
        .catch { error ->
          recordSyncError(error.message)
          logStreamErrorIfAuthenticated(error, userId, path)
          throw error
        }
    )
  }.flowOn(Dispatchers.Default)

  fun observePayments(userId: String = requireUserId()): Flow<List<PaymentRecord>> = flow {
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      emitAll(
        dao.observePayments(userId).map { rows ->
          rows.map { it.toDomain() }
        }
      )
      return@flow
    }
    val firestore = checkNotNull(db)
    val path = "users/$userId/payments"
    emitAll(
      firestore.collection("users").document(userId).collection("payments")
        .snapshots(MetadataChanges.INCLUDE)
        .map { snapshot ->
          updateCloudMetadata(snapshot.metadata.hasPendingWrites(), snapshot.metadata.isFromCache())
          val list = snapshot.toObjects(PaymentRecord::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
            .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
          mirrorPaymentsToLocalBackup(userId, list)
          list
        }
        .catch { error ->
          recordSyncError(error.message)
          logStreamErrorIfAuthenticated(error, userId, path)
          throw error
        }
    )
  }.flowOn(Dispatchers.Default)

  fun observeWorkspaceProfile(userId: String = requireUserId()): Flow<WorkspaceProfile?> {
    if (!isCloudMode) return flowOf(null)
    val firestore = checkNotNull(db)
    return firestore.collection("users").document(userId)
      .collection("workspace").document("profile")
      .snapshots(MetadataChanges.INCLUDE)
      .map { snap ->
        if (!snap.exists()) null
        else snap.toObject(WorkspaceProfile::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
      }
      .catch { error ->
        Log.w(TAG, "Error observing workspace profile", error)
        emit(null)
      }
      .flowOn(Dispatchers.Default)
  }

  suspend fun saveWorkspaceProfile(profile: WorkspaceProfile): Result<Unit> = runCatching {
    if (!isCloudMode) return@runCatching
    val uid = requireUserId()
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid)
      .collection("workspace").document("profile")
    val nowMs = System.currentTimeMillis()
    try {
      docRef.update(FirestorePayloadMapper.workspaceProfileUpdatePayload(profile, nowMs)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.workspaceProfileCreatePayload(profile, uid, nowMs)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  private suspend fun mirrorBookingsToLocalBackup(uid: String, items: List<Booking>) {
    val dao = localDao ?: return
    runCatching {
      items.forEach { b ->
        if (b.id.isNotBlank()) {
          val created = b.createdAt?.toDate()?.time ?: System.currentTimeMillis()
          val updated = b.updatedAt?.toDate()?.time ?: created
          dao.upsertBooking(b.toEntity(b.id, uid, created, updated))
        }
      }
    }
  }

  private suspend fun mirrorDriversToLocalBackup(uid: String, items: List<Driver>) {
    val dao = localDao ?: return
    runCatching {
      items.forEach { d ->
        if (d.id.isNotBlank()) {
          val created = d.createdAt?.toDate()?.time ?: System.currentTimeMillis()
          val updated = d.updatedAt?.toDate()?.time ?: created
          dao.upsertDriver(d.toEntity(d.id, uid, created, updated))
        }
      }
    }
  }

  private suspend fun mirrorVehiclesToLocalBackup(uid: String, items: List<Vehicle>) {
    val dao = localDao ?: return
    runCatching {
      items.forEach { v ->
        if (v.id.isNotBlank()) {
          val created = v.createdAt?.toDate()?.time ?: System.currentTimeMillis()
          val updated = v.updatedAt?.toDate()?.time ?: created
          dao.upsertVehicle(v.toEntity(v.id, uid, created, updated))
        }
      }
    }
  }

  private suspend fun mirrorLeadsToLocalBackup(uid: String, items: List<Lead>) {
    val dao = localDao ?: return
    runCatching {
      items.forEach { l ->
        if (l.id.isNotBlank()) {
          val created = l.createdAt?.toDate()?.time ?: System.currentTimeMillis()
          val updated = l.updatedAt?.toDate()?.time ?: created
          dao.upsertLead(l.toEntity(l.id, uid, created, updated))
        }
      }
    }
  }

  private suspend fun mirrorCustomersToLocalBackup(uid: String, items: List<Customer>) {
    val dao = localDao ?: return
    runCatching {
      items.forEach { c ->
        if (c.id.isNotBlank()) {
          val created = c.createdAt?.toDate()?.time ?: System.currentTimeMillis()
          val updated = c.updatedAt?.toDate()?.time ?: created
          dao.upsertCustomer(c.toEntity(c.id, uid, created, updated))
        }
      }
    }
  }

  private suspend fun mirrorPaymentsToLocalBackup(uid: String, items: List<PaymentRecord>) {
    val dao = localDao ?: return
    runCatching {
      items.forEach { p ->
        if (p.id.isNotBlank()) {
          val created = p.createdAt?.toDate()?.time ?: System.currentTimeMillis()
          val updated = p.updatedAt?.toDate()?.time ?: created
          dao.upsertPayment(p.toEntity(p.id, uid, created, updated))
        }
      }
    }
  }

  private fun logStreamErrorIfAuthenticated(error: Throwable, uid: String, path: String) {
    val firestoreError = generateSequence(error) { it.cause }
      .filterIsInstance<FirebaseFirestoreException>()
      .firstOrNull()
    if (firestoreError == null && error is CancellationException) throw error
    val exceptionToLog = firestoreError ?: (error as? Exception)
    if (exceptionToLog != null && auth.currentUser?.uid == uid) {
      handleFirestoreError(exceptionToLog, OperationType.LIST, path)
    }
  }

  // --- BOOKINGS CRUD ---

  suspend fun addBooking(booking: Booking): Result<String> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val id = booking.id.ifBlank { UUID.randomUUID().toString() }
      val now = System.currentTimeMillis()
      dao.upsertBooking(booking.toEntity(id, uid, now, now))
      return@runCatching id
    }
    val firestore = checkNotNull(db)
    val col = firestore.collection("users").document(uid).collection("bookings")
    val docRef = if (booking.id.isNotBlank()) {
      col.document(CloudSyncMigrator.sanitizeDocId(booking.id, "bk"))
    } else {
      col.document()
    }
    val payload = FirestorePayloadMapper.bookingCreatePayload(booking, uid)
    try {
      docRef.set(payload).await()
      docRef.id
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, docRef.path)
      throw e
    }
  }

  suspend fun getBookingById(ownerUid: String, bookingId: String): Result<Booking?> = runCatching {
    if (!isCloudMode) {
      return@runCatching checkNotNull(localDao).getBookingById(ownerUid, bookingId)?.toDomain()
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(ownerUid).collection("bookings").document(bookingId)
    try {
      docRef.get().await().toObject(Booking::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.GET, docRef.path)
      throw e
    }
  }

  suspend fun updateBooking(booking: Booking): Result<Unit> = runCatching {
    val uid = requireUserId()
    require(booking.id.isNotBlank()) { "Booking ID must not be blank" }
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val createdMillis = booking.createdAt?.toDate()?.time ?: System.currentTimeMillis()
      val updatedMillis = System.currentTimeMillis()
      dao.upsertBooking(booking.toEntity(booking.id, uid, createdMillis, updatedMillis))
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("bookings").document(booking.id)
    try {
      docRef.update(FirestorePayloadMapper.bookingUpdatePayload(booking)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.bookingCreatePayload(booking, uid)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  suspend fun deleteBooking(bookingId: String): Result<Unit> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      checkNotNull(localDao).deleteBooking(uid, bookingId)
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("bookings").document(bookingId)
    try {
      docRef.delete().await()
      runCatching { localDao?.deleteBooking(uid, bookingId) }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, docRef.path)
      throw e
    }
  }

  // --- DRIVERS CRUD ---

  suspend fun addDriver(driver: Driver): Result<String> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val id = driver.id.ifBlank { UUID.randomUUID().toString() }
      val now = System.currentTimeMillis()
      dao.upsertDriver(driver.toEntity(id, uid, now, now))
      return@runCatching id
    }
    val firestore = checkNotNull(db)
    val col = firestore.collection("users").document(uid).collection("drivers")
    val docRef = if (driver.id.isNotBlank()) {
      col.document(CloudSyncMigrator.sanitizeDocId(driver.id, "drv"))
    } else {
      col.document()
    }
    val payload = FirestorePayloadMapper.driverCreatePayload(driver, uid)
    try {
      docRef.set(payload).await()
      docRef.id
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, docRef.path)
      throw e
    }
  }

  suspend fun updateDriver(driver: Driver): Result<Unit> = runCatching {
    val uid = requireUserId()
    require(driver.id.isNotBlank()) { "Driver ID must not be blank" }
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val createdMillis = driver.createdAt?.toDate()?.time ?: System.currentTimeMillis()
      val updatedMillis = System.currentTimeMillis()
      dao.upsertDriver(driver.toEntity(driver.id, uid, createdMillis, updatedMillis))
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("drivers").document(driver.id)
    try {
      docRef.update(FirestorePayloadMapper.driverUpdatePayload(driver)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.driverCreatePayload(driver, uid)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  suspend fun deleteDriver(driverId: String): Result<Unit> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      checkNotNull(localDao).deleteDriver(uid, driverId)
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("drivers").document(driverId)
    try {
      docRef.delete().await()
      runCatching { localDao?.deleteDriver(uid, driverId) }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, docRef.path)
      throw e
    }
  }

  // --- VEHICLES CRUD ---

  suspend fun addVehicle(vehicle: Vehicle): Result<String> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val id = vehicle.id.ifBlank { UUID.randomUUID().toString() }
      val now = System.currentTimeMillis()
      dao.upsertVehicle(vehicle.toEntity(id, uid, now, now))
      return@runCatching id
    }
    val firestore = checkNotNull(db)
    val col = firestore.collection("users").document(uid).collection("vehicles")
    val docRef = if (vehicle.id.isNotBlank()) {
      col.document(CloudSyncMigrator.sanitizeDocId(vehicle.id, "veh"))
    } else {
      col.document()
    }
    val payload = FirestorePayloadMapper.vehicleCreatePayload(vehicle, uid)
    try {
      docRef.set(payload).await()
      docRef.id
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, docRef.path)
      throw e
    }
  }

  suspend fun updateVehicle(vehicle: Vehicle): Result<Unit> = runCatching {
    val uid = requireUserId()
    require(vehicle.id.isNotBlank()) { "Vehicle ID must not be blank" }
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val createdMillis = vehicle.createdAt?.toDate()?.time ?: System.currentTimeMillis()
      val updatedMillis = System.currentTimeMillis()
      dao.upsertVehicle(vehicle.toEntity(vehicle.id, uid, createdMillis, updatedMillis))
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("vehicles").document(vehicle.id)
    try {
      docRef.update(FirestorePayloadMapper.vehicleUpdatePayload(vehicle)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.vehicleCreatePayload(vehicle, uid)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  suspend fun deleteVehicle(vehicleId: String): Result<Unit> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      checkNotNull(localDao).deleteVehicle(uid, vehicleId)
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("vehicles").document(vehicleId)
    try {
      docRef.delete().await()
      runCatching { localDao?.deleteVehicle(uid, vehicleId) }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, docRef.path)
      throw e
    }
  }

  // --- LEADS CRUD ---

  suspend fun addLead(lead: Lead): Result<String> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val id = lead.id.ifBlank { UUID.randomUUID().toString() }
      val now = System.currentTimeMillis()
      dao.upsertLead(lead.toEntity(id, uid, now, now))
      return@runCatching id
    }
    val firestore = checkNotNull(db)
    val col = firestore.collection("users").document(uid).collection("leads")
    val docRef = if (lead.id.isNotBlank()) {
      col.document(CloudSyncMigrator.sanitizeDocId(lead.id, "lead"))
    } else {
      col.document()
    }
    val payload = FirestorePayloadMapper.leadCreatePayload(lead, uid)
    try {
      docRef.set(payload).await()
      docRef.id
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, docRef.path)
      throw e
    }
  }

  suspend fun updateLead(lead: Lead): Result<Unit> = runCatching {
    val uid = requireUserId()
    require(lead.id.isNotBlank()) { "Lead ID must not be blank" }
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val createdMillis = lead.createdAt?.toDate()?.time ?: System.currentTimeMillis()
      val updatedMillis = System.currentTimeMillis()
      dao.upsertLead(lead.toEntity(lead.id, uid, createdMillis, updatedMillis))
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("leads").document(lead.id)
    try {
      docRef.update(FirestorePayloadMapper.leadUpdatePayload(lead)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.leadCreatePayload(lead, uid)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  suspend fun deleteLead(leadId: String): Result<Unit> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      checkNotNull(localDao).deleteLead(uid, leadId)
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("leads").document(leadId)
    try {
      docRef.delete().await()
      runCatching { localDao?.deleteLead(uid, leadId) }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, docRef.path)
      throw e
    }
  }

  // --- CUSTOMERS CRUD ---

  suspend fun addCustomer(customer: Customer): Result<String> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val id = customer.id.ifBlank { UUID.randomUUID().toString() }
      val now = System.currentTimeMillis()
      dao.upsertCustomer(customer.toEntity(id, uid, now, now))
      return@runCatching id
    }
    val firestore = checkNotNull(db)
    val col = firestore.collection("users").document(uid).collection("customers")
    val docRef = if (customer.id.isNotBlank()) {
      col.document(CloudSyncMigrator.sanitizeDocId(customer.id, "cust"))
    } else {
      col.document()
    }
    val payload = FirestorePayloadMapper.customerCreatePayload(customer, uid)
    try {
      docRef.set(payload).await()
      docRef.id
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, docRef.path)
      throw e
    }
  }

  suspend fun updateCustomer(customer: Customer): Result<Unit> = runCatching {
    val uid = requireUserId()
    require(customer.id.isNotBlank()) { "Customer ID must not be blank" }
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val createdMillis = customer.createdAt?.toDate()?.time ?: System.currentTimeMillis()
      val updatedMillis = System.currentTimeMillis()
      dao.upsertCustomer(customer.toEntity(customer.id, uid, createdMillis, updatedMillis))
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("customers").document(customer.id)
    try {
      docRef.update(FirestorePayloadMapper.customerUpdatePayload(customer)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.customerCreatePayload(customer, uid)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  suspend fun deleteCustomer(customerId: String): Result<Unit> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      checkNotNull(localDao).deleteCustomer(uid, customerId)
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("customers").document(customerId)
    try {
      docRef.delete().await()
      runCatching { localDao?.deleteCustomer(uid, customerId) }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, docRef.path)
      throw e
    }
  }

  // --- STANDALONE PAYMENTS CRUD ---

  suspend fun addPayment(payment: PaymentRecord): Result<String> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val id = payment.id.ifBlank { UUID.randomUUID().toString() }
      val now = System.currentTimeMillis()
      dao.upsertPayment(payment.toEntity(id, uid, now, now))
      return@runCatching id
    }
    val firestore = checkNotNull(db)
    val col = firestore.collection("users").document(uid).collection("payments")
    val docRef = if (payment.id.isNotBlank()) {
      col.document(CloudSyncMigrator.sanitizeDocId(payment.id, "pay"))
    } else {
      col.document()
    }
    val payload = FirestorePayloadMapper.paymentCreatePayload(payment, uid)
    try {
      docRef.set(payload).await()
      docRef.id
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.CREATE, docRef.path)
      throw e
    }
  }

  suspend fun updatePayment(payment: PaymentRecord): Result<Unit> = runCatching {
    val uid = requireUserId()
    require(payment.id.isNotBlank()) { "Payment ID must not be blank" }
    if (!isCloudMode) {
      val dao = checkNotNull(localDao)
      val createdMillis = payment.createdAt?.toDate()?.time ?: System.currentTimeMillis()
      val updatedMillis = System.currentTimeMillis()
      dao.upsertPayment(payment.toEntity(payment.id, uid, createdMillis, updatedMillis))
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("payments").document(payment.id)
    try {
      docRef.update(FirestorePayloadMapper.paymentUpdatePayload(payment)).await()
    } catch (e: FirebaseFirestoreException) {
      if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
        docRef.set(FirestorePayloadMapper.paymentCreatePayload(payment, uid)).await()
      } else {
        handleFirestoreError(e, OperationType.UPDATE, docRef.path)
        throw e
      }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.UPDATE, docRef.path)
      throw e
    }
  }

  suspend fun deletePayment(paymentId: String): Result<Unit> = runCatching {
    val uid = requireUserId()
    if (!isCloudMode) {
      checkNotNull(localDao).deletePayment(uid, paymentId)
      return@runCatching
    }
    val firestore = checkNotNull(db)
    val docRef = firestore.collection("users").document(uid).collection("payments").document(paymentId)
    try {
      docRef.delete().await()
      runCatching { localDao?.deletePayment(uid, paymentId) }
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleFirestoreError(e, OperationType.DELETE, docRef.path)
      throw e
    }
  }

  // --- SAFE LOCAL ANDROID (ROOM) TO CLOUD FIRESTORE MIGRATION ---

  suspend fun migrateLocalRoomDataToCloud(
    context: Context,
    cloudUid: String,
    userEmail: String,
  ): Result<Int> = withContext(Dispatchers.IO) {
    runCatching {
      if (!isCloudMode) return@runCatching 0
      val firestore = db ?: return@runCatching 0
      val dao = localDao ?: return@runCatching 0
      val userDoc = firestore.collection("users").document(cloudUid)
      val nowMs = System.currentTimeMillis()
      var uploaded = 0

      // 1. Bookings
      val localBookings = dao.getAllBookingsOnce().map { it.toDomain() }
      if (localBookings.isNotEmpty()) {
        val cloudBookings = userDoc.collection("bookings").get().await()
          .toObjects(Booking::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val plan = CloudSyncMigrator.planSafeMigration(
          localRecords = localBookings,
          cloudRecords = cloudBookings,
          idPrefix = "bk",
          idSelector = { it.id },
          fingerprintSelector = { CloudSyncMigrator.bookingFingerprint(it) },
          isDefaultOrBlank = { isSeededOrDefaultBooking(it) }
        )
        for ((docId, b) in plan) {
          userDoc.collection("bookings").document(docId)
            .set(FirestorePayloadMapper.bookingCreatePayload(b, cloudUid, nowMs)).await()
          uploaded++
        }
      }

      // 2. Customers
      val localCustomers = dao.getAllCustomersOnce().map { it.toDomain() }
      if (localCustomers.isNotEmpty()) {
        val cloudCustomers = userDoc.collection("customers").get().await()
          .toObjects(Customer::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val plan = CloudSyncMigrator.planSafeMigration(
          localRecords = localCustomers,
          cloudRecords = cloudCustomers,
          idPrefix = "cust",
          idSelector = { it.id },
          fingerprintSelector = { CloudSyncMigrator.customerFingerprint(it) },
          isDefaultOrBlank = { isSeededOrDefaultCustomer(it) }
        )
        for ((docId, c) in plan) {
          userDoc.collection("customers").document(docId)
            .set(FirestorePayloadMapper.customerCreatePayload(c, cloudUid, nowMs)).await()
          uploaded++
        }
      }

      // 3. Drivers
      val localDrivers = dao.getAllDriversOnce().map { it.toDomain() }
      if (localDrivers.isNotEmpty()) {
        val cloudDrivers = userDoc.collection("drivers").get().await()
          .toObjects(Driver::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val plan = CloudSyncMigrator.planSafeMigration(
          localRecords = localDrivers,
          cloudRecords = cloudDrivers,
          idPrefix = "drv",
          idSelector = { it.id },
          fingerprintSelector = { CloudSyncMigrator.driverFingerprint(it) },
          isDefaultOrBlank = { isSeededOrDefaultDriver(it) }
        )
        for ((docId, d) in plan) {
          userDoc.collection("drivers").document(docId)
            .set(FirestorePayloadMapper.driverCreatePayload(d, cloudUid, nowMs)).await()
          uploaded++
        }
      }

      // 4. Vehicles
      val localVehicles = dao.getAllVehiclesOnce().map { it.toDomain() }
      if (localVehicles.isNotEmpty()) {
        val cloudVehicles = userDoc.collection("vehicles").get().await()
          .toObjects(Vehicle::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val plan = CloudSyncMigrator.planSafeMigration(
          localRecords = localVehicles,
          cloudRecords = cloudVehicles,
          idPrefix = "veh",
          idSelector = { it.id },
          fingerprintSelector = { CloudSyncMigrator.vehicleFingerprint(it) },
          isDefaultOrBlank = { isSeededOrDefaultVehicle(it) }
        )
        for ((docId, v) in plan) {
          userDoc.collection("vehicles").document(docId)
            .set(FirestorePayloadMapper.vehicleCreatePayload(v, cloudUid, nowMs)).await()
          uploaded++
        }
      }

      // 5. Leads
      val localLeads = dao.getAllLeadsOnce().map { it.toDomain() }
      if (localLeads.isNotEmpty()) {
        val cloudLeads = userDoc.collection("leads").get().await()
          .toObjects(Lead::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val plan = CloudSyncMigrator.planSafeMigration(
          localRecords = localLeads,
          cloudRecords = cloudLeads,
          idPrefix = "lead",
          idSelector = { it.id },
          fingerprintSelector = { CloudSyncMigrator.leadFingerprint(it) },
          isDefaultOrBlank = { isSeededOrDefaultLead(it) }
        )
        for ((docId, l) in plan) {
          userDoc.collection("leads").document(docId)
            .set(FirestorePayloadMapper.leadCreatePayload(l, cloudUid, nowMs)).await()
          uploaded++
        }
      }

      // 6. Payments
      val localPayments = dao.getAllPaymentsOnce().map { it.toDomain() }
      if (localPayments.isNotEmpty()) {
        val cloudPayments = userDoc.collection("payments").get().await()
          .toObjects(PaymentRecord::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
        val plan = CloudSyncMigrator.planSafeMigration(
          localRecords = localPayments,
          cloudRecords = cloudPayments,
          idPrefix = "pay",
          idSelector = { it.id },
          fingerprintSelector = { CloudSyncMigrator.paymentFingerprint(it) },
          isDefaultOrBlank = { it.amount <= 0L && it.paidTo.isBlank() }
        )
        for ((docId, p) in plan) {
          userDoc.collection("payments").document(docId)
            .set(FirestorePayloadMapper.paymentCreatePayload(p, cloudUid, nowMs)).await()
          uploaded++
        }
      }

      // 7. Workspace Profile (Company Registration, Settings, Subscription)
      val candidateUserIds = buildList {
        add(cloudUid)
        if (userEmail.contains("@")) {
          add(EmailAuthStore.userIdForEmail(userEmail))
        }
      }.distinct()

      val localSettings = candidateUserIds
        .map { UserAccountsStore.getSavedAgencySettings(context, it) }
        .firstOrNull { it.agencyName.isNotBlank() || it.agencyGstin.isNotBlank() }
      val localReg = candidateUserIds
        .firstNotNullOfOrNull { SubscriptionStore.getCompanyRegistration(context, it) }
      val localSub = candidateUserIds
        .mapNotNull { SubscriptionStore.getStatus(context, it) }
        .maxByOrNull { it.expiresAtMillis }

      val hasLocalProfile = localReg != null || localSettings != null || localSub != null
      if (hasLocalProfile) {
        val profileRef = userDoc.collection("workspace").document("profile")
        val existingSnap = profileRef.get().await()
        val existingCloud = if (existingSnap.exists()) {
          existingSnap.toObject(WorkspaceProfile::class.java)
        } else null

        val localExp = localSub?.expiresAtMillis ?: 0L
        val cloudExp = existingCloud?.subExpiresAtMillis ?: 0L
        val shouldPushProfile = existingCloud == null ||
          (existingCloud.companyName.isBlank() && !localReg?.companyName.isNullOrBlank()) ||
          (existingCloud.agencyName.isBlank() && !localSettings?.agencyName.isNullOrBlank()) ||
          (localExp > cloudExp && localExp > nowMs)

        if (shouldPushProfile) {
          val merged = WorkspaceProfile(
            userId = cloudUid,
            agencyName = existingCloud?.agencyName?.ifBlank { null }
              ?: localSettings?.agencyName?.ifBlank { null }
              ?: localReg?.companyName.orEmpty(),
            agencyGstin = existingCloud?.agencyGstin?.ifBlank { null }
              ?: localSettings?.agencyGstin?.ifBlank { null }
              ?: localReg?.gstin.orEmpty(),
            defaultGstPercent = (existingCloud?.defaultGstPercent?.takeIf { it > 0L }
              ?: localSettings?.defaultGstPercent?.toLong()
              ?: localReg?.defaultGstPercent?.toLong()
              ?: 5L).coerceIn(0L, 28L),
            companyName = existingCloud?.companyName?.ifBlank { null } ?: localReg?.companyName.orEmpty(),
            businessType = existingCloud?.businessType?.ifBlank { null } ?: localReg?.businessType.orEmpty().ifBlank { "Tours & Travels" },
            fleetSize = existingCloud?.fleetSize?.ifBlank { null } ?: localReg?.fleetSize.orEmpty(),
            website = existingCloud?.website?.ifBlank { null } ?: localReg?.website.orEmpty(),
            ownerName = existingCloud?.ownerName?.ifBlank { null } ?: localReg?.ownerName.orEmpty(),
            ownerDesignation = existingCloud?.ownerDesignation?.ifBlank { null } ?: localReg?.ownerDesignation.orEmpty().ifBlank { "Proprietor" },
            ownerPhone = existingCloud?.ownerPhone?.ifBlank { null } ?: localReg?.ownerPhone.orEmpty(),
            companyAddress = existingCloud?.companyAddress?.ifBlank { null } ?: localReg?.companyAddress.orEmpty(),
            city = existingCloud?.city?.ifBlank { null } ?: localReg?.city.orEmpty(),
            state = existingCloud?.state?.ifBlank { null } ?: localReg?.state.orEmpty(),
            pincode = existingCloud?.pincode?.ifBlank { null } ?: localReg?.pincode.orEmpty(),
            cityState = existingCloud?.cityState?.ifBlank { null } ?: localReg?.formattedCityState().orEmpty(),
            mobileNumber = existingCloud?.mobileNumber?.ifBlank { null } ?: localReg?.mobileNumber.orEmpty(),
            alternatePhone = existingCloud?.alternatePhone?.ifBlank { null } ?: localReg?.alternatePhone.orEmpty(),
            businessEmail = existingCloud?.businessEmail?.ifBlank { null } ?: localReg?.businessEmail.orEmpty(),
            whatsappNumber = existingCloud?.whatsappNumber?.ifBlank { null } ?: localReg?.whatsappNumber.orEmpty(),
            panNumber = existingCloud?.panNumber?.ifBlank { null } ?: localReg?.panNumber.orEmpty(),
            invoicePrefix = existingCloud?.invoicePrefix?.ifBlank { null } ?: localReg?.invoicePrefix.orEmpty().ifBlank { "INV" },
            paymentMethod = existingCloud?.paymentMethod?.ifBlank { null } ?: localReg?.paymentMethod.orEmpty().ifBlank { "UPI" },
            selectedPlanId = existingCloud?.selectedPlanId?.ifBlank { null } ?: localReg?.selectedPlanId.orEmpty().ifBlank { "MONTHLY_99" },
            registeredAtMillis = maxOf(existingCloud?.registeredAtMillis ?: 0L, localReg?.registeredAtMillis ?: 0L),
            subPlanId = if (localExp > cloudExp) localSub?.planId.orEmpty() else existingCloud?.subPlanId.orEmpty(),
            subPlanName = if (localExp > cloudExp) localSub?.planName.orEmpty() else existingCloud?.subPlanName.orEmpty(),
            subPriceInr = if (localExp > cloudExp) (localSub?.priceInr ?: 0).toLong() else existingCloud?.subPriceInr ?: 0L,
            subIsTrial = if (localExp > cloudExp) localSub?.isTrial == true else existingCloud?.subIsTrial == true,
            subCouponCode = if (localExp > cloudExp) localSub?.couponCode.orEmpty() else existingCloud?.subCouponCode.orEmpty(),
            subActivatedAtMillis = if (localExp > cloudExp) (localSub?.activatedAtMillis ?: 0L) else existingCloud?.subActivatedAtMillis ?: 0L,
            subExpiresAtMillis = maxOf(cloudExp, localExp),
            version = existingCloud?.version ?: 1L,
            clientUpdatedAtMs = nowMs,
          )
          saveWorkspaceProfile(merged)
        }
      }

      if (uploaded > 0) {
        _syncStatus.value = _syncStatus.value.copy(migratedCount = _syncStatus.value.migratedCount + uploaded)
      }
      uploaded
    }
  }

  suspend fun ensureDefaultDriversSeeded(): Result<Unit> = Result.success(Unit)

  suspend fun loadLiveDemoData(todayDate: String): Result<Unit> = Result.success(Unit)

  fun isSeededOrDefaultDriver(d: Driver): Boolean {
    val name = d.name.trim()
    val lic = d.licenseNumber.trim()
    val phone = d.phone.trim()
    val veh = d.assignedVehicle.trim()
    if (name.isBlank() && phone.isBlank() && lic.isBlank()) return true
    if (name in DEFAULT_DRIVER_NAMES) return true
    if (lic in DEFAULT_DRIVER_LICENSES) return true
    if (phone in DEFAULT_DRIVER_PHONES) return true
    if (veh in DEFAULT_DRIVER_VEHICLES) return true
    return false
  }

  fun isSeededOrDefaultCustomer(c: Customer): Boolean {
    val name = c.name.trim()
    val phone = c.phone.trim()
    val email = c.email.trim()
    val gstin = c.gstin.trim()
    if (name.isBlank() && phone.isBlank()) return true
    if (name in DEFAULT_CUSTOMER_NAMES) return true
    if (email in DEFAULT_CUSTOMER_EMAILS) return true
    if (gstin in DEFAULT_CUSTOMER_GSTINS) return true
    if (phone in DEFAULT_CUSTOMER_PHONES) return true
    return false
  }

  fun isSeededOrDefaultVehicle(v: Vehicle): Boolean {
    val reg = v.registrationNumber.trim()
    val mod = v.modelName.trim()
    if (reg.isBlank() && mod.isBlank()) return true
    if (reg in DEFAULT_VEHICLE_REGS) return true
    if (mod in DEFAULT_VEHICLE_MODELS) return true
    return false
  }

  fun isSeededOrDefaultLead(l: Lead): Boolean {
    val name = l.clientName.trim()
    val phone = l.clientPhone.trim()
    if (name.isBlank() && phone.isBlank()) return true
    if (name in DEFAULT_LEAD_NAMES) return true
    if (phone in DEFAULT_LEAD_PHONES) return true
    return false
  }

  fun isSeededOrDefaultBooking(b: Booking): Boolean {
    val cust = b.customerName.trim()
    val veh = b.vehicleNumber.trim()
    val drv = b.driverName.trim()
    val phone = b.customerPhone.trim()
    if (cust.isBlank() && b.companyName.isBlank() && b.pickupLocation.isBlank()) return true
    if (cust in DEFAULT_CUSTOMER_NAMES) return true
    if (veh in DEFAULT_VEHICLE_REGS) return true
    if (drv in DEFAULT_DRIVER_NAMES) return true
    if (phone in DEFAULT_CUSTOMER_PHONES) return true
    return false
  }

  /**
   * Disabled automatic purge to guarantee zero accidental deletion of real
   * user bookings, customers, drivers, vehicles, or leads across APK updates.
   */
  suspend fun purgeLegacyDefaultData(userId: String = requireUserId()) {
    Log.d(TAG, "Skipping automatic purgeLegacyDefaultData for $userId to preserve all existing records")
    return
  }

  private suspend fun unusedLegacyPurge(userId: String) {
    runCatching {
      if (!isCloudMode) {
        val dao = localDao ?: return@runCatching
        dao.observeDrivers(userId).first()
          .map { it.toDomain() }
          .filter { isSeededOrDefaultDriver(it) }
          .forEach { dao.deleteDriver(userId, it.id) }
        dao.observeCustomers(userId).first()
          .map { it.toDomain() }
          .filter { isSeededOrDefaultCustomer(it) }
          .forEach { dao.deleteCustomer(userId, it.id) }
        dao.observeVehicles(userId).first()
          .map { it.toDomain() }
          .filter { isSeededOrDefaultVehicle(it) }
          .forEach { dao.deleteVehicle(userId, it.id) }
        dao.observeLeads(userId).first()
          .map { it.toDomain() }
          .filter { isSeededOrDefaultLead(it) }
          .forEach { dao.deleteLead(userId, it.id) }
        dao.observeBookings(userId).first()
          .map { it.toDomain() }
          .filter { isSeededOrDefaultBooking(it) }
          .forEach { dao.deleteBooking(userId, it.id) }
        return@runCatching
      }

      val firestore = checkNotNull(db)
      val userDoc = firestore.collection("users").document(userId)

      val driversSnap = userDoc.collection("drivers").get().await()
      for (doc in driversSnap.documents) {
        val d = doc.toObject(Driver::class.java)
        if (d != null && isSeededOrDefaultDriver(d)) {
          doc.reference.delete().await()
        }
      }

      val customersSnap = userDoc.collection("customers").get().await()
      for (doc in customersSnap.documents) {
        val c = doc.toObject(Customer::class.java)
        if (c != null && isSeededOrDefaultCustomer(c)) {
          doc.reference.delete().await()
        }
      }

      val vehiclesSnap = userDoc.collection("vehicles").get().await()
      for (doc in vehiclesSnap.documents) {
        val v = doc.toObject(Vehicle::class.java)
        if (v != null && isSeededOrDefaultVehicle(v)) {
          doc.reference.delete().await()
        }
      }

      val leadsSnap = userDoc.collection("leads").get().await()
      for (doc in leadsSnap.documents) {
        val l = doc.toObject(Lead::class.java)
        if (l != null && isSeededOrDefaultLead(l)) {
          doc.reference.delete().await()
        }
      }

      val bookingsSnap = userDoc.collection("bookings").get().await()
      for (doc in bookingsSnap.documents) {
        val b = doc.toObject(Booking::class.java)
        if (b != null && isSeededOrDefaultBooking(b)) {
          doc.reference.delete().await()
        }
      }
    }
  }

  companion object {
    private const val TAG = "CrmRepository"

    private fun safeLocalDao(context: Context): CrmDao? =
      runCatching { CrmDatabase.getInstance(context).crmDao() }.getOrNull()

    private fun configurePersistentFirestore(context: Context): FirebaseFirestore {
      val dbId = context.applicationContext.getString(R.string.firestore_database_id)
      val firestore = FirebaseFirestore.getInstance(dbId)
      runCatching {
        firestore.firestoreSettings = firestoreSettings {
          setLocalCacheSettings(persistentCacheSettings {})
        }
      }
      return firestore
    }

    private val DEFAULT_DRIVER_NAMES = setOf(
      "Ramesh Kumar",
      "Suresh Gowda",
      "Mohammed Irfan",
      "Venkatesh Rao",
      "New Fleet Driver",
      "Manjunath Naik"
    )
    private val DEFAULT_DRIVER_LICENSES = setOf(
      "KA01-2016-0089123",
      "KA05-2018-0041290",
      "KA03-2019-0076511",
      "KA04-2015-0011842",
      "KA01-2021-0098123",
      "KA01-2020-0054120"
    )
    private val DEFAULT_DRIVER_PHONES = setOf(
      "+91 98450 11223",
      "+91 99001 44556",
      "+91 97312 77889",
      "+91 94480 33991",
      "+91 98450 12345",
      "+91 98450 55667"
    )
    private val DEFAULT_DRIVER_VEHICLES = setOf(
      "Toyota Innova Crysta (KA-01-MG-4590)",
      "Maruti Swift Dzire (KA-05-AB-2104)",
      "Hyundai Creta (KA-03-NC-8812)",
      "Force Urbania 17S (KA-04-TR-9901)",
      "Toyota Innova (KA-01-AB-1001)"
    )

    private val DEFAULT_CUSTOMER_NAMES = setOf(
      "Vikram Malhotra",
      "Ananya Deshmukh",
      "Karthik Subramanian",
      "Apex Global Tech Retreat",
      "Rohan Kulkarni",
      "Walk-in Corporate Client",
      "Walk-in Customer",
      "Rajesh Sharma"
    )
    private val DEFAULT_CUSTOMER_EMAILS = setOf(
      "vikram@infosys-travel.in",
      "ananya@horizonpharma.co.in",
      "karthik.s@gmail.com",
      "customer@fleetcrm.in"
    )
    private val DEFAULT_CUSTOMER_GSTINS = setOf(
      "29AABCA8912K1Z5",
      "27AAACH4412P1Z2",
      "UNREGISTERED-B2C",
      "UNREGISTERED"
    )
    private val DEFAULT_CUSTOMER_PHONES = setOf(
      "+91 98201 12244",
      "+91 97654 32109",
      "+91 94441 88776",
      "+91 98442 66771",
      "+91 98450 00000",
      "+91 98201 00000",
      "+91 98450 11223"
    )

    private val DEFAULT_VEHICLE_REGS = setOf(
      "KA-05-AB-2104",
      "KA-03-NC-8812",
      "KA-01-MG-4590",
      "KA-04-TR-9901",
      "KA-01-FL-2026",
      "KA-01-AB-7788"
    )
    private val DEFAULT_VEHICLE_MODELS = setOf(
      "Maruti Suzuki Dzire ZXI",
      "Hyundai Creta SX Diesel",
      "Toyota Innova Crysta 2.4Z",
      "Force Tempo Traveller 17-Seater",
      "Toyota Innova Hycross",
      "Toyota Innova Hycross ZX"
    )

    private val DEFAULT_LEAD_NAMES = setOf(
      "Deepak Joshi",
      "Meera Krishnan",
      "Siddharth Verma",
      "Prospective Traveler",
      "Arjun Reddy",
      "Website Visitor"
    )
    private val DEFAULT_LEAD_PHONES = setOf(
      "+91 98801 55443",
      "+91 99160 22334",
      "+91 96112 88990",
      "+91 99000 11223",
      "+91 99801 22334",
      "+91 98450 99001"
    )
  }
}
