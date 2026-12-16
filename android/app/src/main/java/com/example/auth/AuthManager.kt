package com.example.auth

import android.app.Activity
import android.content.Context
import android.util.Log
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CloudQueue
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.example.R
import com.example.ui.theme.CanvasBackground
import com.example.ui.theme.CardBorder
import com.example.ui.theme.CardSurface
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.KpiRedBg
import com.example.ui.theme.KpiRedIcon
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential.Companion.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
import com.google.firebase.Firebase
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

/**
 * 1. Silent Auto-Sign-In on Startup using GetGoogleIdOption (one credential option per request).
 */
fun attemptAutoSignIn(
  context: Context,
  credentialManager: CredentialManager,
  onAuthSuccess: () -> Unit,
  onUnauthenticated: () -> Unit,
  scope: CoroutineScope,
) {
  if (Firebase.auth.currentUser != null) {
    onAuthSuccess()
    return
  }
  val clientId = try {
    context.getString(R.string.default_web_client_id)
  } catch (_: Exception) {
    onUnauthenticated()
    return
  }
  val googleIdOption = GetGoogleIdOption.Builder()
    .setFilterByAuthorizedAccounts(true)
    .setServerClientId(clientId)
    .setAutoSelectEnabled(true)
    .build()
  val request = GetCredentialRequest.Builder()
    .addCredentialOption(googleIdOption)
    .build()
  scope.launch {
    try {
      val cred = credentialManager.getCredential(context, request).credential
      if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
        Firebase.auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)).await()
        onAuthSuccess()
      } else {
        onUnauthenticated()
      }
    } catch (_: Exception) {
      onUnauthenticated()
    }
  }
}

/**
 * 2. Interactive Google Sign-In using GetSignInWithGoogleOption (one credential option per request).
 */
fun onGoogleSignInClicked(
  context: Context,
  credentialManager: CredentialManager,
  onAuthSuccess: () -> Unit,
  onAuthError: (String) -> Unit,
  scope: CoroutineScope,
  onAuthCancelled: () -> Unit = {},
) {
  val clientId = try {
    context.getString(R.string.default_web_client_id)
  } catch (_: Exception) {
    onAuthError("Google Sign-In configuration missing: default_web_client_id not found.")
    return
  }
  val signInOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId).build()
  val request = GetCredentialRequest.Builder()
    .addCredentialOption(signInOption)
    .build()
  scope.launch {
    try {
      val activityContext = context as? Activity ?: context
      val cred = credentialManager.getCredential(activityContext, request).credential
      if (cred is CustomCredential && cred.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
        Firebase.auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)).await()
        onAuthSuccess()
      } else {
        onAuthError("Unexpected credential type returned by Google Sign-In.")
      }
    } catch (e: GetCredentialCancellationException) {
      Log.w("Auth", "Google Sign-In flow cancelled or dismissed: ${e.message}", e)
      onAuthCancelled()
    } catch (e: Exception) {
      Log.e("Auth", "Google Sign-In failed", e)
      onAuthError(e.localizedMessage ?: "Google Sign-In failed. Please try again.")
    }
  }
}

/**
 * 3. Unified Sign-Out Flow clearing Credential Manager state, Firebase Auth, and Email session.
 */
fun signOut(
  context: Context,
  scope: CoroutineScope = CoroutineScope(Dispatchers.Main),
  onSignOutComplete: () -> Unit = {},
) {
  val credentialManager = CredentialManager.create(context)
  scope.launch {
    withContext(NonCancellable) {
      try {
        credentialManager.clearCredentialState(ClearCredentialStateRequest())
      } catch (e: Exception) {
        Log.w("Auth", "Failed to clear credential state: ${e.message}")
      } finally {
        Firebase.auth.signOut()
        EmailAuthStore.logout(context)
        MobileAuthStore.logout(context)
        onSignOutComplete()
      }
    }
  }
}

