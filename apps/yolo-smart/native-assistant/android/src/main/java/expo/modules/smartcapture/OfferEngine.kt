package expo.modules.smartcapture

data class ParsedOffer(
  val present: Boolean,
  val fareCents: Long?,
  val pickupMeters: Int?,
  val tripMeters: Int?,
  val pickupSeconds: Int?,
  val tripSeconds: Int?,
)

data class GrossVerdict(
  val state: String,
  val perKmCents: Long? = null,
  val perHourCents: Long? = null,
  val totalMeters: Int? = null,
  val totalSeconds: Int? = null,
)

data class OcrLine(
  val text: String,
  val left: Int,
  val top: Int,
  val right: Int,
  val bottom: Int,
)

object OfferEngine {
  private val empty = ParsedOffer(false, null, null, null, null, null)

  fun parseText(lines: List<String>): ParsedOffer {
    return parse(lines.mapIndexed { index, text -> OcrLine(text, 0, index * 100, 1000, index * 100 + 36) })
  }

  fun parse(lines: List<OcrLine>): ParsedOffer {
    val usable = lines
      .map { it.copy(text = it.text.trim()) }
      .filter { it.text.isNotEmpty() && !it.text.contains("ganancia del día", ignoreCase = true) }
      .sortedWith(compareBy({ it.top }, { it.left }))
    val present = usable.any { it.text.contains("oferta demo", ignoreCase = true) || Regex("\\btarifa\\b", RegexOption.IGNORE_CASE).containsMatchIn(it.text) }
    if (!present) return empty
    val claimed = mutableSetOf<OcrLine>()
    val fareText = takeField(usable, "tarifa", claimed)
    val pickupText = takeField(usable, "recogida", claimed)
    val tripText = takeField(usable, "viaje", claimed)
    val fare = moneyCents(fareText)
    val total = usable.firstOrNull { Regex("\\btotal(?:es)?\\b", RegexOption.IGNORE_CASE).containsMatchIn(it.text) && spanLike(it.text) }
    if (total != null) {
      val span = durationAndDistance(total.text)
      return ParsedOffer(true, fare, 0, span.first, 0, span.second)
    }
    val pickup = durationAndDistance(pickupText)
    val trip = durationAndDistance(tripText)
    return ParsedOffer(true, fare, pickup.first, trip.first, pickup.second, trip.second)
  }

  fun evaluate(offer: ParsedOffer, includePickup: Boolean, targetCents: Long, perHour: Boolean): GrossVerdict {
    if (!offer.present) return GrossVerdict("oculta")
    val meters = sum(offer.pickupMeters, offer.tripMeters, includePickup)
    val seconds = sum(offer.pickupSeconds, offer.tripSeconds, includePickup)
    val fare = offer.fareCents
    if (fare == null || fare <= 0 || meters == null || seconds == null || meters <= 0 || seconds <= 0 || targetCents < 0) {
      return GrossVerdict("incompleta")
    }
    val meets = if (perHour) fare * 3600 >= targetCents * seconds else fare * 1000 >= targetCents * meters
    return GrossVerdict(
      if (meets) "cumple" else "debajo",
      perKmCents = roundDiv(fare * 1000, meters),
      perHourCents = roundDiv(fare * 3600, seconds),
      totalMeters = meters,
      totalSeconds = seconds,
    )
  }

  private fun takeField(lines: List<OcrLine>, kind: String, claimed: MutableSet<OcrLine>): String? {
    val labels = lines.filter { it !in claimed && kindOf(it.text) == kind }
    val label = labels.firstOrNull { ownsValue(it.text, kind) || partner(it, lines, kind, claimed) } ?: labels.firstOrNull() ?: return null
    claimed.add(label)
    if (ownsValue(label.text, kind)) return label.text
    val beside = rowPartners(label, lines, kind, claimed)
    if (beside.isNotEmpty()) {
      claimed.addAll(beside)
      return (listOf(label.text) + beside.map { it.text }).joinToString(" ")
    }
    val below = belowPartner(label, lines, kind, claimed)
    if (below != null) {
      claimed.add(below)
      return "${label.text} ${below.text}"
    }
    return label.text
  }

  private fun partner(label: OcrLine, lines: List<OcrLine>, kind: String, claimed: Set<OcrLine>): Boolean {
    return rowPartners(label, lines, kind, claimed).isNotEmpty() || belowPartner(label, lines, kind, claimed) != null
  }

  private fun rowPartners(label: OcrLine, lines: List<OcrLine>, kind: String, claimed: Set<OcrLine>): List<OcrLine> {
    return lines.filter {
      it != label && it !in claimed && kindOf(it.text) == null && overlap(label, it) >= 0.45 && it.left + 8 >= label.left && valueLike(it.text, kind)
    }.sortedBy { it.left }
  }

