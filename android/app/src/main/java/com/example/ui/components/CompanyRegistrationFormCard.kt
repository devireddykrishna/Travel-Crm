package com.example.ui.components

import android.graphics.BitmapFactory
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.LocationCity
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.Payments
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PinDrop
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.auth.CompanyRegistration
import com.example.auth.SubscriptionPlan
import com.example.auth.SubscriptionStore
import com.example.ui.theme.CardBorder
import com.example.ui.theme.CardSurface
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.KpiRedBg
import com.example.ui.theme.KpiRedIcon
import com.example.ui.theme.NewBookingGreen
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate
import java.io.File
import java.util.Calendar
import java.util.Locale

private val BUSINESS_TYPES = listOf(
  "Tours & Travels",
  "Proprietorship",
  "Partnership",
  "Private Limited",
  "LLP"
)

private val GST_RATES = listOf(0, 5, 12, 18)

@Composable
fun CompanyRegistrationFormCard(
  existingRegistration: CompanyRegistration?,
  defaultAgencyName: String,
  defaultAgencyGstin: String,
  userEmail: String,
  selectedPlan: SubscriptionPlan,
  onSelectPlan: (String) -> Unit,
  onRegisterAndPay: (CompanyRegistration, String) -> Unit,
  modifier: Modifier = Modifier,
  userId: String = userEmail,
  defaultGstPercent: Int = 5,
  showPaymentSection: Boolean = true,
  onSaveOnly: ((CompanyRegistration) -> Unit)? = null,
  onSignOut: (() -> Unit)? = null,
) {
  val context = LocalContext.current

  // 1. Travel Agency Details
  var companyName by remember(existingRegistration, defaultAgencyName) {
    mutableStateOf(existingRegistration?.companyName?.ifBlank { defaultAgencyName } ?: defaultAgencyName)
  }
  var businessType by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.businessType?.ifBlank { "Tours & Travels" } ?: "Tours & Travels")
  }
  var fleetSize by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.fleetSize ?: "")
  }
  var website by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.website ?: "")
  }

  // 2. Owner Details
  var ownerName by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.ownerName ?: "")
  }
  var ownerDesignation by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.ownerDesignation?.ifBlank { "Proprietor" } ?: "Proprietor")
  }
  var ownerPhone by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.ownerPhone ?: "")
  }

  // 3. Office Address
  var companyAddress by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.companyAddress ?: "")
  }
  var city by remember(existingRegistration) {
    mutableStateOf(
      existingRegistration?.city?.ifBlank {
        existingRegistration.cityState.substringBefore(",", "").trim()
      } ?: ""
    )
  }
  var stateName by remember(existingRegistration) {
    mutableStateOf(
      existingRegistration?.state?.ifBlank {
        if (existingRegistration.cityState.contains(",")) {
          existingRegistration.cityState.substringAfter(",").trim()
        } else {
          ""
        }
      } ?: ""
    )
  }
  var pincode by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.pincode ?: "")
  }

  // 4. Contact Details
  var mobileNumber by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.mobileNumber ?: "")
  }
  var alternatePhone by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.alternatePhone ?: "")
  }
  var businessEmail by remember(existingRegistration, userEmail) {
    mutableStateOf(
      existingRegistration?.businessEmail?.ifBlank { userEmail }
        ?: userEmail.takeIf { it.contains("@") }.orEmpty()
    )
  }
  var whatsappNumber by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.whatsappNumber ?: "")
  }

  // 5. GST Details
  var gstin by remember(existingRegistration, defaultAgencyGstin) {
    mutableStateOf(existingRegistration?.gstin?.ifBlank { defaultAgencyGstin } ?: defaultAgencyGstin)
  }
  var panNumber by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.panNumber ?: "")
  }
  var gstPercent by remember(existingRegistration, defaultGstPercent) {
    mutableIntStateOf(existingRegistration?.defaultGstPercent ?: defaultGstPercent)
  }

  // 6. Invoice Prefix
  var invoicePrefix by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.invoicePrefix?.ifBlank { "INV" } ?: "INV")
  }

  // 7. Company Logo (Zero-permission Android Photo Picker)
  var companyLogoPath by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.companyLogoPath ?: "")
  }
  var logoPreviewVersion by remember { mutableIntStateOf(0) }
  val logoBitmap = remember(companyLogoPath, logoPreviewVersion) {
    if (companyLogoPath.isNotBlank() && File(companyLogoPath).exists()) {
      runCatching { BitmapFactory.decodeFile(companyLogoPath)?.asImageBitmap() }.getOrNull()
    } else {
      null
    }
  }
  val logoPickerLauncher = rememberLauncherForActivityResult(
    contract = ActivityResultContracts.PickVisualMedia()
  ) { uri ->
    if (uri != null) {
      val savedPath = SubscriptionStore.saveCompanyLogoFromUri(
        context = context,
        userId = userId.ifBlank { "default" },
        sourceUri = uri
      )
      if (!savedPath.isNullOrBlank()) {
        companyLogoPath = savedPath
        logoPreviewVersion++
      }
    }
  }

  // Subscription checkout state
  var paymentMethod by remember(existingRegistration) {
    mutableStateOf(existingRegistration?.paymentMethod?.ifBlank { "UPI" } ?: "UPI")
  }
  var formError by remember { mutableStateOf<String?>(null) }
  var savedMessage by remember { mutableStateOf<String?>(null) }

  val fieldColors = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = SidebarActiveBlue,
    unfocusedBorderColor = Color(0xFFCBD9F3),
    focusedContainerColor = Color.White,
    unfocusedContainerColor = Color(0xFFF7FAFF)
  )

  val paymentMethods = listOf("UPI", "Card", "Net Banking")
  val currentYear = remember { Calendar.getInstance().get(Calendar.YEAR) }
  val previewPrefix = invoicePrefix.trim().uppercase(Locale.ROOT)
    .filter { it.isLetterOrDigit() || it == '-' }
    .ifBlank { "INV" }

  fun buildValidatedRegistration(): CompanyRegistration? {
    val cleanCompany = companyName.trim()
    val cleanOwner = ownerName.trim()
    val cleanAddress = companyAddress.trim()
    val cleanCity = city.trim()
    val cleanState = stateName.trim()
    val cleanPhone = mobileNumber.trim()
    val cleanEmail = businessEmail.trim()
    val digitsOnly = cleanPhone.filter { it.isDigit() }
    val cleanPrefix = invoicePrefix.trim().uppercase(Locale.ROOT)
      .filter { it.isLetterOrDigit() || it == '-' }
      .take(10)

    val validationError = when {
      cleanCompany.isEmpty() -> "Please enter your Travel Agency / Company Name."
      cleanOwner.isEmpty() -> "Please enter the Owner Full Name."
      cleanAddress.isEmpty() -> "Please enter your Office Street Address."
      cleanCity.isEmpty() -> "Please enter your Office City."
      cleanState.isEmpty() -> "Please enter your Office State."
      digitsOnly.length < 10 -> "Please enter a valid 10-digit Primary Contact Number."
      cleanEmail.isEmpty() || !cleanEmail.contains("@") || !cleanEmail.contains(".") ->
        "Please enter a valid Business Email Address."
      cleanPrefix.isEmpty() -> "Please enter an Invoice Prefix (e.g. INV, RT, STC)."
      else -> null
    }

    if (validationError != null) {
      formError = validationError
      savedMessage = null
      return null
    }

    formError = null
    val combinedCityState = listOf(cleanCity, cleanState).filter { it.isNotBlank() }.joinToString(", ")
    return CompanyRegistration(
      companyName = cleanCompany,
      businessType = businessType.ifBlank { "Tours & Travels" },
      fleetSize = fleetSize.trim(),
      website = website.trim(),
      ownerName = cleanOwner,
      ownerDesignation = ownerDesignation.trim().ifBlank { "Proprietor" },
      ownerPhone = ownerPhone.trim(),
      companyAddress = cleanAddress,
      city = cleanCity,
      state = cleanState,
      pincode = pincode.trim(),
      cityState = combinedCityState,
      mobileNumber = cleanPhone,
      alternatePhone = alternatePhone.trim(),
      businessEmail = cleanEmail,
      whatsappNumber = whatsappNumber.trim(),
      gstin = gstin.trim().uppercase(Locale.ROOT),
      panNumber = panNumber.trim().uppercase(Locale.ROOT),
      defaultGstPercent = gstPercent,
      invoicePrefix = cleanPrefix,
      companyLogoPath = companyLogoPath,
      paymentMethod = paymentMethod,
      selectedPlanId = selectedPlan.id,
      registeredAtMillis = System.currentTimeMillis()
    )
  }

  Card(
    shape = RoundedCornerShape(18.dp),
    colors = CardDefaults.cardColors(containerColor = CardSurface),
    border = BorderStroke(1.6.dp, SidebarActiveBlue.copy(alpha = 0.45f)),
    elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
    modifier = modifier
      .fillMaxWidth()
      .testTag("company_registration_form_card")
  ) {
    Column(
      modifier = Modifier.padding(16.dp),
      verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
      // Main Header Banner
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
          modifier = Modifier.weight(1f)
        ) {
          Box(
            modifier = Modifier
              .size(44.dp)
              .clip(RoundedCornerShape(12.dp))
              .background(
                Brush.linearGradient(
                  colors = listOf(Color(0xFF0058DF), Color(0xFF0EA5E9))
                )
              ),
            contentAlignment = Alignment.Center
          ) {
            if (logoBitmap != null) {
              Image(
                bitmap = logoBitmap,
                contentDescription = "Company Logo",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
              )
            } else {
              Icon(
                imageVector = Icons.Default.Business,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(22.dp)
              )
            }
          }
          Column(modifier = Modifier.weight(1f)) {
            Text(
              text = stringResource(R.string.company_registration_title),
              fontWeight = FontWeight.ExtraBold,
              fontSize = 16.5.sp,
              color = TextPrimaryDark
            )
            Text(
              text = stringResource(R.string.company_registration_subtitle),
              fontSize = 11.5.sp,
              color = TextSecondarySlate,
              lineHeight = 15.sp
            )
          }
        }

        if (existingRegistration != null) {
          Surface(
            color = KpiGreenBg,
            shape = RoundedCornerShape(999.dp)
          ) {
            Text(
              text = "REGISTERED",
              color = KpiGreenIcon,
              fontSize = 10.sp,
              fontWeight = FontWeight.ExtraBold,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
            )
          }
        }
      }

      HorizontalDivider(color = CardBorder)

      // ================================================================
      // SECTION 1: TRAVEL AGENCY DETAILS
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "1",
        title = "Travel Agency Details",
        icon = Icons.Default.Business,
        accentColor = SidebarActiveBlue
      ) {
        OutlinedTextField(
          value = companyName,
          onValueChange = {
            companyName = capitalizeFirstAlphabet(it)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.company_name_label)) },
          placeholder = { Text("e.g. Royal Travels & Fleet Pvt. Ltd.") },
          leadingIcon = { Icon(Icons.Default.Business, contentDescription = null, tint = SidebarActiveBlue) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_name_input")
        )

        Text(
          text = stringResource(R.string.business_type_label),
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          color = TextSecondarySlate
        )
        Row(
          modifier = Modifier
            .fillMaxWidth()
            .horizontalScroll(rememberScrollState()),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          BUSINESS_TYPES.forEach { type ->
            val selected = businessType.equals(type, ignoreCase = true)
            FilterChip(
              selected = selected,
              onClick = {
                businessType = type
                formError = null
                savedMessage = null
              },
              label = { Text(type, fontSize = 11.5.sp, fontWeight = FontWeight.SemiBold) },
              colors = FilterChipDefaults.filterChipColors(
                selectedContainerColor = SidebarActiveBlue,
                selectedLabelColor = Color.White,
                containerColor = Color(0xFFF0F6FF),
                labelColor = TextPrimaryDark
              ),
              modifier = Modifier.testTag("company_reg_type_${type.lowercase().replace(" ", "_")}")
            )
          }
        }

        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          OutlinedTextField(
            value = fleetSize,
            onValueChange = { raw ->
              fleetSize = raw.filter { it.isDigit() }.take(5)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.fleet_size_label)) },
            placeholder = { Text("e.g. 12") },
            leadingIcon = { Icon(Icons.Default.DirectionsCar, contentDescription = null, tint = SidebarActiveBlue) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_fleet_size_input")
          )
          OutlinedTextField(
            value = website,
            onValueChange = {
              website = it.trim()
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.company_website_label)) },
            placeholder = { Text("www.agency.com") },
            leadingIcon = { Icon(Icons.Default.Language, contentDescription = null, tint = SidebarActiveBlue) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_website_input")
          )
        }
      }

      // ================================================================
      // SECTION 2: OWNER DETAILS
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "2",
        title = "Owner Details",
        icon = Icons.Default.Person,
        accentColor = Color(0xFF7C3AED)
      ) {
        OutlinedTextField(
          value = ownerName,
          onValueChange = {
            ownerName = capitalizeFirstAlphabet(it)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.owner_name_label)) },
          placeholder = { Text("Enter owner / proprietor full name") },
          leadingIcon = { Icon(Icons.Default.Person, contentDescription = null, tint = Color(0xFF7C3AED)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_owner_input")
        )

        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          OutlinedTextField(
            value = ownerDesignation,
            onValueChange = {
              ownerDesignation = capitalizeFirstAlphabet(it)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.owner_designation_label)) },
            placeholder = { Text("Proprietor / Director") },
            leadingIcon = { Icon(Icons.Default.Badge, contentDescription = null, tint = Color(0xFF7C3AED)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_owner_designation_input")
          )
          OutlinedTextField(
            value = ownerPhone,
            onValueChange = { raw ->
              ownerPhone = raw.filter { it.isDigit() || it == '+' || it == ' ' || it == '-' }.take(15)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.owner_phone_label)) },
            placeholder = { Text("10-digit mobile") },
            leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null, tint = Color(0xFF7C3AED)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_owner_phone_input")
          )
        }
      }

      // ================================================================
      // SECTION 3: OFFICE ADDRESS
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "3",
        title = "Office Address",
        icon = Icons.Default.LocationOn,
        accentColor = Color(0xFF0284C7)
      ) {
        OutlinedTextField(
          value = companyAddress,
          onValueChange = {
            companyAddress = capitalizeFirstAlphabet(it)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.company_address_label)) },
          placeholder = { Text("Shop / Office No., Building, Street, Area") },
          leadingIcon = { Icon(Icons.Default.LocationOn, contentDescription = null, tint = Color(0xFF0284C7)) },
          maxLines = 2,
          keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_address_input")
        )

        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          OutlinedTextField(
            value = city,
            onValueChange = {
              city = capitalizeFirstAlphabet(it)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.company_city_label)) },
            placeholder = { Text("e.g. Hyderabad") },
            leadingIcon = { Icon(Icons.Default.LocationCity, contentDescription = null, tint = Color(0xFF0284C7)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_city_input")
          )
          OutlinedTextField(
            value = stateName,
            onValueChange = {
              stateName = capitalizeFirstAlphabet(it)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.company_state_label)) },
            placeholder = { Text("e.g. Telangana") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_state_input")
          )
        }

        OutlinedTextField(
          value = pincode,
          onValueChange = { raw ->
            pincode = raw.filter { it.isDigit() }.take(6)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.company_pincode_label)) },
          placeholder = { Text("6-digit PIN code") },
          leadingIcon = { Icon(Icons.Default.PinDrop, contentDescription = null, tint = Color(0xFF0284C7)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_pincode_input")
        )
      }

      // ================================================================
      // SECTION 4: CONTACT DETAILS
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "4",
        title = "Contact Details",
        icon = Icons.Default.Phone,
        accentColor = Color(0xFF059669)
      ) {
        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          OutlinedTextField(
            value = mobileNumber,
            onValueChange = { raw ->
              mobileNumber = raw.filter { it.isDigit() || it == '+' || it == ' ' || it == '-' }.take(15)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.company_phone_label)) },
            placeholder = { Text("10-digit mobile") },
            leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null, tint = Color(0xFF059669)) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_phone_input")
          )
          OutlinedTextField(
            value = alternatePhone,
            onValueChange = { raw ->
              alternatePhone = raw.filter { it.isDigit() || it == '+' || it == ' ' || it == '-' }.take(15)
              formError = null
              savedMessage = null
            },
            label = { Text(stringResource(R.string.company_alt_phone_label)) },
            placeholder = { Text("Optional") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors,
            modifier = Modifier
              .fillMaxWidth()
              .testTag("company_reg_alt_phone_input")
          )
        }

        OutlinedTextField(
          value = businessEmail,
          onValueChange = {
            businessEmail = it
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.business_email_label)) },
          placeholder = { Text("bookings@youragency.com") },
          leadingIcon = { Icon(Icons.Default.Email, contentDescription = null, tint = Color(0xFF059669)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_email_input")
        )

        OutlinedTextField(
          value = whatsappNumber,
          onValueChange = { raw ->
            whatsappNumber = raw.filter { it.isDigit() || it == '+' || it == ' ' || it == '-' }.take(15)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.company_whatsapp_label)) },
          placeholder = { Text("WhatsApp booking support number (Optional)") },
          leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null, tint = Color(0xFF16A34A)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_whatsapp_input")
        )
      }

      // ================================================================
      // SECTION 5: GST DETAILS
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "5",
        title = "GST Details",
        icon = Icons.Default.AccountBalance,
        accentColor = Color(0xFFD97706)
      ) {
        OutlinedTextField(
          value = gstin,
          onValueChange = {
            gstin = it.uppercase(Locale.ROOT).filter { ch -> ch.isLetterOrDigit() }.take(15)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.company_gstin_label)) },
          placeholder = { Text("Leave blank if not GST registered") },
          supportingText = {
            Text(
              text = "Shown on invoices & PDFs only when entered here.",
              fontSize = 11.sp,
              color = TextSecondarySlate
            )
          },
          leadingIcon = { Icon(Icons.Default.Receipt, contentDescription = null, tint = Color(0xFFD97706)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_gstin_input")
        )

        OutlinedTextField(
          value = panNumber,
          onValueChange = {
            panNumber = it.uppercase(Locale.ROOT).filter { ch -> ch.isLetterOrDigit() }.take(10)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.company_pan_label)) },
          placeholder = { Text("e.g. AABCU9603R") },
          leadingIcon = { Icon(Icons.Default.AccountBalance, contentDescription = null, tint = Color(0xFFD97706)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_pan_input")
        )

        Text(
          text = "Default Passenger Transport GST Slab",
          fontSize = 12.sp,
          fontWeight = FontWeight.Bold,
          color = TextSecondarySlate
        )
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          GST_RATES.forEach { rate ->
            val selected = gstPercent == rate
            FilterChip(
              selected = selected,
              onClick = {
                gstPercent = rate
                formError = null
                savedMessage = null
              },
              label = {
                Text(
                  text = "$rate%",
                  fontSize = 12.sp,
                  fontWeight = FontWeight.ExtraBold
                )
              },
              colors = FilterChipDefaults.filterChipColors(
                selectedContainerColor = Color(0xFFD97706),
                selectedLabelColor = Color.White,
                containerColor = Color(0xFFFFFBEB),
                labelColor = Color(0xFF92400E)
              ),
              modifier = Modifier
                .weight(1f)
                .testTag("company_reg_gst_rate_$rate")
            )
          }
        }
      }

      // ================================================================
      // SECTION 6: INVOICE PREFIX
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "6",
        title = "Invoice Prefix",
        icon = Icons.Default.ReceiptLong,
        accentColor = Color(0xFF2563EB)
      ) {
        OutlinedTextField(
          value = invoicePrefix,
          onValueChange = { raw ->
            invoicePrefix = raw.uppercase(Locale.ROOT)
              .filter { it.isLetterOrDigit() || it == '-' }
              .take(10)
            formError = null
            savedMessage = null
          },
          label = { Text(stringResource(R.string.invoice_prefix_label)) },
          placeholder = { Text("e.g. INV, RT, STC") },
          leadingIcon = { Icon(Icons.Default.ReceiptLong, contentDescription = null, tint = Color(0xFF2563EB)) },
          singleLine = true,
          keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Characters),
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_invoice_prefix_input")
        )

        Surface(
          color = Color(0xFFEFF6FF),
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, Color(0xFFBFDBFE)),
          modifier = Modifier.fillMaxWidth()
        ) {
          Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
          ) {
            Text(
              text = "Live Invoice Preview",
              fontSize = 11.5.sp,
              fontWeight = FontWeight.SemiBold,
              color = TextSecondarySlate
            )
            Text(
              text = "$previewPrefix-$currentYear-1001",
              fontSize = 13.sp,
              fontWeight = FontWeight.ExtraBold,
              color = Color(0xFF1D4ED8),
              modifier = Modifier.testTag("company_reg_invoice_preview")
            )
          }
        }
      }

      // ================================================================
      // SECTION 7: COMPANY LOGO
      // ================================================================
      RegistrationSectionBlock(
        stepNumber = "7",
        title = "Company Logo",
        icon = Icons.Default.Image,
        accentColor = Color(0xFF0D9488)
      ) {
        Row(
          modifier = Modifier.fillMaxWidth(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
          Box(
            modifier = Modifier
              .size(76.dp)
              .clip(RoundedCornerShape(14.dp))
              .background(Color(0xFFF0FDFA))
              .border(1.5.dp, Color(0xFF99F6E4), RoundedCornerShape(14.dp))
              .testTag("company_reg_logo_preview"),
            contentAlignment = Alignment.Center
          ) {
            if (logoBitmap != null) {
              Image(
                bitmap = logoBitmap,
                contentDescription = "Uploaded Company Logo",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
              )
            } else {
              Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(
                  imageVector = Icons.Default.Image,
                  contentDescription = "No logo uploaded",
                  tint = Color(0xFF0D9488),
                  modifier = Modifier.size(26.dp)
                )
                Text(
                  text = "Logo",
                  fontSize = 10.sp,
                  fontWeight = FontWeight.Bold,
                  color = Color(0xFF0F766E)
                )
              }
            }
          }

          Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
          ) {
            Text(
              text = if (logoBitmap != null) "Company logo ready for invoices & profile" else "Upload your travel agency logo (PNG / JPG)",
              fontSize = 12.sp,
              color = TextSecondarySlate,
              lineHeight = 16.sp
            )
            Row(
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalAlignment = Alignment.CenterVertically
            ) {
              Button(
                onClick = {
                  logoPickerLauncher.launch(
                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                  )
                },
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0D9488)),
                shape = RoundedCornerShape(10.dp),
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                modifier = Modifier
                  .heightIn(min = 48.dp)
                  .testTag("company_reg_upload_logo_button")
              ) {
                Icon(
                  imageVector = Icons.Default.Upload,
                  contentDescription = null,
                  tint = Color.White,
                  modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                  text = if (logoBitmap != null) {
                    stringResource(R.string.change_logo_button)
                  } else {
                    stringResource(R.string.upload_logo_button)
                  },
                  fontSize = 12.5.sp,
                  fontWeight = FontWeight.Bold,
                  color = Color.White
                )
              }

              if (logoBitmap != null) {
                OutlinedButton(
                  onClick = {
                    companyLogoPath = ""
                    logoPreviewVersion++
                    savedMessage = null
                  },
                  shape = RoundedCornerShape(10.dp),
                  border = BorderStroke(1.dp, KpiRedIcon),
                  contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
                  modifier = Modifier
                    .heightIn(min = 48.dp)
                    .testTag("company_reg_remove_logo_button")
                ) {
                  Icon(
                    imageVector = Icons.Default.DeleteOutline,
                    contentDescription = "Remove Company Logo",
                    tint = KpiRedIcon,
                    modifier = Modifier.size(16.dp)
                  )
                  Spacer(modifier = Modifier.width(4.dp))
                  Text(
                    text = stringResource(R.string.remove_logo_button),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = KpiRedIcon
                  )
                }
              }
            }
          }
        }
      }

      // Optional Subscription Plan & Payment Section (Subscription screen only)
      if (showPaymentSection) {
        HorizontalDivider(color = CardBorder)

        Text(
          text = "Selected Subscription Plan",
          fontWeight = FontWeight.Bold,
          fontSize = 13.sp,
          color = TextPrimaryDark
        )
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          SubscriptionStore.PLANS.forEach { plan ->
            val isSelected = plan.id == selectedPlan.id
            Surface(
              color = if (isSelected) SidebarActiveBlue else Color(0xFFF1F5FF),
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(
                width = if (isSelected) 1.5.dp else 1.dp,
                color = if (isSelected) SidebarActiveBlue else CardBorder
              ),
              modifier = Modifier
                .weight(1f)
                .heightIn(min = 48.dp)
                .clip(RoundedCornerShape(12.dp))
                .clickable {
                  onSelectPlan(plan.id)
                  formError = null
                }
                .testTag("company_reg_plan_${plan.id.lowercase()}")
            ) {
              Column(
                modifier = Modifier.padding(horizontal = 6.dp, vertical = 8.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
              ) {
                Text(
                  text = plan.name.replace(" Plan", ""),
                  color = if (isSelected) Color.White else TextPrimaryDark,
                  fontSize = 11.5.sp,
                  fontWeight = FontWeight.Bold,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis
                )
                Text(
                  text = "₹${plan.priceInr}",
                  color = if (isSelected) Color.White else SidebarActiveBlue,
                  fontSize = 13.sp,
                  fontWeight = FontWeight.ExtraBold
                )
              }
            }
          }
        }

        Text(
          text = "Payment Method",
          fontWeight = FontWeight.Bold,
          fontSize = 13.sp,
          color = TextPrimaryDark
        )
        Row(
          modifier = Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          paymentMethods.forEach { method ->
            val isSelected = paymentMethod == method
            Surface(
              color = if (isSelected) Color(0xFF059669) else Color(0xFFF6F9FF),
              shape = RoundedCornerShape(10.dp),
              border = BorderStroke(
                width = if (isSelected) 1.5.dp else 1.dp,
                color = if (isSelected) Color(0xFF059669) else CardBorder
              ),
              modifier = Modifier
                .weight(1f)
                .heightIn(min = 48.dp)
                .clip(RoundedCornerShape(10.dp))
                .clickable {
                  paymentMethod = method
                  formError = null
                }
                .testTag("company_reg_payment_${method.lowercase().replace(" ", "_")}")
            ) {
              Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.padding(horizontal = 8.dp, vertical = 10.dp)
              ) {
                Text(
                  text = method,
                  color = if (isSelected) Color.White else TextPrimaryDark,
                  fontSize = 12.sp,
                  fontWeight = FontWeight.Bold,
                  maxLines = 1,
                  overflow = TextOverflow.Ellipsis
                )
              }
            }
          }
        }

        Surface(
          color = Color(0xFFF0F6FF),
          shape = RoundedCornerShape(12.dp),
          border = BorderStroke(1.dp, Color(0xFFBFDBFE)),
          modifier = Modifier.fillMaxWidth()
        ) {
          Row(
            modifier = Modifier
              .fillMaxWidth()
              .padding(horizontal = 14.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
          ) {
            Column(modifier = Modifier.weight(1f)) {
              Text(
                text = "${selectedPlan.name} (${selectedPlan.durationDays} days)",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 13.5.sp,
                color = TextPrimaryDark
              )
              Text(
                text = "Pay via $paymentMethod",
                fontSize = 12.sp,
                color = TextSecondarySlate
              )
            }
            Text(
              text = "₹${selectedPlan.priceInr}",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 22.sp,
              color = Color(0xFF059669)
            )
          }
        }
      }

      // Validation Error Banner
      if (!formError.isNullOrBlank()) {
        Surface(
          color = KpiRedBg,
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.35f)),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_error")
        ) {
          Text(
            text = formError ?: "",
            color = KpiRedIcon,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(10.dp)
          )
        }
      }

      // Saved Success Banner (Settings mode)
      if (!savedMessage.isNullOrBlank()) {
        Surface(
          color = KpiGreenBg,
          shape = RoundedCornerShape(10.dp),
          border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.35f)),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("company_reg_saved_banner")
        ) {
          Row(
            modifier = Modifier.padding(10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Icon(
              imageVector = Icons.Default.CheckCircle,
              contentDescription = null,
              tint = KpiGreenIcon,
              modifier = Modifier.size(16.dp)
            )
            Text(
              text = savedMessage ?: "",
              color = KpiGreenIcon,
              fontSize = 12.sp,
              fontWeight = FontWeight.Bold
            )
          }
        }
      }

      // Primary Submit CTA
      if (showPaymentSection) {
        Button(
          onClick = {
            val registration = buildValidatedRegistration() ?: return@Button
            onRegisterAndPay(registration, selectedPlan.id)
          },
          colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
          shape = RoundedCornerShape(14.dp),
          contentPadding = PaddingValues(vertical = 15.dp),
          modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 52.dp)
            .testTag("company_register_pay_button")
        ) {
          Icon(
            imageVector = Icons.Default.Payments,
            contentDescription = null,
            tint = Color.White,
            modifier = Modifier.size(20.dp)
          )
          Spacer(modifier = Modifier.width(8.dp))
          Text(
            text = "${stringResource(R.string.register_and_pay_button)} — ₹${selectedPlan.priceInr}",
            fontSize = 15.sp,
            fontWeight = FontWeight.ExtraBold,
            color = Color.White
          )
        }

        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(6.dp),
          modifier = Modifier.align(Alignment.CenterHorizontally)
        ) {
          Icon(
            imageVector = Icons.Default.CheckCircle,
            contentDescription = null,
            tint = KpiGreenIcon,
            modifier = Modifier.size(14.dp)
          )
          Text(
            text = "Saves full travel company profile & activates plan immediately",
            fontSize = 11.5.sp,
            color = TextSecondarySlate
          )
        }
      } else {
        Column(
          modifier = Modifier.fillMaxWidth(),
          verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
          Button(
            onClick = {
              val registration = buildValidatedRegistration() ?: return@Button
              onSaveOnly?.invoke(registration)
              savedMessage = "Travel Company Registration saved successfully!"
            },
            colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
            shape = RoundedCornerShape(12.dp),
            contentPadding = PaddingValues(vertical = 14.dp),
            modifier = Modifier
              .fillMaxWidth()
              .heightIn(min = 50.dp)
              .testTag("save_settings_button")
          ) {
            Icon(
              imageVector = Icons.Default.Save,
              contentDescription = null,
              tint = Color.White,
              modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
              text = stringResource(R.string.save_company_registration_button),
              fontSize = 14.5.sp,
              fontWeight = FontWeight.ExtraBold,
              color = Color.White
            )
          }

          if (onSignOut != null) {
            OutlinedButton(
              onClick = onSignOut,
              shape = RoundedCornerShape(12.dp),
              border = BorderStroke(1.dp, KpiRedIcon),
              contentPadding = PaddingValues(vertical = 12.dp),
              modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .testTag("sign_out_button")
            ) {
              Icon(
                imageVector = Icons.Default.Logout,
                contentDescription = null,
                tint = KpiRedIcon,
                modifier = Modifier.size(16.dp)
              )
              Spacer(modifier = Modifier.width(6.dp))
              Text("Sign Out", color = KpiRedIcon, fontWeight = FontWeight.Bold)
            }
          }
        }
      }
    }
  }
}

@Composable
private fun RegistrationSectionBlock(
  stepNumber: String,
  title: String,
  icon: ImageVector,
  accentColor: Color,
  content: @Composable () -> Unit,
) {
  Surface(
    color = Color(0xFFFAFBFD),
    shape = RoundedCornerShape(14.dp),
    border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
    modifier = Modifier.fillMaxWidth()
  ) {
    Column(
      modifier = Modifier
        .fillMaxWidth()
        .padding(14.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp)
      ) {
        Box(
          modifier = Modifier
            .size(24.dp)
            .clip(CircleShape)
            .background(accentColor),
          contentAlignment = Alignment.Center
        ) {
          Text(
            text = stepNumber,
            color = Color.White,
            fontSize = 11.5.sp,
            fontWeight = FontWeight.ExtraBold
          )
        }
        Icon(
          imageVector = icon,
          contentDescription = null,
          tint = accentColor,
          modifier = Modifier.size(17.dp)
        )
        Text(
          text = title,
          fontSize = 14.sp,
          fontWeight = FontWeight.ExtraBold,
          color = TextPrimaryDark
        )
      }
      content()
    }
  }
}
