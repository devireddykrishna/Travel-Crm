package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.ManageAccounts
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PersonAdd
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.auth.EmailAuthStore
import com.example.auth.TeamUserAccount
import com.example.auth.UserAccountsStore
import com.example.ui.theme.CardBorder
import com.example.ui.theme.CardSurface
import com.example.ui.theme.KpiAmberBg
import com.example.ui.theme.KpiAmberIcon
import com.example.ui.theme.KpiGreenBg
import com.example.ui.theme.KpiGreenIcon
import com.example.ui.theme.KpiPurpleBg
import com.example.ui.theme.KpiPurpleIcon
import com.example.ui.theme.KpiRedBg
import com.example.ui.theme.KpiRedIcon
import com.example.ui.theme.SidebarActiveBlue
import com.example.ui.theme.TextPrimaryDark
import com.example.ui.theme.TextSecondarySlate
import java.util.UUID

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun UserAccountsAndRolesCard(
  adminEmail: String,
  teamUsers: List<TeamUserAccount>,
  onSaveUser: (TeamUserAccount, String) -> Unit,
  onToggleUserStatus: (TeamUserAccount) -> Unit,
  onDeleteUser: (String) -> Unit,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  var showUserForm by remember { mutableStateOf(false) }
  var editingUser by remember { mutableStateOf<TeamUserAccount?>(null) }
  var fullNameInput by remember { mutableStateOf("") }
  var emailInput by remember { mutableStateOf("") }
  var phoneInput by remember { mutableStateOf("") }
  var defaultPasswordInput by remember { mutableStateOf("") }
  var showDefaultPassword by remember { mutableStateOf(false) }
  var selectedRole by remember { mutableStateOf("Booking Operator") }
  var selectedStatus by remember { mutableStateOf("Active") }
  var formError by remember { mutableStateOf<String?>(null) }

  fun openNewUserForm() {
    editingUser = null
    fullNameInput = ""
    emailInput = ""
    phoneInput = ""
    defaultPasswordInput = ""
    showDefaultPassword = false
    selectedRole = "Booking Operator"
    selectedStatus = "Active"
    formError = null
    showUserForm = true
  }

  fun openEditUserForm(user: TeamUserAccount) {
    editingUser = user
    fullNameInput = user.fullName
    emailInput = user.email
    phoneInput = user.phone
    defaultPasswordInput = ""
    showDefaultPassword = false
    selectedRole = user.role.ifBlank { "Booking Operator" }
    selectedStatus = user.status.ifBlank { "Active" }
    formError = null
    showUserForm = true
  }

  Card(
    shape = RoundedCornerShape(18.dp),
    colors = CardDefaults.cardColors(containerColor = CardSurface),
    border = BorderStroke(1.dp, CardBorder),
    elevation = CardDefaults.cardElevation(defaultElevation = 3.dp),
    modifier = modifier
      .fillMaxWidth()
      .testTag("settings_user_accounts_card")
  ) {
    Column(
      modifier = Modifier.padding(18.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
      Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
      ) {
        Row(
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(10.dp),
          modifier = Modifier.weight(1f)
        ) {
          Box(
            modifier = Modifier
              .size(38.dp)
              .clip(RoundedCornerShape(10.dp))
              .background(Color(0xFF7C3AED)),
            contentAlignment = Alignment.Center
          ) {
            Icon(
              imageVector = Icons.Default.ManageAccounts,
              contentDescription = null,
              tint = Color.White,
              modifier = Modifier.size(20.dp)
            )
          }
          Column {
            Text(
              text = "User Accounts & Access Roles",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 15.sp,
              color = TextPrimaryDark
            )
            Text(
              text = "${teamUsers.size + 1} Account${if (teamUsers.isEmpty()) "" else "s"} configured",
              fontSize = 12.sp,
              color = TextSecondarySlate
            )
          }
        }

        Button(
          onClick = {
            if (showUserForm && editingUser == null) {
              showUserForm = false
            } else {
              openNewUserForm()
            }
          },
          colors = ButtonDefaults.buttonColors(containerColor = SidebarActiveBlue),
          shape = RoundedCornerShape(10.dp),
          modifier = Modifier.testTag("add_new_user_button")
        ) {
          Icon(
            imageVector = Icons.Default.PersonAdd,
            contentDescription = "Add New User",
            modifier = Modifier.size(16.dp)
          )
          Spacer(modifier = Modifier.width(6.dp))
          Text(
            text = if (showUserForm && editingUser == null) "Close" else "New User",
            fontWeight = FontWeight.Bold,
            fontSize = 12.sp
          )
        }
      }

      if (showUserForm) {
        val fieldColors = OutlinedTextFieldDefaults.colors(
          focusedBorderColor = SidebarActiveBlue,
          unfocusedBorderColor = Color(0xFFCBD9F3),
          focusedContainerColor = Color.White,
          unfocusedContainerColor = Color(0xFFF6F9FF)
        )

        Surface(
          color = Color(0xFFF5F8FF),
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.2.dp, Color(0xFFBFD6F6)),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("new_user_form_card")
        ) {
          Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
          ) {
            Text(
              text = if (editingUser != null) "Edit User Account & Role" else "Add New User Account",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 14.sp,
              color = SidebarActiveBlue
            )

            OutlinedTextField(
              value = fullNameInput,
              onValueChange = {
                fullNameInput = capitalizeFirstAlphabet(it)
                formError = null
              },
              label = { Text("Full Name *") },
              keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words),
              shape = RoundedCornerShape(12.dp),
              colors = fieldColors,
              singleLine = true,
              modifier = Modifier
                .fillMaxWidth()
                .testTag("new_user_name_input")
            )

            OutlinedTextField(
              value = emailInput,
              onValueChange = {
                emailInput = it.trim()
                formError = null
              },
              label = { Text("Email Address *") },
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
              shape = RoundedCornerShape(12.dp),
              colors = fieldColors,
              singleLine = true,
              modifier = Modifier
                .fillMaxWidth()
                .testTag("new_user_email_input")
            )

            OutlinedTextField(
              value = phoneInput,
              onValueChange = { phoneInput = it },
              label = { Text("Mobile Number") },
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
              shape = RoundedCornerShape(12.dp),
              colors = fieldColors,
              singleLine = true,
              modifier = Modifier
                .fillMaxWidth()
                .testTag("new_user_phone_input")
            )

            OutlinedTextField(
              value = defaultPasswordInput,
              onValueChange = {
                defaultPasswordInput = it
                formError = null
              },
              label = {
                Text(
                  if (editingUser == null) "Default Password * (min 6 chars)"
                  else "Reset Default Password (optional)"
                )
              },
              placeholder = {
                Text(
                  if (editingUser == null) "Assign initial login password"
                  else "Leave blank to keep current password"
                )
              },
              leadingIcon = {
                Icon(
                  imageVector = Icons.Default.Lock,
                  contentDescription = null,
                  tint = SidebarActiveBlue
                )
              },
              trailingIcon = {
                IconButton(
                  onClick = { showDefaultPassword = !showDefaultPassword },
                  modifier = Modifier.size(48.dp)
                ) {
                  Icon(
                    imageVector = if (showDefaultPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                    contentDescription = if (showDefaultPassword) "Hide default password" else "Show default password",
                    tint = TextSecondarySlate
                  )
                }
              },
              visualTransformation = if (showDefaultPassword) VisualTransformation.None else PasswordVisualTransformation(),
              keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
              shape = RoundedCornerShape(12.dp),
              colors = fieldColors,
              singleLine = true,
              modifier = Modifier
                .fillMaxWidth()
                .testTag("new_user_password_input")
            )
            Text(
              text = "The user will be required to set a new password immediately after their first login.",
              fontSize = 11.sp,
              color = TextSecondarySlate
            )

            Text(
              text = "Select Access Role",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 12.sp,
              color = TextPrimaryDark
            )

            FlowRow(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
              UserAccountsStore.AVAILABLE_ROLES.forEach { (roleName, _) ->
                val isSelected = selectedRole.equals(roleName, ignoreCase = true)
                FilterChip(
                  selected = isSelected,
                  onClick = { selectedRole = roleName },
                  label = {
                    Text(
                      text = roleName,
                      fontSize = 11.5.sp,
                      fontWeight = FontWeight.Bold
                    )
                  },
                  colors = FilterChipDefaults.filterChipColors(
                    selectedContainerColor = Color(0xFF7C3AED),
                    selectedLabelColor = Color.White,
                    containerColor = Color.White,
                    labelColor = TextPrimaryDark
                  ),
                  modifier = Modifier.testTag("role_chip_${roleName.lowercase().replace(" ", "_")}")
                )
              }
            }

            Text(
              text = UserAccountsStore.rolePermissionSummary(selectedRole),
              fontSize = 11.5.sp,
              color = TextSecondarySlate
            )

            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp),
              verticalAlignment = Alignment.CenterVertically
            ) {
              Text(
                text = "Status:",
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                color = TextPrimaryDark
              )
              listOf("Active", "Inactive").forEach { st ->
                val isSel = selectedStatus == st
                FilterChip(
                  selected = isSel,
                  onClick = { selectedStatus = st },
                  label = { Text(st, fontSize = 11.5.sp, fontWeight = FontWeight.Bold) },
                  colors = FilterChipDefaults.filterChipColors(
                    selectedContainerColor = if (st == "Active") KpiGreenIcon else KpiRedIcon,
                    selectedLabelColor = Color.White,
                    containerColor = Color.White,
                    labelColor = TextPrimaryDark
                  )
                )
              }
            }

            if (!formError.isNullOrBlank()) {
              Surface(
                color = KpiRedBg,
                shape = RoundedCornerShape(8.dp),
                border = BorderStroke(1.dp, KpiRedIcon.copy(alpha = 0.4f)),
                modifier = Modifier.fillMaxWidth()
              ) {
                Text(
                  text = formError!!,
                  color = KpiRedIcon,
                  fontSize = 12.sp,
                  fontWeight = FontWeight.Bold,
                  modifier = Modifier.padding(10.dp)
                )
              }
            }

            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
              Button(
                onClick = {
                  val cleanName = capitalizeFirstAlphabet(fullNameInput.trim())
                  val cleanEmail = emailInput.trim().lowercase()
                  val cleanPhone = phoneInput.trim()
                  val pwd = defaultPasswordInput
                  val isNewUser = editingUser == null
                  when {
                    cleanName.isEmpty() -> {
                      formError = "Please enter the user's full name."
                    }
                    cleanEmail.isEmpty() || !cleanEmail.contains("@") -> {
                      formError = "Please enter a valid email address."
                    }
                    cleanEmail.equals(adminEmail.trim(), ignoreCase = true) -> {
                      formError = "This email is already assigned to the primary Administrator."
                    }
                    teamUsers.any {
                      it.email.equals(cleanEmail, ignoreCase = true) && it.id != editingUser?.id
                    } -> {
                      formError = "A user account with this email already exists."
                    }
                    isNewUser && pwd.length < 6 -> {
                      formError = "Please assign a default password of at least 6 characters."
                    }
                    !isNewUser && pwd.isNotEmpty() && pwd.length < 6 -> {
                      formError = "Reset password must be at least 6 characters."
                    }
                    else -> {
                      val requiresReset = if (pwd.isNotEmpty()) true else (editingUser?.mustChangePassword ?: false)
                      val payload = TeamUserAccount(
                        id = editingUser?.id ?: "usr_${UUID.randomUUID().toString().take(8)}",
                        fullName = cleanName,
                        email = cleanEmail,
                        phone = cleanPhone,
                        role = selectedRole,
                        status = selectedStatus,
                        createdAtMillis = editingUser?.createdAtMillis ?: System.currentTimeMillis(),
                        mustChangePassword = requiresReset
                      )
                      onSaveUser(payload, pwd)
                      showUserForm = false
                      editingUser = null
                      defaultPasswordInput = ""
                      formError = null
                    }
                  }
                },
                colors = ButtonDefaults.buttonColors(containerColor = KpiGreenIcon),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                  .weight(1f)
                  .testTag("save_new_user_button")
              ) {
                Text(
                  text = if (editingUser != null) "Update User" else "Save User",
                  fontWeight = FontWeight.Bold
                )
              }

              OutlinedButton(
                onClick = {
                  showUserForm = false
                  editingUser = null
                  formError = null
                },
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, CardBorder),
                modifier = Modifier.weight(0.7f)
              ) {
                Text("Cancel", color = TextPrimaryDark, fontWeight = FontWeight.Bold)
              }
            }
          }
        }
      }

      HorizontalDivider(color = CardBorder)

      // Primary Administrator account card
      Surface(
        color = Color(0xFFF6F9FF),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, Color(0xFFD5E1F7)),
        modifier = Modifier.fillMaxWidth()
      ) {
        Row(
          modifier = Modifier.padding(14.dp),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
          Box(
            modifier = Modifier
              .size(40.dp)
              .clip(RoundedCornerShape(10.dp))
              .background(SidebarActiveBlue),
            contentAlignment = Alignment.Center
          ) {
            Icon(Icons.Default.Person, contentDescription = null, tint = Color.White)
          }
          Column(modifier = Modifier.weight(1f)) {
            Text(
              text = "Administrator (Owner)",
              fontWeight = FontWeight.ExtraBold,
              fontSize = 14.sp,
              color = TextPrimaryDark
            )
            Text(
              text = adminEmail.ifBlank { "Signed-In User" },
              fontSize = 12.sp,
              color = SidebarActiveBlue,
              fontWeight = FontWeight.Bold
            )
            Text(
              text = "Full Access: Dashboard View, Bookings, Invoices, GST, Fleet & Settings",
              fontSize = 11.5.sp,
              color = TextSecondarySlate
            )
          }
          UserRoleStatusBadge("Active", KpiGreenBg, KpiGreenIcon)
        }
      }

      // Added team user accounts
      teamUsers.forEach { user ->
        val isUserActive = user.status.equals("Active", ignoreCase = true)
        Surface(
          color = Color.White,
          shape = RoundedCornerShape(14.dp),
          border = BorderStroke(1.dp, CardBorder),
          modifier = Modifier
            .fillMaxWidth()
            .testTag("team_user_card_${user.id}")
        ) {
          Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
          ) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              verticalAlignment = Alignment.CenterVertically,
              horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
              Box(
                modifier = Modifier
                  .size(38.dp)
                  .clip(RoundedCornerShape(10.dp))
                  .background(if (isUserActive) KpiPurpleBg else KpiAmberBg),
                contentAlignment = Alignment.Center
              ) {
                Icon(
                  imageVector = Icons.Default.Person,
                  contentDescription = null,
                  tint = if (isUserActive) KpiPurpleIcon else KpiAmberIcon,
                  modifier = Modifier.size(20.dp)
                )
              }
              Column(modifier = Modifier.weight(1f)) {
                Row(
                  verticalAlignment = Alignment.CenterVertically,
                  horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                  Text(
                    text = user.fullName,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = 14.sp,
                    color = TextPrimaryDark
                  )
                  UserRoleStatusBadge(user.role, KpiPurpleBg, KpiPurpleIcon)
                }
                Text(
                  text = buildString {
                    append(user.email)
                    if (user.phone.isNotBlank()) append(" • ${user.phone}")
                  },
                  fontSize = 12.sp,
                  color = SidebarActiveBlue,
                  fontWeight = FontWeight.Bold
                )
                Text(
                  text = UserAccountsStore.rolePermissionSummary(user.role),
                  fontSize = 11.5.sp,
                  color = TextSecondarySlate
                )
                if (EmailAuthStore.requiresPasswordChange(context, user.email)) {
                  Spacer(modifier = Modifier.height(4.dp))
                  UserRoleStatusBadge(
                    text = "Password Change Pending (1st Login)",
                    bg = KpiAmberBg,
                    fg = KpiAmberIcon
                  )
                }
              }
              UserRoleStatusBadge(
                text = if (isUserActive) "Active" else "Inactive",
                bg = if (isUserActive) KpiGreenBg else KpiRedBg,
                fg = if (isUserActive) KpiGreenIcon else KpiRedIcon
              )
            }

            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.End,
              verticalAlignment = Alignment.CenterVertically
            ) {
              OutlinedButton(
                onClick = { onToggleUserStatus(user) },
                shape = RoundedCornerShape(8.dp),
                border = BorderStroke(1.dp, if (isUserActive) KpiAmberIcon else KpiGreenIcon),
                modifier = Modifier.height(34.dp)
              ) {
                Text(
                  text = if (isUserActive) "Deactivate" else "Activate",
                  fontSize = 11.sp,
                  fontWeight = FontWeight.Bold,
                  color = if (isUserActive) KpiAmberIcon else KpiGreenIcon
                )
              }
              Spacer(modifier = Modifier.width(6.dp))
              IconButton(
                onClick = { openEditUserForm(user) },
                modifier = Modifier.size(40.dp)
              ) {
                Icon(
                  imageVector = Icons.Default.Edit,
                  contentDescription = "Edit ${user.fullName}",
                  tint = SidebarActiveBlue,
                  modifier = Modifier.size(18.dp)
                )
              }
              IconButton(
                onClick = { onDeleteUser(user.id) },
                modifier = Modifier.size(40.dp)
              ) {
                Icon(
                  imageVector = Icons.Default.Delete,
                  contentDescription = "Remove ${user.fullName}",
                  tint = KpiRedIcon,
                  modifier = Modifier.size(18.dp)
                )
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun UserRoleStatusBadge(
  text: String,
  bg: Color,
  fg: Color,
) {
  Surface(
    color = bg,
    shape = RoundedCornerShape(50),
    border = BorderStroke(1.dp, fg.copy(alpha = 0.25f))
  ) {
    Text(
      text = text,
      color = fg,
      fontSize = 11.sp,
      fontWeight = FontWeight.ExtraBold,
      modifier = Modifier.padding(horizontal = 9.dp, vertical = 3.dp)
    )
  }
}