  private fun belowPartner(label: OcrLine, lines: List<OcrLine>, kind: String, claimed: Set<OcrLine>): OcrLine? {
    val height = (label.bottom - label.top).coerceAtLeast(1)
    val limit = maxOf(80, (height * 2.5).toInt())
    return lines.filter {
      it != label && it !in claimed && kindOf(it.text) == null && it.top >= label.bottom - 4 && it.top - label.bottom <= limit && valueLike(it.text, kind)
    }.minWithOrNull(compareBy({ it.top }, { it.left }))
  }

  private fun kindOf(text: String): String? {
    if (Regex("\\btarifa\\b", RegexOption.IGNORE_CASE).containsMatchIn(text)) return "tarifa"
    if (Regex("\\brecogida\\b", RegexOption.IGNORE_CASE).containsMatchIn(text)) return "recogida"
    if (Regex("\\bviaje\\b", RegexOption.IGNORE_CASE).containsMatchIn(text) && !text.contains("prueba", ignoreCase = true)) return "viaje"
    return null
  }

  private fun ownsValue(text: String, kind: String): Boolean {
    return if (kind == "tarifa") moneyCents(text) != null else spanLike(text)
  }

  private fun valueLike(text: String, kind: String): Boolean {
    if (kind == "tarifa") return Regex("\\$\\s*\\d").containsMatchIn(text) || Regex("\\d{1,3}(?:\\.\\d{3})+").containsMatchIn(text)
    return spanLike(text)
  }

  private fun spanLike(text: String): Boolean {
    return Regex("\\d+(?:[.,]\\d+)?\\s*min", RegexOption.IGNORE_CASE).containsMatchIn(text) ||
      Regex("[—–−-]\\s*min", RegexOption.IGNORE_CASE).containsMatchIn(text) ||
      Regex("\\d+(?:[.,]\\d+)?\\s*km", RegexOption.IGNORE_CASE).containsMatchIn(text) ||
      Regex("[—–−-]\\s*km", RegexOption.IGNORE_CASE).containsMatchIn(text)
  }

  private fun overlap(label: OcrLine, line: OcrLine): Double {
    val top = maxOf(label.top, line.top)
    val bottom = minOf(label.bottom, line.bottom)
    val height = minOf(label.bottom - label.top, line.bottom - line.top)
    if (height <= 0) return 0.0
    return (bottom - top).toDouble() / height
  }

  private fun moneyCents(line: String?): Long? {
    if (line == null) return null
    val matches = Regex("\\$\\s*(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d{1,2}))?").findAll(line).toList()
    if (matches.size == 1) return cents(matches[0].groupValues[1], matches[0].groupValues[2])
    if (matches.size > 1) return null
    if (!Regex("\\btarifa\\b", RegexOption.IGNORE_CASE).containsMatchIn(line)) return null
    val loose = Regex("(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,(\\d{1,2}))?").findAll(line).toList()
    if (loose.size != 1) return null
    return cents(loose[0].groupValues[1], loose[0].groupValues[2])
  }

  private fun cents(wholeText: String, fractionText: String): Long {
    val whole = wholeText.replace(".", "")
    val fraction = (fractionText.ifEmpty { "00" }).padEnd(2, '0')
    return whole.toLong() * 100 + fraction.toLong()
  }

  private fun durationAndDistance(line: String?): Pair<Int?, Int?> {
    if (line == null) return null to null
    return distanceMeters(line) to durationSeconds(line)
  }

  private fun durationSeconds(line: String): Int? {
    if (Regex("[—–−-]\\s*min", RegexOption.IGNORE_CASE).containsMatchIn(line) &&
      !Regex("\\d+(?:[.,]\\d+)?\\s*min", RegexOption.IGNORE_CASE).containsMatchIn(line)
    ) return null
    val match = Regex("(\\d+(?:[.,]\\d+)?)\\s*min", RegexOption.IGNORE_CASE).find(line) ?: return null
    val minutes = match.groupValues[1].replace(",", ".").toDoubleOrNull() ?: return null
    return kotlin.math.round(minutes * 60).toInt()
  }

  private fun distanceMeters(line: String): Int? {
    if (Regex("[—–−-]\\s*km", RegexOption.IGNORE_CASE).containsMatchIn(line)) return null
    val match = Regex("(\\d+(?:[.,]\\d+)?)\\s*km", RegexOption.IGNORE_CASE).find(line) ?: return null
    val kilometers = match.groupValues[1].replace(",", ".").toDoubleOrNull() ?: return null
    return kotlin.math.round(kilometers * 1000).toInt()
  }

  private fun sum(first: Int?, second: Int?, includeFirst: Boolean): Int? {
    if (second == null) return null
    if (!includeFirst) return second
    if (first == null) return null
    return first + second
  }

  private fun roundDiv(numerator: Long, denominator: Int): Long {
    return (numerator + denominator / 2) / denominator
  }
}
