package com.example.ui.components

data class CabOptionSpec(
  val category: String,
  val label: String,
  val models: List<String>,
)

val CAB_OPTION_SPECS: List<CabOptionSpec> = listOf(
  CabOptionSpec(
    category = "Sedan",
    label = "Sedan Cab - Swift Dzire / Amaze / Aura",
    models = listOf("Swift Dzire", "Amaze", "Aura")
  ),
  CabOptionSpec(
    category = "Compact SUVs",
    label = "Compact SUV - Fronx / Brezza / Venue",
    models = listOf("Fronx", "Brezza", "Venue")
  ),
  CabOptionSpec(
    category = "SUVs",
    label = "SUV Cab - Ertiga / Carens / Innova / Innova Crysta",
    models = listOf("Ertiga", "Carens", "Innova", "Innova Crysta")
  ),
  CabOptionSpec(
    category = "Tourist Travellers",
    label = "Tourist Traveller - Tempo Traveller (12/17 Seater)",
    models = listOf("Tempo Traveller 12 Seater", "Tempo Traveller 17 Seater", "Force Urbania")
  )
)

val SHARED_LEAD_TRIP_TYPES: List<String> = listOf(
  "One-Way Cab",
  "Round Trip",
  "Local Package",
  "4 Hours Rental",
  "8 Hours Rental",
  "10 Hours Rental",
  "Day Package",
  "Airport Transfer",
  "Outstation Package"
)

val SHARED_TRIP_DETAIL_PACKAGES: List<String> = SHARED_LEAD_TRIP_TYPES

val SHARED_LEAD_VEHICLE_PREFERENCES: List<String> = CAB_OPTION_SPECS.map { it.label }

fun cabOptionForCategory(rawCategory: String?): CabOptionSpec {
  val normalized = when {
    rawCategory.isNullOrBlank() -> "Sedan"
    rawCategory.equals("Sedans", ignoreCase = true) || rawCategory.contains("Sedan", ignoreCase = true) -> "Sedan"
    rawCategory.contains("Compact", ignoreCase = true) -> "Compact SUVs"
    rawCategory.contains("Traveller", ignoreCase = true) || rawCategory.contains("Tempo", ignoreCase = true) -> "Tourist Travellers"
    rawCategory.contains("SUV", ignoreCase = true) -> "SUVs"
    else -> "Sedan"
  }
  return CAB_OPTION_SPECS.firstOrNull { it.category == normalized } ?: CAB_OPTION_SPECS.first()
}

fun cabOptionForLabel(label: String): CabOptionSpec {
  return CAB_OPTION_SPECS.firstOrNull { it.label == label } ?: cabOptionForCategory(label)
}

fun normalizeTripDetailPackage(raw: String?): String {
  val trimmed = raw?.trim().orEmpty()
  if (trimmed.isBlank() || trimmed.equals("Only Drop", ignoreCase = true)) return "One-Way Cab"
  if (trimmed.contains("12", ignoreCase = true) && trimmed.contains("Hour", ignoreCase = true)) {
    return "Local Package"
  }
  return if (trimmed in SHARED_TRIP_DETAIL_PACKAGES) trimmed else "One-Way Cab"
}

fun normalizeLeadTripType(raw: String?): String = normalizeTripDetailPackage(raw)

/**
 * Ensures the first alphabetic character in any user-filled detail is uppercase.
 */
fun capitalizeFirstAlphabet(input: String): String {
  if (input.isEmpty()) return input
  val firstLetterIndex = input.indexOfFirst { it.isLetter() }
  if (firstLetterIndex == -1) return input
  val ch = input[firstLetterIndex]
  if (!ch.isLowerCase()) return input
  return input.substring(0, firstLetterIndex) + ch.uppercaseChar() + input.substring(firstLetterIndex + 1)
}