@Composable
fun AuthScreen(
  onAuthSuccess: () -> Unit = {},
) {
  val context = LocalContext.current
  val focusManager = LocalFocusManager.current
  val scope = rememberCoroutineScope()
  val credentialManager = remember(context) { CredentialManager.create(context) }

  // Default to Admin Login screen matching the TravelCRM Travel Agency design
  // 0 = Login, 1 = Register
  var selectedTab by remember { mutableIntStateOf(0) }

  var emailAddress by remember { mutableStateOf(EmailAuthStore.getLastEmail(context)) }
  var password by remember { mutableStateOf("") }
  var confirmPassword by remember { mutableStateOf("") }
  var rememberMe by remember { mutableStateOf(true) }
  var showPassword by remember { mutableStateOf(false) }
  var showConfirmPassword by remember { mutableStateOf(false) }

  var isEmailLoading by remember { mutableStateOf(false) }
  var isGoogleLoading by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var infoMessage by remember { mutableStateOf<String?>(null) }
  var showForgotPasswordDialog by remember { mutableStateOf(false) }

  val isBusy = isEmailLoading || isGoogleLoading

  fun submitEmailForm() {
    focusManager.clearFocus()
    errorMessage = null
    infoMessage = null
    isEmailLoading = true

    if (selectedTab == 0) {
      val result = EmailAuthStore.verifyCredentials(context, emailAddress, password)
      result.onSuccess { verifiedEmail ->
        EmailAuthStore.markSessionLoggedIn(context, verifiedEmail)
        isEmailLoading = false
        onAuthSuccess()
      }.onFailure { err ->
        isEmailLoading = false
        errorMessage = err.message ?: "Invalid email or password."
      }
    } else {
      val result = EmailAuthStore.registerAccount(context, emailAddress, password, confirmPassword)
      result.onSuccess { registeredEmail ->
        EmailAuthStore.markSessionLoggedIn(context, registeredEmail)
        isEmailLoading = false
        onAuthSuccess()
      }.onFailure { err ->
        isEmailLoading = false
        errorMessage = err.message ?: "Registration failed."
      }
    }
  }

  val navyDeep = Color(0xFF0B1F4B)
  val brandBlue = Color(0xFF0D6EFD)
  val brandGold = Color(0xFFFFD000)
  val goldBorder = Color(0xFFF5B800)

  @Composable
  fun HeroBannerPanel(modifier: Modifier, compact: Boolean) {
    Box(
      modifier = modifier
        .background(Color(0xFF0047B3))
    ) {
      Image(
        painter = painterResource(id = R.drawable.img_login_fleet_hero),
        contentDescription = "TravelCRM Fleet Highway",
        contentScale = ContentScale.Crop,
        alignment = Alignment.BottomStart,
        modifier = Modifier.fillMaxSize()
      )

      // Top royal-blue atmospheric gradient for crisp white/gold text contrast
      Box(
        modifier = Modifier
          .fillMaxSize()
          .background(
            Brush.verticalGradient(
              0.0f to Color(0xCC00389E),
              0.38f to Color(0x800052CC),
              0.62f to Color.Transparent
            )
          )
      )

      // Sweeping Yellow & Royal Blue Bottom Wave Ribbon
      Canvas(
        modifier = Modifier
          .align(Alignment.BottomCenter)
          .fillMaxWidth()
          .height(if (compact) 46.dp else 88.dp)
      ) {
        val w = size.width
        val h = size.height
        val goldPath = Path().apply {
          moveTo(0f, h)
          cubicTo(w * 0.24f, h * 0.45f, w * 0.56f, h * 0.78f, w, h * 0.20f)
          lineTo(w, h)
          close()
        }
        drawPath(goldPath, color = Color(0xFFFFC700))

        val bluePath = Path().apply {
          moveTo(w * 0.14f, h)
          cubicTo(w * 0.42f, h * 0.68f, w * 0.70f, h * 0.66f, w, h * 0.05f)
          lineTo(w, h)
          close()
        }
        drawPath(bluePath, color = Color(0xFF007BFF))
      }

      Column(
        modifier = Modifier
          .fillMaxWidth()
          .padding(
            horizontal = if (compact) 16.dp else 36.dp,
            vertical = if (compact) 16.dp else 38.dp
          )
      ) {
        Text(
          text = buildAnnotatedString {
            withStyle(SpanStyle(color = Color.White)) { append("Complete ") }
            withStyle(SpanStyle(color = brandGold)) { append("Travel Agency\n") }
            withStyle(SpanStyle(color = Color.White)) { append("CRM Solution") }
          },
          fontSize = if (compact) 23.sp else 36.sp,
          lineHeight = if (compact) 27.sp else 42.sp,
          fontWeight = FontWeight.ExtraBold,
          fontStyle = FontStyle.Italic
        )

        Spacer(modifier = Modifier.height(if (compact) 12.dp else 20.dp))

        val featureItems: List<Pair<ImageVector, String>> = listOf(
          Icons.Default.CalendarMonth to "Bookings",
          Icons.Default.Groups to "Customers",
          Icons.Default.DirectionsCar to "Fleet",
          Icons.Default.AccountBalanceWallet to "Finance",
          Icons.Default.BarChart to "Reports"
        )

        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(if (compact) 6.dp else 12.dp),
          verticalAlignment = Alignment.CenterVertically
        ) {
          featureItems.forEach { (icon, label) ->
            Column(
              modifier = Modifier.weight(1f),
              horizontalAlignment = Alignment.CenterHorizontally,
              verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
              Surface(
                color = Color.White.copy(alpha = 0.16f),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.2.dp, Color.White.copy(alpha = 0.52f)),
                modifier = Modifier.size(if (compact) 42.dp else 52.dp)
              ) {
                Box(contentAlignment = Alignment.Center) {
                  Icon(
                    imageVector = icon,
                    contentDescription = label,
                    tint = Color.White,
                    modifier = Modifier.size(if (compact) 21.dp else 25.dp)
                  )
                }
              }
              Text(
                text = label,
                color = Color.White,
                fontSize = if (compact) 10.sp else 12.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1
              )
            }
          }
        }
      }
    }
  }

  @Composable
  fun LoginFormContent(modifier: Modifier) {
    Column(
      modifier = modifier
        .widthIn(max = 420.dp)
        .padding(horizontal = 22.dp, vertical = 22.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
      // TravelCRM SaaS Platform Lockup
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp)
      ) {
        Box(
          modifier = Modifier
            .size(48.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xFFEEF5FF)),
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.DirectionsCar,
            contentDescription = "TravelCRM",
            tint = navyDeep,
            modifier = Modifier.size(30.dp)
          )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
          Text(
            text = buildAnnotatedString {
              withStyle(SpanStyle(color = navyDeep)) { append("Travel") }
              withStyle(SpanStyle(color = brandBlue)) { append("CRM") }
            },
            fontSize = 28.sp,
            fontWeight = FontWeight.ExtraBold,
            fontStyle = FontStyle.Italic
          )
          Text(
            text = "SaaS Platform",
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFF1E293B)
          )
        }
      }

      // Gold-Bordered Travel Agency Pill
      Surface(
        shape = RoundedCornerShape(999.dp),
        color = Color(0xFFFFFDF7),
        border = BorderStroke(2.dp, goldBorder),
        shadowElevation = 2.dp
      ) {
        Row(
          modifier = Modifier.padding(horizontal = 22.dp, vertical = 7.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Icon(
            imageVector = Icons.Default.AccountBalance,
            contentDescription = null,
            tint = navyDeep,
            modifier = Modifier.size(18.dp)
          )
          Text(
            text = "Travel Agency",
            color = navyDeep,
            fontSize = 15.sp,
            fontWeight = FontWeight.ExtraBold
          )
        }
      }

      // Admin Login Heading + Short Royal Blue Bar
      Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
          text = if (selectedTab == 0) "Admin Login" else "Agency Registration",
          fontSize = 26.sp,
          fontWeight = FontWeight.ExtraBold,
          color = navyDeep
        )
        Spacer(modifier = Modifier.height(6.dp))
        Box(
          modifier = Modifier
            .width(64.dp)
            .height(4.dp)
            .clip(RoundedCornerShape(999.dp))
            .background(brandBlue)
        )
      }

      // Email Address Input
      OutlinedTextField(
        value = emailAddress,
        onValueChange = { raw ->
          emailAddress = raw.trim()
          errorMessage = null
        },
        placeholder = { Text("Email Address", color = TextSecondarySlate) },
        leadingIcon = {
          Icon(
            imageVector = Icons.Default.Email,
            contentDescription = null,
            tint = navyDeep
          )
        },
        singleLine = true,
        enabled = !isBusy,
        keyboardOptions = KeyboardOptions(
          keyboardType = KeyboardType.Email,
          imeAction = ImeAction.Next
        ),
        shape = RoundedCornerShape(14.dp),
        colors = OutlinedTextFieldDefaults.colors(
          focusedBorderColor = brandBlue,
          unfocusedBorderColor = Color(0xFFCBD5E1),
          focusedContainerColor = Color.White,
          unfocusedContainerColor = Color(0xFFF8FAFD)
        ),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("login_email_input")
      )

      // Password Input
      OutlinedTextField(
        value = password,
        onValueChange = {
          password = it
          errorMessage = null
        },
        placeholder = { Text("Password", color = TextSecondarySlate) },
        leadingIcon = {
          Icon(
            imageVector = Icons.Default.Lock,
            contentDescription = null,
            tint = navyDeep
          )
        },
        trailingIcon = {
          IconButton(
            onClick = { showPassword = !showPassword },
            modifier = Modifier.size(48.dp)
          ) {
            Icon(
              imageVector = if (showPassword) Icons.Default.Visibility else Icons.Default.VisibilityOff,
              contentDescription = if (showPassword) "Hide password" else "Show password",
              tint = navyDeep
            )
          }
        },
        visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
        singleLine = true,
        enabled = !isBusy,
        keyboardOptions = KeyboardOptions(
          keyboardType = KeyboardType.Password,
          imeAction = if (selectedTab == 1) ImeAction.Next else ImeAction.Done
        ),
        keyboardActions = KeyboardActions(
          onDone = {
            if (selectedTab == 0 && !isBusy) submitEmailForm()
          }
        ),
        shape = RoundedCornerShape(14.dp),
        colors = OutlinedTextFieldDefaults.colors(
          focusedBorderColor = brandBlue,
          unfocusedBorderColor = Color(0xFFCBD5E1),
          focusedContainerColor = Color.White,
          unfocusedContainerColor = Color(0xFFF8FAFD)
        ),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("login_password_input")
      )

      // Confirm Password Input (Register mode)
      if (selectedTab == 1) {
        OutlinedTextField(
          value = confirmPassword,
          onValueChange = {
            confirmPassword = it
            errorMessage = null
          },
          placeholder = { Text("Confirm Password", color = TextSecondarySlate) },
          leadingIcon = {
            Icon(
              imageVector = Icons.Default.Lock,
              contentDescription = null,
              tint = navyDeep
            )
          },
          trailingIcon = {
            IconButton(
              onClick = { showConfirmPassword = !showConfirmPassword },
              modifier = Modifier.size(48.dp)
            ) {
              Icon(
                imageVector = if (showConfirmPassword) Icons.Default.Visibility else Icons.Default.VisibilityOff,
                contentDescription = if (showConfirmPassword) "Hide confirm password" else "Show confirm password",
                tint = navyDeep
              )
            }
          },
          visualTransformation = if (showConfirmPassword) VisualTransformation.None else PasswordVisualTransformation(),
          singleLine = true,
          enabled = !isBusy,
          keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Password,
            imeAction = ImeAction.Done
          ),
          keyboardActions = KeyboardActions(
            onDone = {
              if (!isBusy) submitEmailForm()
            }
          ),
          shape = RoundedCornerShape(14.dp),
          colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = brandBlue,
            unfocusedBorderColor = Color(0xFFCBD5E1),
            focusedContainerColor = Color.White,
            unfocusedContainerColor = Color(0xFFF8FAFD)
          ),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("login_confirm_password_input")
        )
      } else {
        // Remember Me + Forgot password? Row
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.SpaceBetween,
          verticalAlignment = Alignment.CenterVertically
        ) {
          Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.clickable { rememberMe = !rememberMe }
          ) {
            Checkbox(
              checked = rememberMe,
              onCheckedChange = { rememberMe = it },
              colors = CheckboxDefaults.colors(
                checkedColor = brandBlue,
                uncheckedColor = Color(0xFF94A3B8)
              )
            )
            Text(
              text = "Remember me",
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              color = TextPrimaryDark
            )
          }

          TextButton(
            onClick = { showForgotPasswordDialog = true },
            enabled = !isBusy,
            modifier = Modifier.testTag("forgot_password_button")
          ) {
            Text(
              text = "Forgot password?",
              color = brandBlue,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold
            )
          }
        }
      }

      if (errorMessage != null) {
        Surface(
          color = KpiRedBg,
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.35f)),
          modifier = Modifier.fillMaxWidth()
        ) {
          Text(
            text = errorMessage ?: "",
            color = KpiRedIcon,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(12.dp),
            textAlign = TextAlign.Center
          )
        }
      }

      if (infoMessage != null) {
        Surface(
          color = KpiGreenBg,
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.35f)),
          modifier = Modifier.fillMaxWidth()
        ) {
          Text(
            text = infoMessage ?: "",
            color = KpiGreenIcon,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(12.dp),
            textAlign = TextAlign.Center
          )
        }
      }

      // Full-Width Pill Gradient Sign in Button
      Button(
        onClick = { submitEmailForm() },
        enabled = !isBusy,
        contentPadding = PaddingValues(0.dp),
        shape = RoundedCornerShape(999.dp),
        colors = ButtonDefaults.buttonColors(
          containerColor = Color.Transparent,
          contentColor = Color.White
        ),
        modifier = Modifier
          .fillMaxWidth()
          .height(52.dp)
          .clip(RoundedCornerShape(999.dp))
          .background(
            Brush.verticalGradient(
              colors = listOf(Color(0xFF1E88FF), Color(0xFF0558E0))
            )
          )
          .testTag(if (selectedTab == 0) "email_login_button" else "email_register_button")
      ) {
        if (isEmailLoading) {
          CircularProgressIndicator(
            modifier = Modifier.size(22.dp),
            color = Color.White,
            strokeWidth = 2.dp
          )
        } else {
          Icon(
            imageVector = Icons.AutoMirrored.Filled.Login,
            contentDescription = null,
            tint = Color.White,
            modifier = Modifier.size(20.dp)
          )
          Spacer(modifier = Modifier.width(8.dp))
          Text(
            text = if (selectedTab == 0) "Sign in" else "Create Account",
            fontSize = 16.sp,
            fontWeight = FontWeight.ExtraBold,
            color = Color.White
          )
        }
      }

      // Compact Continue with Google (Real-Time Cloud Sync)
      OutlinedButton(
        onClick = {
          focusManager.clearFocus()
          errorMessage = null
          infoMessage = null
          isGoogleLoading = true
          onGoogleSignInClicked(
            context = context,
            credentialManager = credentialManager,
            onAuthSuccess = {
              isGoogleLoading = false
              onAuthSuccess()
            },
            onAuthError = { msg ->
              isGoogleLoading = false
              errorMessage = msg
            },
            scope = scope,
            onAuthCancelled = {
              isGoogleLoading = false
            }
          )
        },
        enabled = !isBusy,
        shape = RoundedCornerShape(999.dp),
        border = BorderStroke(1.2.dp, Color(0xFFD5E1F7)),
        colors = ButtonDefaults.outlinedButtonColors(
          containerColor = Color(0xFFF8FBFF),
          contentColor = TextPrimaryDark
        ),
        modifier = Modifier
          .fillMaxWidth()
          .height(48.dp)
          .testTag("google_sign_in_button")
      ) {
        if (isGoogleLoading) {
          CircularProgressIndicator(
            modifier = Modifier.size(20.dp),
            color = brandBlue,
            strokeWidth = 2.dp
          )
        } else {
          Box(
            modifier = Modifier
              .size(22.dp)
              .clip(CircleShape)
              .background(Color(0xFF4285F4)),
            contentAlignment = Alignment.Center
          ) {
            Text(
              text = "G",
              color = Color.White,
              fontWeight = FontWeight.ExtraBold,
              fontSize = 13.sp
            )
          }
          Spacer(modifier = Modifier.width(8.dp))
          Text(
            text = "Continue with Google (Cloud Sync)",
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            color = TextPrimaryDark
          )
        }
      }

      // Login / Register Switcher
      Row(
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        listOf("Admin Sign in" to "login", "Create Account" to "register").forEachIndexed { idx, (label, tag) ->
          val isSelected = selectedTab == idx
          Surface(
            color = if (isSelected) Color(0xFFEAF2FF) else Color.Transparent,
            shape = RoundedCornerShape(999.dp),
            modifier = Modifier
              .clip(RoundedCornerShape(999.dp))
              .clickable(enabled = !isBusy) {
                selectedTab = idx
                errorMessage = null
                infoMessage = null
              }
              .testTag("auth_tab_$tag")
          ) {
            Text(
              text = label,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold,
              color = if (isSelected) brandBlue else TextSecondarySlate,
              modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
            )
          }
        }
      }

      HorizontalDivider(color = Color(0xFFE2E8F0))

      // Bottom 3 Trust Badges
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .padding(top = 2.dp),
        verticalAlignment = Alignment.CenterVertically
      ) {
        val trustItems = listOf(
          Icons.Default.VerifiedUser to "Secure Login",
          Icons.Default.Lock to "Data Protected",
          Icons.Default.CloudQueue to "Reliable & Fast"
        )
        trustItems.forEachIndexed { idx, (icon, label) ->
          if (idx > 0) {
            VerticalDivider(
              modifier = Modifier.height(32.dp),
              color = Color(0xFFCBD5E1)
            )
          }
          Column(
            modifier = Modifier.weight(1f),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Icon(
              imageVector = icon,
              contentDescription = label,
              tint = navyDeep,
              modifier = Modifier.size(20.dp)
            )
            Text(
              text = label,
              fontSize = 11.sp,
              fontWeight = FontWeight.Bold,
              color = navyDeep,
              textAlign = TextAlign.Center,
              maxLines = 1
            )
          }
        }
      }
    }
  }

  BoxWithConstraints(
    modifier = Modifier
      .fillMaxSize()
      .background(Color.White)
      .windowInsetsPadding(WindowInsets.safeDrawing)
      .imePadding()
  ) {
    val isWideSplit = maxWidth >= 720.dp
    if (isWideSplit) {
      Row(modifier = Modifier.fillMaxSize()) {
        HeroBannerPanel(
          modifier = Modifier
            .weight(0.58f)
            .fillMaxHeight(),
          compact = false
        )
        Box(
          modifier = Modifier
            .weight(0.42f)
            .fillMaxHeight()
            .background(Color.White)
            .verticalScroll(rememberScrollState()),
          contentAlignment = Alignment.Center
        ) {
          LoginFormContent(modifier = Modifier.fillMaxWidth())
        }
      }
    } else {
      Column(
        modifier = Modifier
          .fillMaxSize()
          .background(Color.White)
          .verticalScroll(rememberScrollState()),
        horizontalAlignment = Alignment.CenterHorizontally
      ) {
        HeroBannerPanel(
          modifier = Modifier
            .fillMaxWidth()
            .height(255.dp),
          compact = true
        )
        Surface(
          color = Color.White,
          shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
          border = BorderStroke(1.dp, Color(0xFFD5E1F7)),
          shadowElevation = 6.dp,
          modifier = Modifier
            .fillMaxWidth()
            .offset(y = (-22).dp)
        ) {
          Box(
            modifier = Modifier.fillMaxWidth(),
            contentAlignment = Alignment.Center
          ) {
            LoginFormContent(modifier = Modifier.fillMaxWidth())
          }
        }
      }
    }
  }

  if (showForgotPasswordDialog) {
    ResetPasswordDialog(
      initialEmail = emailAddress,
      onDismiss = { showForgotPasswordDialog = false },
      onResetSuccess = { updatedEmail ->
        emailAddress = updatedEmail
        password = ""
        confirmPassword = ""
        selectedTab = 0
        showForgotPasswordDialog = false
        infoMessage = "Password updated for $updatedEmail. Please login."
      }
    )
  }
}

