// =============================================
// Deck Estimator — Pricing Engine v4 Unit Tests
// =============================================
// Tests the current v4 pricingEngine exports and 2027 pricing rules:
// - 4.0 ft railing height (4 sq ft / LF)
// - 12 sq ft / stair step
// - 100 sq ft/gal cleaners & products, 150 sq ft/gal stain coverage
// - $3,000 minimum job price & applyMinJobPrice toggle
// - Trex/Composite disallowed service exclusion
// - Damage overlap prevention & contractor wholesale discounts

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateRestorationEstimate,
  calculateRepairEstimate,
  calculateClientPricing,
  applyDiscountToCalculation,
  mapHeightFeetToAccessKey,
  DEFAULT_PRICING_CONFIG,
} = require('../../src/modules/pricing/pricingEngine');

describe('Pricing Engine v4 — 2027 Rules & Core Pipeline', () => {
  it('exposes 2027 baseline configuration defaults', () => {
    assert.equal(DEFAULT_PRICING_CONFIG.labourRate, 250);
    assert.equal(DEFAULT_PRICING_CONFIG.minJob.near, 3000);
    assert.equal(DEFAULT_PRICING_CONFIG.minJob.far, 3000);
    assert.equal(DEFAULT_PRICING_CONFIG.areas.railingSqftPerLf, 4);
    assert.equal(DEFAULT_PRICING_CONFIG.areas.stairSqftPerStep, 12);
    assert.equal(DEFAULT_PRICING_CONFIG.coverageRates.cleanersAndProductsSqFtPerGallon, 100);
    assert.equal(DEFAULT_PRICING_CONFIG.coverageRates.stainSqFtPerGallon, 150);
  });

  it('calculates Formula 1 billable surface area with 4.0 ft railing height and 12 sq ft/step', () => {
    const res = calculateRestorationEstimate({
      deckArea: 500,
      railingLf: 30,
      stairSteps: 10,
      woodSpecies: 'cedar',
      accessType: 'ground',
      services: ['cleaning', 'staining'],
      stainType: 'semi',
      travelMinutes: 30,
    });

    assert.equal(res.areas.flooring, 500);
    assert.equal(res.areas.railings, 120); // 30 LF * 4.0 ft
    assert.equal(res.areas.stairs, 120);   // 10 steps * 12 sq ft
    assert.equal(res.A, 740);
    assert.equal(res.calculatedTotal, 2775);
    assert.equal(res.floorTotal, 3000);
    assert.equal(res.minJobApplied, true);
  });

  it('computes Formula 4 material coverage gallons at 100 sq ft/gal (cleaners) and 150 sq ft/gal (stain)', () => {
    const res = calculateRestorationEstimate({
      deckArea: 300,
      services: ['cleaning', 'staining'],
    });

    assert.equal(res.materialCoverage.cleanerCoverageSqFtPerGallon, 100);
    assert.equal(res.materialCoverage.stainCoverageSqFtPerGallon, 150);
    assert.equal(res.materialCoverage.cleanersGallons, 3);
    assert.equal(res.materialCoverage.stainGallons, 2);
  });

  it('respects applyMinJobPrice toggle for both top-level total and customerOutput.total', () => {
    const minOff = calculateRestorationEstimate({
      deckArea: 200,
      railingLf: 20,
      services: ['cleaning'],
      applyMinJobPrice: false,
    });
    assert.equal(minOff.total, minOff.calculatedTotal);
    assert.equal(minOff.customerOutput.total, minOff.calculatedTotal);
    assert.ok(minOff.total < 3000);

    const minOn = calculateRestorationEstimate({
      deckArea: 200,
      railingLf: 20,
      services: ['cleaning'],
      applyMinJobPrice: true,
    });
    assert.equal(minOn.total, 3000);
    assert.equal(minOn.customerOutput.total, 3000);
  });

  it('enforces Trex/Composite exclusion of staining/stripping in calculations and flags it', () => {
    const res = calculateRestorationEstimate({
      deckArea: 400,
      woodSpecies: 'trex',
      services: ['cleaning', 'staining', 'stripping'],
      applyMinJobPrice: false,
    });

    assert.ok(res.flags.includes('trex_disallowed_services_excluded'));
    assert.equal(res.prep, 'clean');
    assert.equal(res.finish, 'none');
    assert.equal(res.total, 450); // 400 * $2.50 * 0.45 (or -55% wood labor adj)
  });

  it('prevents double-charging cracked & loose board overlaps in calculateRepairEstimate', () => {
    const repair = calculateRepairEstimate({
      damageConditions: ['cracked', 'loose', 'rotted', 'water_damaged'],
      crackBoardCount: 4,
      looseBoardCount: 3,
      crackLooseOverlapCount: 2,
      rottedBoardCount: 1,
    });

    assert.equal(repair.structuralInspectionRequired, true);
    assert.ok(repair.repairTotal > 0);
    assert.ok(Array.isArray(repair.overlapDeductions));
    assert.ok(repair.overlapDeductions.length > 0);
  });

  it('applies contractor wholesale discount cleanly via applyDiscountToCalculation', () => {
    const base = calculateClientPricing({
      deckArea: 500,
      services: ['cleaning', 'staining'],
      applyMinJobPrice: true,
    });
    const discounted = applyDiscountToCalculation(base, {
      name: 'Contractor Default 5%',
      type: 'percentage',
      value: 5,
    });

    assert.equal(discounted.discount.value, 5);
    assert.equal(discounted.total, Math.round((base.total * 0.95) * 100) / 100);
  });

  it('maps height in feet to access tier keys', () => {
    assert.equal(mapHeightFeetToAccessKey(2), 'ground');
    assert.equal(mapHeightFeetToAccessKey(7), 'first');
    assert.equal(mapHeightFeetToAccessKey(14), 'roof');
  });
});
