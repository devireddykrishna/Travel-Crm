package com.example.data

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.util.Log
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.example.R
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential.Companion.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
import com.google.firebase.Firebase
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseAuthException
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.ListenerRegistration
import com.google.firebase.firestore.MetadataChanges
import com.google.firebase.firestore.Source
import com.google.firebase.firestore.firestoreSettings
import com.google.firebase.firestore.persistentCacheSettings
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.lang.ref.WeakReference

/**
 * Bridges the embedded Android WebView (https://fleetcrm.travel/) directly to the
 * native Android Firebase Auth + Cloud Firestore SDKs.
 *
 * Guarantees:
 * - Always uses android/app/google-services.json + R.string.firestore_database_id
 *   (the single permanent production Firestore database across all APK updates & reinstalls).
 * - Uses native Android Credential Manager for Google Sign-In (never blocked WebView popups).
 * - Supports Firebase Email/Password Auth so email logins also persist permanently in Firestore.
 * - Never clears, resets, or creates a new database/collection on APK update or startup.
 */
class NativeCloudBridge(
  private val context: Context,
  webView: WebView,
) {
  private val webViewRef = WeakReference(webView)
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
  private val auth: FirebaseAuth = Firebase.auth
  private val credentialManager: CredentialManager = CredentialManager.create(context)
  private val firestoreDatabaseId: String = runCatching {
    context.applicationContext.getString(R.string.firestore_database_id).trim()
  }.getOrDefault("")
  private val db: FirebaseFirestore? = runCatching {
    require(firestoreDatabaseId.isNotBlank()) { "Missing firestore_database_id resource" }
    FirebaseFirestore.getInstance(firestoreDatabaseId).also { instance ->
      runCatching {
        instance.firestoreSettings = firestoreSettings {
          setLocalCacheSettings(persistentCacheSettings {})
        }
      }
    }
  }.onFailure { err ->
    Log.e(TAG, "Failed to initialize persistent Firestore for dbId=$firestoreDatabaseId", err)
  }.getOrNull()

  private var authListener: FirebaseAuth.AuthStateListener? = null
  private val listeners = mutableListOf<ListenerRegistration>()
  private var activeSyncUid: String = ""

  init {
    authListener = FirebaseAuth.AuthStateListener { firebaseAuth ->
      emitEvent("authState", JSONObject().apply {
        put("user", userToJson(firebaseAuth.currentUser) ?: JSONObject.NULL)
      })
    }.also { auth.addAuthStateListener(it) }
  }

  @JavascriptInterface
  fun isAvailable(): Boolean = db != null && firestoreDatabaseId.isNotBlank()

  @JavascriptInterface
  fun getDatabaseId(): String = firestoreDatabaseId

  @JavascriptInterface
  fun getCurrentUserJson(): String = userToJson(auth.currentUser)?.toString() ?: ""

  @JavascriptInterface
  fun signInWithGoogle(requestId: String) {
    val clientId = runCatching { context.getString(R.string.default_web_client_id) }.getOrNull()
    if (clientId.isNullOrBlank()) {
      resolveRequest(
        requestId,
        ok = false,
        errorCode = "config/missing-web-client-id",
        errorMessage = "Google Sign-In configuration missing (default_web_client_id)."
      )
      return
    }
    scope.launch(Dispatchers.Main) {
      try {
        val option = GetSignInWithGoogleOption.Builder(serverClientId = clientId).build()
        val req = GetCredentialRequest.Builder().addCredentialOption(option).build()
        val activityContext = findActivity(context) ?: context
        val cred = credentialManager.getCredential(activityContext, req).credential
        if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
          val idToken = GoogleIdTokenCredential.createFrom(cred.data).idToken
          val authResult = withContext(Dispatchers.IO) {
            auth.signInWithCredential(GoogleAuthProvider.getCredential(idToken, null)).await()
          }
          resolveRequest(
            requestId,
            ok = true,
            data = JSONObject().put("user", userToJson(authResult.user) ?: JSONObject.NULL)
          )
        } else {
          resolveRequest(
            requestId,
            ok = false,
            errorCode = "auth/invalid-credential",
            errorMessage = "Unexpected credential type returned by Google Sign-In."
          )
        }
      } catch (e: GetCredentialCancellationException) {
        resolveRequest(
          requestId,
          ok = false,
          errorCode = "auth/popup-closed-by-user",
          errorMessage = "Google Sign-In was cancelled before completing."
        )
      } catch (e: Exception) {
        Log.e(TAG, "Native Google Sign-In failed", e)
        resolveRequest(
          requestId,
          ok = false,
          errorCode = mapAuthErrorCode(e),
          errorMessage = e.localizedMessage ?: "Google Sign-In failed. Please try again."
        )
      }
    }
  }

  @JavascriptInterface
  fun signInWithEmail(requestId: String, email: String, password: String) {
    scope.launch {
      try {
        val result = auth.signInWithEmailAndPassword(email.trim(), password).await()
        resolveRequest(
          requestId,
          ok = true,
          data = JSONObject().put("user", userToJson(result.user) ?: JSONObject.NULL)
        )
      } catch (e: Exception) {
        Log.w(TAG, "Native email sign-in failed: ${e.message}")
        resolveRequest(
          requestId,
          ok = false,
          errorCode = mapAuthErrorCode(e),
          errorMessage = e.localizedMessage ?: "Email sign-in failed."
        )
      }
    }
  }

  @JavascriptInterface
  fun registerWithEmail(requestId: String, email: String, password: String) {
    scope.launch {
      try {
        val result = auth.createUserWithEmailAndPassword(email.trim(), password).await()
        resolveRequest(
          requestId,
          ok = true,
          data = JSONObject().put("user", userToJson(result.user) ?: JSONObject.NULL)
        )
      } catch (e: Exception) {
        Log.w(TAG, "Native email registration failed: ${e.message}")
        resolveRequest(
          requestId,
          ok = false,
          errorCode = mapAuthErrorCode(e),
          errorMessage = e.localizedMessage ?: "Account creation failed."
        )
      }
    }
  }

  @JavascriptInterface
  fun sendPasswordReset(requestId: String, email: String) {
    scope.launch {
      try {
        auth.sendPasswordResetEmail(email.trim()).await()
        resolveRequest(requestId, ok = true, data = JSONObject().put("sent", true))
      } catch (e: Exception) {
        resolveRequest(
          requestId,
          ok = false,
          errorCode = mapAuthErrorCode(e),
          errorMessage = e.localizedMessage ?: "Could not send password reset email."
        )
      }
    }
  }

  @JavascriptInterface
  fun signOut(requestId: String) {
    scope.launch {
      withContext(NonCancellable) {
        stopListeners()
        runCatching { credentialManager.clearCredentialState(ClearCredentialStateRequest()) }
        runCatching { auth.signOut() }
      }
      resolveRequest(requestId, ok = true, data = JSONObject().put("signedOut", true))
    }
  }

  @JavascriptInterface
  fun startSync(uid: String) {
    val firestore = db ?: return
    val targetUid = uid.trim()
    val currentUid = auth.currentUser?.uid.orEmpty()
    if (targetUid.isBlank() || currentUid != targetUid) {
      emitEvent("syncError", JSONObject().apply {
        put("collection", "*")
        put("code", "auth/mismatch")
        put("message", "Authenticated Firebase user does not match requested sync account.")
      })
      return
    }
    if (activeSyncUid == targetUid && listeners.isNotEmpty()) return

    stopListeners()
    activeSyncUid = targetUid
    val userDoc = firestore.collection("users").document(targetUid)

    for (colName in COLLECTIONS) {
      val reg = userDoc.collection(colName).addSnapshotListener(MetadataChanges.INCLUDE) { snap, err ->
        if (err != null) {
          emitEvent("syncError", JSONObject().apply {
            put("collection", colName)
            put("code", err.code.name)
            put("message", err.message ?: "Sync error on $colName")
          })
          return@addSnapshotListener
        }
        if (snap == null) return@addSnapshotListener
        val docsJson = JSONArray()
        for (doc in snap.documents) {
          docsJson.put(JSONObject().apply {
            put("id", doc.id)
            put("data", snapshotDataToJson(doc))
          })
        }
        emitEvent("collectionSnapshot", JSONObject().apply {
          put("collection", colName)
          put("uid", targetUid)
          put("fromCache", snap.metadata.isFromCache)
          put("hasPendingWrites", snap.metadata.hasPendingWrites())
          put("docs", docsJson)
        })
      }
      listeners.add(reg)
    }

    val profileReg = userDoc.collection("workspace").document("profile")
      .addSnapshotListener(MetadataChanges.INCLUDE) { docSnap, err ->
        if (err != null) {
          emitEvent("syncError", JSONObject().apply {
            put("collection", "workspace/profile")
            put("code", err.code.name)
            put("message", err.message ?: "Workspace profile sync error")
          })
          return@addSnapshotListener
        }
        if (docSnap == null) return@addSnapshotListener
        emitEvent("profileSnapshot", JSONObject().apply {
          put("uid", targetUid)
          put("exists", docSnap.exists())
          put("fromCache", docSnap.metadata.isFromCache)
          put("hasPendingWrites", docSnap.metadata.hasPendingWrites())
          put("data", if (docSnap.exists()) snapshotDataToJson(docSnap) else JSONObject.NULL)
        })
      }
    listeners.add(profileReg)
  }

  @JavascriptInterface
  fun stopSync() {
    stopListeners()
  }

  @JavascriptInterface
  fun getCollection(requestId: String, colName: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    if (firestore == null || uid.isBlank() || colName !in COLLECTIONS) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-state", errorMessage = "Cloud sync unavailable or invalid collection.")
      return
    }
    scope.launch {
      try {
        val colRef = firestore.collection("users").document(uid).collection(colName)
        val snap = try {
          colRef.get(Source.SERVER).await()
        } catch (_: Exception) {
          colRef.get(Source.DEFAULT).await()
        }
        val docsJson = JSONArray()
        for (doc in snap.documents) {
          docsJson.put(JSONObject().apply {
            put("id", doc.id)
            put("data", snapshotDataToJson(doc))
          })
        }
        resolveRequest(
          requestId,
          ok = true,
          data = JSONObject().apply {
            put("fromCache", snap.metadata.isFromCache)
            put("docs", docsJson)
          }
        )
      } catch (e: Exception) {
        resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e), errorMessage = e.localizedMessage ?: "Failed to read $colName")
      }
    }
  }

  @JavascriptInterface
  fun getProfile(requestId: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    if (firestore == null || uid.isBlank()) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-state", errorMessage = "Cloud sync unavailable.")
      return
    }
    scope.launch {
      try {
        val docRef = firestore.collection("users").document(uid).collection("workspace").document("profile")
        val docSnap = try {
          docRef.get(Source.SERVER).await()
        } catch (_: Exception) {
          docRef.get(Source.DEFAULT).await()
        }
        resolveRequest(
          requestId,
          ok = true,
          data = JSONObject().apply {
            put("exists", docSnap.exists())
            put("fromCache", docSnap.metadata.isFromCache)
            put("data", if (docSnap.exists()) snapshotDataToJson(docSnap) else JSONObject.NULL)
          }
        )
      } catch (e: Exception) {
        resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e), errorMessage = e.localizedMessage ?: "Failed to read profile")
      }
    }
  }

  @JavascriptInterface
  fun setDocument(requestId: String, colName: String, docId: String, payloadJson: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    val safeId = sanitizeDocId(docId)
    if (firestore == null || uid.isBlank() || colName !in COLLECTIONS || safeId.isBlank()) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-argument", errorMessage = "Invalid cloud write request.")
      return
    }
    scope.launch {
      try {
        val map = jsonToFirestoreMap(JSONObject(payloadJson), isCreate = true, uid = uid)
        firestore.collection("users").document(uid).collection(colName).document(safeId).set(map).await()
        resolveRequest(requestId, ok = true, data = JSONObject().put("id", safeId))
      } catch (e: Exception) {
        Log.e(TAG, "setDocument failed for $colName/$safeId", e)
        resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e), errorMessage = e.localizedMessage ?: "Cloud save failed.")
      }
    }
  }

  @JavascriptInterface
  fun updateDocument(requestId: String, colName: String, docId: String, payloadJson: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    val safeId = sanitizeDocId(docId)
    if (firestore == null || uid.isBlank() || colName !in COLLECTIONS || safeId.isBlank()) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-argument", errorMessage = "Invalid cloud update request.")
      return
    }
    scope.launch {
      val docRef = firestore.collection("users").document(uid).collection(colName).document(safeId)
      try {
        val rawObj = JSONObject(payloadJson)
        val updateMap = jsonToFirestoreMap(rawObj, isCreate = false, uid = uid)
        try {
          docRef.update(updateMap).await()
        } catch (e: FirebaseFirestoreException) {
          if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
            val createMap = jsonToFirestoreMap(rawObj, isCreate = true, uid = uid)
            docRef.set(createMap).await()
          } else {
            throw e
          }
        }
        resolveRequest(requestId, ok = true, data = JSONObject().put("id", safeId))
      } catch (e: Exception) {
        Log.e(TAG, "updateDocument failed for $colName/$safeId", e)
        resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e), errorMessage = e.localizedMessage ?: "Cloud update failed.")
      }
    }
  }

  @JavascriptInterface
  fun deleteDocument(requestId: String, colName: String, docId: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    val safeId = sanitizeDocId(docId)
    if (firestore == null || uid.isBlank() || colName !in COLLECTIONS || safeId.isBlank()) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-argument", errorMessage = "Invalid cloud delete request.")
      return
    }
    scope.launch {
      try {
        firestore.collection("users").document(uid).collection(colName).document(safeId).delete().await()
        resolveRequest(requestId, ok = true, data = JSONObject().put("id", safeId))
      } catch (e: Exception) {
        Log.e(TAG, "deleteDocument failed for $colName/$safeId", e)
        resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e), errorMessage = e.localizedMessage ?: "Cloud delete failed.")
      }
    }
  }

  @JavascriptInterface
  fun setProfile(requestId: String, payloadJson: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    if (firestore == null || uid.isBlank()) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-state", errorMessage = "Cloud sync unavailable.")
      return
    }
    scope.launch {
      val profileRef = firestore.collection("users").document(uid).collection("workspace").document("profile")
      try {
        val rawObj = JSONObject(payloadJson)
        val createMap = jsonToFirestoreMap(rawObj, isCreate = true, uid = uid)
        profileRef.set(createMap).await()
        resolveRequest(requestId, ok = true, data = JSONObject().put("saved", true))
      } catch (e: Exception) {
        // Fallback to update if profile already exists
        try {
          val updMap = jsonToFirestoreMap(JSONObject(payloadJson), isCreate = false, uid = uid)
          profileRef.update(updMap).await()
          resolveRequest(requestId, ok = true, data = JSONObject().put("saved", true))
        } catch (e2: Exception) {
          Log.e(TAG, "setProfile failed", e2)
          resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e2), errorMessage = e2.localizedMessage ?: "Profile save failed.")
        }
      }
    }
  }

  @JavascriptInterface
  fun updateProfile(requestId: String, payloadJson: String) {
    val firestore = db
    val uid = auth.currentUser?.uid.orEmpty()
    if (firestore == null || uid.isBlank()) {
      resolveRequest(requestId, ok = false, errorCode = "invalid-state", errorMessage = "Cloud sync unavailable.")
      return
    }
    scope.launch {
      val profileRef = firestore.collection("users").document(uid).collection("workspace").document("profile")
      try {
        val rawObj = JSONObject(payloadJson)
        val updMap = jsonToFirestoreMap(rawObj, isCreate = false, uid = uid)
        try {
          profileRef.update(updMap).await()
        } catch (e: FirebaseFirestoreException) {
          if (e.code == FirebaseFirestoreException.Code.NOT_FOUND) {
            val createMap = jsonToFirestoreMap(rawObj, isCreate = true, uid = uid)
            profileRef.set(createMap).await()
          } else {
            throw e
          }
        }
        resolveRequest(requestId, ok = true, data = JSONObject().put("saved", true))
      } catch (e: Exception) {
        Log.e(TAG, "updateProfile failed", e)
        resolveRequest(requestId, ok = false, errorCode = mapFirestoreErrorCode(e), errorMessage = e.localizedMessage ?: "Profile update failed.")
      }
    }
  }

  fun dispose() {
    stopListeners()
    authListener?.let { listener -> runCatching { auth.removeAuthStateListener(listener) } }
    authListener = null
    scope.cancel()
  }

  private fun stopListeners() {
    for (reg in listeners) {
      runCatching { reg.remove() }
    }
    listeners.clear()
    activeSyncUid = ""
  }

  private fun userToJson(user: FirebaseUser?): JSONObject? {
    if (user == null) return null
    val primaryProvider = user.providerData.firstOrNull { it.providerId != "firebase" }?.providerId ?: "firebase"
    return JSONObject().apply {
      put("uid", user.uid)
      put("email", user.email ?: "")
      put("displayName", user.displayName ?: "")
      put("emailVerified", user.isEmailVerified)
      put("providerId", primaryProvider)
    }
  }

  private fun snapshotDataToJson(doc: DocumentSnapshot): JSONObject {
    val out = JSONObject()
    val data = doc.getData(DocumentSnapshot.ServerTimestampBehavior.ESTIMATE) ?: return out
    for ((key, value) in data) {
      out.put(key, convertValueForJson(value))
    }
    return out
  }

  private fun convertValueForJson(value: Any?): Any {
    return when (value) {
      null -> JSONObject.NULL
      is Timestamp -> value.toDate().time
      is Long, is Int, is Double, is Float, is Boolean, is String -> value
      is Map<*, *> -> JSONObject().apply {
        for ((k, v) in value) {
          if (k is String) put(k, convertValueForJson(v))
        }
      }
      is List<*> -> JSONArray().apply {
        for (item in value) put(convertValueForJson(item))
      }
      else -> value.toString()
    }
  }

  private fun jsonToFirestoreMap(obj: JSONObject, isCreate: Boolean, uid: String): MutableMap<String, Any> {
    val map = linkedMapOf<String, Any>()
    val keys = obj.keys()
    while (keys.hasNext()) {
      val key = keys.next()
      if (key == "id" || key == "createdAt" || key == "updatedAt") continue
      if (!isCreate && key == "userId") continue
      val raw = obj.opt(key)
      if (raw == null || raw === JSONObject.NULL) continue
      val normalized: Any = when (raw) {
        is Boolean -> raw
        is Int -> raw.toLong()
        is Long -> raw
        is Number -> raw.toLong()
        is String -> raw
        else -> raw.toString()
      }
      map[key] = normalized
    }
    if (isCreate) {
      map["userId"] = uid
      map["createdAt"] = FieldValue.serverTimestamp()
    }
    map["updatedAt"] = FieldValue.serverTimestamp()
    return map
  }

  private fun findActivity(ctx: Context): Activity? {
    var current: Context? = ctx
    while (current is ContextWrapper) {
      if (current is Activity) return current
      current = current.baseContext
    }
    return current as? Activity
  }

  private fun sanitizeDocId(raw: String): String {
    return raw.trim().replace(Regex("[^a-zA-Z0-9_\\-]"), "_").take(120)
  }

  private fun mapAuthErrorCode(err: Exception): String {
    val code = (err as? FirebaseAuthException)?.errorCode?.trim().orEmpty()
    return when {
      code.equals("ERROR_USER_NOT_FOUND", true) -> "auth/user-not-found"
      code.equals("ERROR_WRONG_PASSWORD", true) -> "auth/wrong-password"
      code.equals("ERROR_INVALID_CREDENTIAL", true) -> "auth/invalid-credential"
      code.equals("ERROR_EMAIL_ALREADY_IN_USE", true) -> "auth/email-already-in-use"
      code.equals("ERROR_OPERATION_NOT_ALLOWED", true) -> "auth/operation-not-allowed"
      code.equals("ERROR_INVALID_EMAIL", true) -> "auth/invalid-email"
      code.equals("ERROR_WEAK_PASSWORD", true) -> "auth/weak-password"
      code.equals("ERROR_NETWORK_REQUEST_FAILED", true) -> "auth/network-request-failed"
      code.isNotBlank() -> "auth/${code.lowercase().replace('_', '-')}"
      else -> "auth/unknown"
    }
  }

  private fun mapFirestoreErrorCode(err: Exception): String {
    val code = (err as? FirebaseFirestoreException)?.code
    return if (code != null) "firestore/${code.name.lowercase().replace('_', '-')}" else "firestore/unknown"
  }

  private fun resolveRequest(
    requestId: String,
    ok: Boolean,
    data: JSONObject? = null,
    errorCode: String? = null,
    errorMessage: String? = null,
  ) {
    val payload = JSONObject().apply {
      put("requestId", requestId)
      put("ok", ok)
      if (data != null) put("data", data)
      if (errorCode != null) put("code", errorCode)
      if (errorMessage != null) put("message", errorMessage)
    }.toString()
    dispatchJs("window.__fleetCrmNativeCloudResolve && window.__fleetCrmNativeCloudResolve($payload);")
  }

  private fun emitEvent(type: String, payload: JSONObject) {
    val envelope = JSONObject().apply {
      put("type", type)
      put("payload", payload)
    }.toString()
    dispatchJs("window.__fleetCrmNativeCloudEvent && window.__fleetCrmNativeCloudEvent($envelope);")
  }

  private fun dispatchJs(script: String) {
    val wv = webViewRef.get() ?: return
    wv.post {
      runCatching { wv.evaluateJavascript(script, null) }
    }
  }

  companion object {
    private const val TAG = "NativeCloudBridge"
    private val COLLECTIONS = setOf("bookings", "customers", "drivers", "vehicles", "leads", "payments")
  }
}
