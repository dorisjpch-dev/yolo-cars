package expo.modules.smartcapture

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class OfferEngineTest {
  private val target = 45_000L

  @Test
  fun sevenScenariosMatchThePage() {
    expect("A", "$ 6.000", "5 min · 2 km", "25 min · 10 km", false, "cumple", 50_000L, 1_200_000L)
    expect("B", "$ 3.600", "5 min · 2 km", "25 min · 10 km", false, "debajo", 30_000L, 720_000L)
    expect("C", "$ 5.400", "5 min · 2 km", "25 min · 10 km", false, "cumple", 45_000L, 1_080_000L)
    val missing = OfferEngine.evaluate(OfferEngine.parseText(card("D", "$ 6.000", "5 min · 2 km", "25 min · — km", false)), true, target, false)
    assertEquals("incompleta", missing.state)
    expect("E", "$ 4.200", "5 min · 2 km", "25 min · 10 km", true, "debajo", 35_000L, 840_000L)
    expect("F", "$ 4.500,00", "4 min · 1,5 km", "16 min · 6 km", false, "cumple", 60_000L, 1_350_000L)
    val hidden = OfferEngine.evaluate(OfferEngine.parseText(listOf("Esperando una oferta")), true, target, false)
    assertEquals("oculta", hidden.state)
  }

  @Test
  fun changedFareIsNotHardcoded() {
    val verdict = OfferEngine.evaluate(OfferEngine.parseText(listOf("Viaje de prueba") + card("A", "$ 7.200", "5 min · 2 km", "25 min · 10 km", false)), true, target, false)
    assertEquals("cumple", verdict.state)
    assertEquals(60_000L, verdict.perKmCents)
    assertEquals(1_440_000L, verdict.perHourCents)
  }

  @Test
  fun sameRowLabelsUseTheValueBesideThem() {
    val card = listOf(
      line("Viaje de prueba", 0, 0, 180),
      line("OFERTA DEMO A", 80, 0, 180),
      line("Tarifa", 130, 0, 120),
      line("$ 6.000", 130, 240, 140),
      line("Recogida", 190, 0, 120),
      line("5 min · 2 km", 190, 240, 160),
      line("Viaje", 250, 0, 80),
      line("25 min · 10 km", 250, 240, 170),
      line("Ganancia del día $ 35.000", 310, 0, 280),
    )
    val verdict = OfferEngine.evaluate(OfferEngine.parse(card), true, target, false)
    assertEquals("cumple", verdict.state)
    assertEquals(50_000L, verdict.perKmCents)
    assertEquals(1_200_000L, verdict.perHourCents)
    assertEquals(12_000, verdict.totalMeters)
    assertEquals(1_800, verdict.totalSeconds)
  }

  @Test
  fun expressedTotalDoesNotAddPickupAgain() {
    val verdict = OfferEngine.evaluate(
      OfferEngine.parseText(listOf("OFERTA DEMO T", "Tarifa $ 6.000", "Recogida 5 min · 2 km", "Viaje 25 min · 10 km", "Total 40 min · 15 km")),
      true,
      target,
      false,
    )
    assertEquals("debajo", verdict.state)
    assertEquals(15_000, verdict.totalMeters)
    assertEquals(2_400, verdict.totalSeconds)
  }

  @Test
  fun explicitZeroDiffersFromADash() {
    val zero = OfferEngine.parseText(card("A", "$ 6.000", "0 min · 0 km", "25 min · 10 km", false))
    assertEquals(0, zero.pickupMeters)
    assertEquals(0, zero.pickupSeconds)
    val missing = OfferEngine.parseText(card("D", "$ 6.000", "5 min · 2 km", "25 min · — km", false))
    assertEquals(true, missing.present)
    assertNull(missing.tripMeters)
    assertEquals(25 * 60, missing.tripSeconds)
  }

  private fun expect(tag: String, fare: String, pickup: String, trip: String, extra: Boolean, state: String, perKm: Long, perHour: Long) {
    val verdict = OfferEngine.evaluate(OfferEngine.parseText(card(tag, fare, pickup, trip, extra)), true, target, false)
    assertEquals(state, verdict.state)
    assertEquals(perKm, verdict.perKmCents)
    assertEquals(perHour, verdict.perHourCents)
  }

  private fun card(tag: String, fare: String, pickup: String, trip: String, extra: Boolean): List<String> {
    val lines = mutableListOf("OFERTA DEMO $tag", "Tarifa $fare", "Recogida $pickup", "Viaje $trip")
    if (extra) lines.add("Ganancia del día $ 35.000")
    return lines
  }

  private fun line(text: String, top: Int, left: Int, width: Int): OcrLine {
    return OcrLine(text, left, top, left + width, top + 28)
  }
}