@Composable
private fun ResetPasswordDialog(
  initialEmail: String,
  onDismiss: () -> Unit,
  onResetSuccess: (String) -> Unit,
) {
  val context = LocalContext.current

  var resetEmail by remember { mutableStateOf(initialEmail) }
  var newPassword by remember { mutableStateOf("") }
  var confirmNewPassword by remember { mutableStateOf("") }
  var showPwd by remember { mutableStateOf(false) }
  var dialogError by remember { mutableStateOf<String?>(null) }

  AlertDialog(
    onDismissRequest = onDismiss,
    containerColor = CardSurface,
    shape = RoundedCornerShape(18.dp),
    title = {
      Text(
        text = "Reset Password",
        fontWeight = FontWeight.ExtraBold,
        fontSize = 18.sp,
        color = TextPrimaryDark
      )
    },
    text = {
      Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        OutlinedTextField(
          value = resetEmail,
          onValueChange = { raw ->
            resetEmail = raw.trim()
            dialogError = null
          },
          label = { Text("Registered Email Address") },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
          modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
          value = newPassword,
          onValueChange = {
            newPassword = it
            dialogError = null
          },
          label = { Text("New Password (min 6 chars)") },
          visualTransformation = if (showPwd) VisualTransformation.None else PasswordVisualTransformation(),
          trailingIcon = {
            IconButton(onClick = { showPwd = !showPwd }) {
              Icon(
                imageVector = if (showPwd) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                contentDescription = "Toggle password visibility"
              )
            }
          },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
          modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
          value = confirmNewPassword,
          onValueChange = {
            confirmNewPassword = it
            dialogError = null
          },
          label = { Text("Confirm New Password") },
          visualTransformation = if (showPwd) VisualTransformation.None else PasswordVisualTransformation(),
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
          modifier = Modifier.fillMaxWidth()
        )

        if (dialogError != null) {
          Text(
            text = dialogError ?: "",
            color = KpiRedIcon,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold
          )
        }
      }
    },
    confirmButton = {
      Button(
        onClick = {
          dialogError = null
          EmailAuthStore.resetPassword(context, resetEmail, newPassword, confirmNewPassword)
            .onSuccess { onResetSuccess(it) }
            .onFailure { dialogError = it.message }
        },
        colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue)
      ) {
        Text("Update Password", fontWeight = FontWeight.Bold)
      }
    },
    dismissButton = {
      TextButton(onClick = onDismiss) {
        Text("Cancel")
      }
    }
  )
}

