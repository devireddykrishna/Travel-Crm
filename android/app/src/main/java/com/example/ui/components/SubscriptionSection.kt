package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.auth.CompanyRegistration
import com.example.auth.SubscriptionPlan
import com.example.auth.SubscriptionStatus
import com.example.auth.SubscriptionStore
import com.example.ui.theme.CardBorder
import com.example.ui.theme.CardSurface
import com.example.ui.theme.KpiAmberIcon
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.KpiRedBg
import com.example.ui.theme.KpiRedIcon
import com.example.ui.theme.NewBookingGreen
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate

@Composable
fun SubscriptionModuleContent(
  subscriptionStatus: SubscriptionStatus?,
  hasActiveAccess: Boolean,
  gateErrorMessage: String?,
  userLabel: String,
  companyRegistration: CompanyRegistration? = null,
  defaultAgencyName: String = "",
  defaultAgencyGstin: String = "",
  defaultGstPercent: Int = 5,
  onBackToDashboard: () -> Unit,
  onRedeemTrialCoupon: (String) -> String?,
  onActivatePlan: (String) -> Unit,
  onRegisterCompanyAndPay: (CompanyRegistration, String) -> Unit = { _, planId -> onActivatePlan(planId) },
  onSignOut: () -> Unit,
) {
  var couponInput by remember { mutableStateOf("") }
  var localCouponError by remember { mutableStateOf<String?>(null) }
  var localSuccessBanner by remember { mutableStateOf<String?>(null) }
  var selectedPlanId by remember(companyRegistration, subscriptionStatus) {
    val initialPlan = companyRegistration?.selectedPlanId
      ?.takeIf { id -> SubscriptionStore.PLANS.any { it.id == id } }
      ?: subscriptionStatus?.planId?.takeIf { id -> SubscriptionStore.PLANS.any { it.id == id } }
      ?: SubscriptionStore.PLANS.first().id
    mutableStateOf(initialPlan)
  }
  val selectedPlan = SubscriptionStore.PLANS.firstOrNull { it.id == selectedPlanId }
    ?: SubscriptionStore.PLANS.first()

  if (hasActiveAccess) {
    CrmModuleSectionHeader(
      title = "Subscription Plans",
      subtitle = "",
      onBackToDashboard = onBackToDashboard
    )
  } else {
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(bottom = 16.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically
    ) {
      Column(modifier = Modifier.weight(1f)) {
        Text(
          text = "Activate FleetCRM Access",
          style = MaterialTheme.typography.titleLarge,
          color = Color.White,
          fontWeight = FontWeight.ExtraBold
        )
        Text(
          text = "Enter coupon Demo1day for 1-day free trial or select a plan",
          color = Color.White.copy(alpha = 0.88f),
          fontSize = 12.sp
        )
      }
      Spacer(modifier = Modifier.width(8.dp))
      OutlinedButton(
        onClick = onSignOut,
        shape = RoundedCornerShape(10.dp),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.65f)),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp),
        modifier = Modifier.testTag("subscription_sign_out_button")
      ) {
        Icon(Icons.Default.Logout, contentDescription = "Sign Out", modifier = Modifier.size(16.dp))
        Spacer(modifier = Modifier.width(5.dp))
        Text("Sign Out", fontSize = 12.sp, fontWeight = FontWeight.Bold)
      }
    }
  }

  Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
    // Active Plan / Trial Status Banner OR Locked Gate Banner
    Card(
      shape = RoundedCornerShape(18.dp),
      colors = CardDefaults.cardColors(containerColor = CardSurface),
      border = BorderStroke(
        width = 1.5.dp,
        color = if (hasActiveAccess) KpiGreenIcon.copy(alpha = 0.45f) else Color(0xFFF59E0B).copy(alpha = 0.55f)
      ),
      elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
      modifier = Modifier.fillMaxWidth()
    ) {
      Row(
        modifier = Modifier
          .fillMaxWidth()
          .background(
            Brush.horizontalGradient(
              colors = if (hasActiveAccess) {
                listOf(Color(0xFFECFDF5), Color(0xFFF0FDF4))
              } else {
                listOf(Color(0xFFFFFBEB), Color(0xFFFEF3C7))
              }
            )
          )
          .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
      ) {
        Box(
          modifier = Modifier
            .size(44.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(if (hasActiveAccess) KpiGreenIcon else KpiAmberIcon),
          contentAlignment = Alignment.Center
        ) {
          Icon(
            imageVector = if (hasActiveAccess) Icons.Default.Verified else Icons.Default.Lock,
            contentDescription = null,
            tint = Color.White,
            modifier = Modifier.size(24.dp)
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
          if (hasActiveAccess && subscriptionStatus != null) {
            Text(
              text = "ACTIVE: ${subscriptionStatus.planName}",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 14.sp,
              color = Color(0xFF065F46)
            )
            Text(
              text = "${SubscriptionStore.formatRemaining(subscriptionStatus.expiresAtMillis)} • Valid until ${SubscriptionStore.formatExpiryDate(subscriptionStatus.expiresAtMillis)}",
              fontSize = 12.sp,
              color = Color(0xFF047857)
            )
          } else {
            val expiredLabel = if (subscriptionStatus != null) "Subscription / Trial Expired" else "Free Trial or Subscription Required"
            Text(
              text = expiredLabel,
              fontWeight = FontWeight.ExtraBold,
              fontSize = 14.sp,
              color = Color(0xFF92400E)
            )
            Text(
              text = "Account $userLabel — Enter coupon code Demo1day below for a 1-day free trial of the SaaS platform, or choose a plan.",
              fontSize = 12.sp,
              color = Color(0xFFB45309)
            )
          }
        }
      }
    }

    if (!gateErrorMessage.isNullOrBlank()) {
      Surface(
        color = KpiRedBg,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.35f)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Text(
          text = gateErrorMessage,
          color = KpiRedIcon,
          fontSize = 12.5.sp,
          fontWeight = FontWeight.Bold,
          modifier = Modifier.padding(12.dp)
        )
      }
    }

    if (!localSuccessBanner.isNullOrBlank()) {
      Surface(
        color = KpiGreenBg,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, KpiGreenIcon.copy(alpha = 0.35f)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Text(
          text = localSuccessBanner ?: "",
          color = KpiGreenIcon,
          fontSize = 12.5.sp,
          fontWeight = FontWeight.Bold,
          modifier = Modifier.padding(12.dp)
        )
      }
    }

    // 1-Day Free Trial Plan Card (₹0 with Coupon Code Demo1day)
    Card(
      shape = RoundedCornerShape(18.dp),
      colors = CardDefaults.cardColors(containerColor = CardSurface),
      border = BorderStroke(2.dp, Color(0xFF0EA5E9)),
      elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
      modifier = Modifier
        .fillMaxWidth()
        .testTag("subscription_plan_card_trial_1_day")
    ) {
      Column(
        modifier = Modifier.padding(18.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
      ) {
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
                .size(40.dp)
                .clip(RoundedCornerShape(11.dp))
                .background(Color(0xFF0EA5E9)),
              contentAlignment = Alignment.Center
            ) {
              Icon(
                imageVector = Icons.Default.LocalOffer,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(21.dp)
              )
            }
            Column {
              Text(
                text = "1-Day Free Trial Plan",
                fontWeight = FontWeight.ExtraBold,
                fontSize = 17.sp,
                color = TextPrimaryDark
              )
              Text(
                text = "Coupon Code: Demo1day",
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFF0284C7)
              )
            }
          }
          Surface(
            color = if (hasActiveAccess && subscriptionStatus?.isTrial == true) KpiGreenIcon else Color(0xFF0EA5E9),
            shape = RoundedCornerShape(999.dp)
          ) {
            Text(
              text = if (hasActiveAccess && subscriptionStatus?.isTrial == true) "ACTIVE TRIAL" else "FREE TRIAL",
              color = Color.White,
              fontSize = 10.sp,
              fontWeight = FontWeight.ExtraBold,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
            )
          }
        }

        Row(
          verticalAlignment = Alignment.Bottom,
          horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
          Text(
            text = "₹0",
            fontSize = 30.sp,
            fontWeight = FontWeight.ExtraBold,
            color = Color(0xFF0284C7)
          )
          Text(
            text = "/ 1 day (24 hours free SaaS access)",
            fontSize = 13.sp,
            color = TextSecondarySlate,
            modifier = Modifier.padding(bottom = 5.dp)
          )
        }

        Column(verticalArrangement = Arrangement.spacedBy(5.dp)) {
          listOf(
            "Instant 24-hour trial access to all Travel CRM modules",
            "Create Bookings, Leads, Drivers, Vehicles & Tax Invoices",
            "Enter coupon code Demo1day below to unlock immediately"
          ).forEach { feature ->
            Row(
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
              Icon(
                imageVector = Icons.Default.CheckCircle,
                contentDescription = null,
                tint = Color(0xFF0EA5E9),
                modifier = Modifier.size(16.dp)
              )
              Text(
                text = feature,
                fontSize = 12.5.sp,
                color = TextPrimaryDark
              )
            }
          }
        }

        HorizontalDivider(color = CardBorder)

        val fieldColors = OutlinedTextFieldDefaults.colors(
          focusedBorderColor = SidebarActiveBlue,
          unfocusedBorderColor = Color(0xFFCBD9F3),
          focusedContainerColor = Color.White,
          unfocusedContainerColor = Color(0xFFF6F9FF)
        )

        OutlinedTextField(
          value = couponInput,
          onValueChange = {
            couponInput = it
            localCouponError = null
          },
          label = { Text("Enter Coupon Code (Demo1day)") },
          placeholder = { Text("Demo1day") },
          singleLine = true,
          shape = RoundedCornerShape(12.dp),
          colors = fieldColors,
          modifier = Modifier
            .fillMaxWidth()
            .testTag("trial_coupon_input")
        )

        if (!localCouponError.isNullOrBlank()) {
          Text(
            text = localCouponError ?: "",
            color = KpiRedIcon,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.testTag("trial_coupon_error")
          )
        }

        Button(
          onClick = {
            val error = onRedeemTrialCoupon(couponInput)
            if (error != null) {
              localCouponError = error
              localSuccessBanner = null
            } else {
              localCouponError = null
              localSuccessBanner = "1-Day Free Trial activated with coupon Demo1day!"
              couponInput = ""
            }
          },
          colors = ButtonDefaults.buttonColors(containerColor = NewBookingGreen),
          shape = RoundedCornerShape(12.dp),
          contentPadding = PaddingValues(vertical = 14.dp),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("apply_trial_coupon_button")
        ) {
          Icon(Icons.Default.Verified, contentDescription = null, modifier = Modifier.size(18.dp))
          Spacer(modifier = Modifier.width(8.dp))
          Text(
            text = "Apply Coupon & Start 1-Day Free Trial",
            fontWeight = FontWeight.ExtraBold,
            color = Color.White
          )
        }
      }
    }

    // Section heading for 3 paid plans
    Text(
      text = "Choose a SaaS Subscription Plan",
      fontWeight = FontWeight.ExtraBold,
      fontSize = 16.sp,
      color = TextPrimaryDark,
      modifier = Modifier.padding(top = 4.dp)
    )

    SubscriptionStore.PLANS.forEach { plan ->
      val isCurrentPlan = hasActiveAccess && subscriptionStatus?.planId == plan.id
      val isSelectedForCheckout = selectedPlan.id == plan.id
      SubscriptionPlanCard(
        plan = plan,
        isCurrentPlan = isCurrentPlan,
        isSelectedForCheckout = isSelectedForCheckout,
        onSelectPlan = {
          selectedPlanId = plan.id
          localCouponError = null
          localSuccessBanner = "${plan.name} (₹${plan.priceInr}) selected. Complete the Company Registration Form below and tap Register & Pay."
        }
      )
    }

    // Travel Company Registration Form + Register & Pay button
    CompanyRegistrationFormCard(
      existingRegistration = companyRegistration,
      defaultAgencyName = defaultAgencyName,
      defaultAgencyGstin = defaultAgencyGstin,
      userEmail = userLabel,
      userId = userLabel,
      defaultGstPercent = defaultGstPercent,
      selectedPlan = selectedPlan,
      onSelectPlan = { planId -> selectedPlanId = planId },
      onRegisterAndPay = { registration, planId ->
        onRegisterCompanyAndPay(registration, planId)
        localCouponError = null
        val plan = SubscriptionStore.PLANS.firstOrNull { it.id == planId }
        localSuccessBanner = "Company '${registration.companyName}' registered & ${plan?.name ?: "plan"} (₹${plan?.priceInr ?: 0}) activated!"
      }
    )

    if (hasActiveAccess) {
      OutlinedButton(
        onClick = onBackToDashboard,
        shape = RoundedCornerShape(12.dp),
        border = BorderStroke(1.dp, SidebarActiveBlue),
        contentPadding = PaddingValues(vertical = 13.dp),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("go_to_dashboard_from_subscription_button")
      ) {
        Text(
          text = "Continue to SaaS Dashboard",
          color = SidebarActiveBlue,
          fontWeight = FontWeight.ExtraBold
        )
      }
    }
  }
}