@Composable
fun MandatoryPasswordChangeScreen(
  userEmail: String,
  onPasswordChanged: () -> Unit,
  onSignOut: () -> Unit,
) {
  val context = LocalContext.current
  val focusManager = LocalFocusManager.current

  var newPassword by remember { mutableStateOf("") }
  var confirmPassword by remember { mutableStateOf("") }
  var showNewPassword by remember { mutableStateOf(false) }
  var showConfirmPassword by remember { mutableStateOf(false) }
  var errorMessage by remember { mutableStateOf<String?>(null) }
  var isSubmitting by remember { mutableStateOf(false) }

  fun submitPasswordChange() {
    focusManager.clearFocus()
    errorMessage = null
    isSubmitting = true
    EmailAuthStore.completeFirstLoginPasswordChange(
      context = context,
      rawEmail = userEmail,
      newPassword = newPassword,
      confirmPassword = confirmPassword
    ).onSuccess {
      isSubmitting = false
      onPasswordChanged()
    }.onFailure { err ->
      isSubmitting = false
      errorMessage = err.message ?: "Unable to update password."
    }
  }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .background(CanvasBackground)
      .windowInsetsPadding(WindowInsets.safeDrawing)
      .imePadding()
      .verticalScroll(rememberScrollState()),
    horizontalAlignment = Alignment.CenterHorizontally
  ) {
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(190.dp)
        .background(
          Brush.linearGradient(
            colors = listOf(Color(0xFF0052D4), Color(0xFF0088F5), Color(0xFF0EC3FF)),
            start = Offset(0f, 0f),
            end = Offset(900f, 500f)
          )
        ),
      contentAlignment = Alignment.Center
    ) {
      Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.padding(bottom = 20.dp, start = 20.dp, end = 20.dp)
      ) {
        Box(
          modifier = Modifier
            .size(58.dp)
            .clip(RoundedCornerShape(16.dp))
            .background(Color.White),
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = Icons.Default.Lock,
            contentDescription = "Change Password Required",
            tint = Color(0xFF0058DF),
            modifier = Modifier.size(32.dp)
          )
        }
        Spacer(modifier = Modifier.height(10.dp))
        Text(
          text = "Change Your Password",
          fontSize = 22.sp,
          fontWeight = FontWeight.ExtraBold,
          color = Color.White
        )
        Text(
          text = "First-Login Security Setup",
          fontSize = 13.sp,
          fontWeight = FontWeight.SemiBold,
          color = Color(0xFFE0F2FE)
        )
      }
    }

    Card(
      modifier = Modifier
        .fillMaxWidth()
        .widthIn(max = 460.dp)
        .padding(horizontal = 20.dp)
        .offset(y = (-28).dp)
        .testTag("mandatory_password_change_card"),
      shape = RoundedCornerShape(24.dp),
      colors = CardDefaults.cardColors(containerColor = CardSurface),
      border = BorderStroke(1.dp, CardBorder),
      elevation = CardDefaults.cardElevation(defaultElevation = 6.dp)
    ) {
      Column(
        modifier = Modifier
          .fillMaxWidth()
          .padding(22.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
      ) {
        Surface(
          color = Color(0xFFEFF6FF),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, Color(0xFFBFDBFE)),
          modifier = Modifier.fillMaxWidth()
        ) {
          Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
          ) {
            Text(
              text = "Signed in as $userEmail",
              fontSize = 13.sp,
              fontWeight = FontWeight.ExtraBold,
              color = SidebarActiveBlue
            )
            Text(
              text = "You signed in with an Administrator-assigned default password. Create a new personal password to access the CRM Dashboard.",
              fontSize = 12.sp,
              color = TextSecondarySlate
            )
          }
        }

        OutlinedTextField(
          value = newPassword,
          onValueChange = {
            newPassword = it
            errorMessage = null
          },
          label = { Text("New Password *") },
          placeholder = { Text("Enter at least 6 characters") },
          leadingIcon = {
            Icon(
              imageVector = Icons.Default.Lock,
              contentDescription = null,
              tint = SidebarActiveBlue
            )
          },
          trailingIcon = {
            IconButton(
              onClick = { showNewPassword = !showNewPassword },
              modifier = Modifier.size(48.dp)
            ) {
              Icon(
                imageVector = if (showNewPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                contentDescription = if (showNewPassword) "Hide new password" else "Show new password",
                tint = TextSecondarySlate
              )
            }
          },
          visualTransformation = if (showNewPassword) VisualTransformation.None else PasswordVisualTransformation(),
          singleLine = true,
          enabled = !isSubmitting,
          keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Password,
            imeAction = ImeAction.Next
          ),
          shape = RoundedCornerShape(12.dp),
          colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = SidebarActiveBlue,
            unfocusedBorderColor = CardBorder,
            focusedLabelColor = SidebarActiveBlue
          ),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("force_new_password_input")
        )

        OutlinedTextField(
          value = confirmPassword,
          onValueChange = {
            confirmPassword = it
            errorMessage = null
          },
          label = { Text("Confirm Password *") },
          placeholder = { Text("Re-enter your new password") },
          leadingIcon = {
            Icon(
              imageVector = Icons.Default.Lock,
              contentDescription = null,
              tint = SidebarActiveBlue
            )
          },
          trailingIcon = {
            IconButton(
              onClick = { showConfirmPassword = !showConfirmPassword },
              modifier = Modifier.size(48.dp)
            ) {
              Icon(
                imageVector = if (showConfirmPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                contentDescription = if (showConfirmPassword) "Hide confirm password" else "Show confirm password",
                tint = TextSecondarySlate
              )
            }
          },
          visualTransformation = if (showConfirmPassword) VisualTransformation.None else PasswordVisualTransformation(),
          singleLine = true,
          enabled = !isSubmitting,
          keyboardOptions = KeyboardOptions(
            keyboardType = KeyboardType.Password,
            imeAction = ImeAction.Done
          ),
          keyboardActions = KeyboardActions(
            onDone = {
              if (!isSubmitting) submitPasswordChange()
            }
          ),
          shape = RoundedCornerShape(12.dp),
          colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = SidebarActiveBlue,
            unfocusedBorderColor = CardBorder,
            focusedLabelColor = SidebarActiveBlue
          ),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("force_confirm_password_input")
        )

        if (errorMessage != null) {
          Surface(
            color = KpiRedBg,
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.35f)),
            modifier = Modifier.fillMaxWidth()
          ) {
            Text(
              text = errorMessage ?: "",
              color = KpiRedIcon,
              fontSize = 13.sp,
              fontWeight = FontWeight.Bold,
              modifier = Modifier.padding(12.dp),
              textAlign = TextAlign.Center
            )
          }
        }

        Button(
          onClick = { submitPasswordChange() },
          enabled = !isSubmitting,
          modifier = Modifier
            .fillMaxWidth()
            .height(52.dp)
            .testTag("force_change_password_submit"),
          shape = RoundedCornerShape(14.dp),
          colors = ButtonDefaults.buttonColors(
            containerColor = KpiGreenIcon,
            contentColor = Color.White
          )
        ) {
          if (isSubmitting) {
            CircularProgressIndicator(
              modifier = Modifier.size(22.dp),
              color = Color.White,
              strokeWidth = 2.dp
            )
          } else {
            Text(
              text = "Update Password & Open Dashboard",
              fontSize = 14.5.sp,
              fontWeight = FontWeight.ExtraBold
            )
          }
        }

        OutlinedButton(
          onClick = onSignOut,
          enabled = !isSubmitting,
          modifier = Modifier
            .fillMaxWidth()
            .height(48.dp)
            .testTag("force_change_password_signout"),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, CardBorder)
        ) {
          Text(
            text = "Sign Out",
            color = TextSecondarySlate,
            fontWeight = FontWeight.Bold
          )
        }
      }
    }
  }
}