@Composable
private fun SubscriptionPlanCard(
  plan: SubscriptionPlan,
  isCurrentPlan: Boolean,
  isSelectedForCheckout: Boolean,
  onSelectPlan: () -> Unit,
) {
  val accentColor = when (plan.id) {
    "SIX_MONTHS_599" -> Color(0xFF7C3AED)
    "YEARLY_999" -> Color(0xFF059669)
    else -> SidebarActiveBlue
  }

  Card(
    shape = RoundedCornerShape(18.dp),
    colors = CardDefaults.cardColors(containerColor = CardSurface),
    border = BorderStroke(
      width = if (isSelectedForCheckout || plan.badge != null || isCurrentPlan) 2.dp else 1.dp,
      color = when {
        isCurrentPlan -> KpiGreenIcon
        isSelectedForCheckout -> accentColor
        plan.badge != null -> accentColor.copy(alpha = 0.65f)
        else -> CardBorder
      }
    ),
    elevation = CardDefaults.cardElevation(defaultElevation = 4.dp),
    modifier = Modifier
      .fillMaxWidth()
      .testTag("subscription_plan_card_${plan.id.lowercase()}")
  ) {
    Column(
      modifier = Modifier.padding(18.dp),
      verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
          Box(
            modifier = Modifier
              .size(34.dp)
              .clip(RoundedCornerShape(10.dp))
              .background(accentColor.copy(alpha = 0.14f)),
            contentAlignment = Alignment.Center
          ) {
            Icon(
              imageVector = Icons.Default.Star,
              contentDescription = null,
              tint = accentColor,
              modifier = Modifier.size(19.dp)
            )
          }
          Text(
            text = plan.name,
            fontWeight = FontWeight.ExtraBold,
            fontSize = 17.sp,
            color = TextPrimaryDark
          )
        }

        if (isCurrentPlan) {
          Surface(
            color = KpiGreenBg,
            shape = RoundedCornerShape(999.dp)
          ) {
            Text(
              text = "CURRENT PLAN",
              color = KpiGreenIcon,
              fontSize = 10.sp,
              fontWeight = FontWeight.ExtraBold,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
            )
          }
        } else if (plan.badge != null) {
          Surface(
            color = accentColor,
            shape = RoundedCornerShape(999.dp)
          ) {
            Text(
              text = plan.badge,
              color = Color.White,
              fontSize = 10.sp,
              fontWeight = FontWeight.ExtraBold,
              modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
            )
          }
        }
      }

      Row(
        verticalAlignment = Alignment.Bottom,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
      ) {
        Text(
          text = "₹${plan.priceInr}",
          fontSize = 30.sp,
          fontWeight = FontWeight.ExtraBold,
          color = accentColor
        )
        Text(
          text = plan.billingCycleLabel,
          fontSize = 13.sp,
          color = TextSecondarySlate,
          modifier = Modifier.padding(bottom = 5.dp)
        )
      }

      Text(
        text = plan.tagline,
        fontSize = 12.5.sp,
        color = TextSecondarySlate
      )

      HorizontalDivider(color = CardBorder)

      Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        plan.features.forEach { feature ->
          Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Icon(
              imageVector = Icons.Default.CheckCircle,
              contentDescription = null,
              tint = accentColor,
              modifier = Modifier.size(16.dp)
            )
            Text(
              text = feature,
              fontSize = 12.5.sp,
              color = TextPrimaryDark
            )
          }
        }
      }

      Spacer(modifier = Modifier.height(2.dp))

      Button(
        onClick = onSelectPlan,
        colors = ButtonDefaults.buttonColors(containerColor = accentColor),
        shape = RoundedCornerShape(12.dp),
        contentPadding = PaddingValues(vertical = 13.dp),
        modifier = Modifier
          .fillMaxWidth()
          .testTag("activate_plan_${plan.id.lowercase()}")
      ) {
        Text(
          text = when {
            isSelectedForCheckout -> "Selected for Registration — ₹${plan.priceInr}"
            isCurrentPlan -> "Select to Renew ${plan.name} (₹${plan.priceInr})"
            else -> "Select ${plan.name} — ₹${plan.priceInr}"
          },
          fontWeight = FontWeight.ExtraBold,
          color = Color.White
        )
      }
    }
  }
}
