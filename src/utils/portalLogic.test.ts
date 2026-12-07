import test from 'node:test';
import assert from 'node:assert/strict';
import { SERVICES_CATALOG } from '../data/services';
import {
  buildStatusTimeline,
  calculateFeeBreakdown,
  filterServices,
  mergeInstitutionInfo,
  normalizeDigitsToEnglish,
  sanitizeServicesCatalog,
  toBanglaDigits,
  validateBangladeshMobile,
  validateNidNumber,
  validateUsername,
} from './portalLogic';

test('catalog contains all 47 requested services including key certificates', () => {
  assert.equal(SERVICES_CATALOG.length, 47);
  const names = SERVICES_CATALOG.map((s) => s.name);
  assert.ok(names.includes('নাগরিকত্ব সনদ'));
  assert.ok(names.includes('হোল্ডিং ট্যাক্স'));
  assert.ok(names.includes('ট্রেড লাইসেন্স'));
  assert.ok(names.includes('ওয়ারিশ সনদ'));
  assert.ok(names.includes('বিবিধ সনদ'));
});

test('filterServices matches Bengali query and category accurately', () => {
  const citizenMatches = filterServices('নাগরিকত্ব', 'সকল');
  assert.ok(citizenMatches.length >= 1);
  assert.ok(citizenMatches.some((s) => s.name === 'নাগরিকত্ব সনদ'));

  const licenseMatches = filterServices('লাইসেন্স', 'ব্যবসা ও লাইসেন্স');
  assert.equal(licenseMatches.length, 3);
});

test('calculateFeeBreakdown adds delivery fee for physical_postal and both, zero for online', () => {
  assert.deepEqual(calculateFeeBreakdown(50, 'online'), {
    baseFee: 50,
    deliveryFee: 0,
    totalFee: 50,
  });
  assert.deepEqual(calculateFeeBreakdown(50, 'physical_postal'), {
    baseFee: 50,
    deliveryFee: 30,
    totalFee: 80,
  });
  assert.deepEqual(calculateFeeBreakdown(100, 'both'), {
    baseFee: 100,
    deliveryFee: 30,
    totalFee: 130,
  });
});

test('validateBangladeshMobile and validateNidNumber handle English and Bangla digits', () => {
  assert.equal(validateBangladeshMobile('01711000001'), true);
  assert.equal(validateBangladeshMobile('০১৭১১০০০০০১'), true);
  assert.equal(validateBangladeshMobile('01234567890'), false);
  assert.equal(validateBangladeshMobile('12345'), false);

  assert.equal(validateNidNumber('1234567890'), true);
  assert.equal(validateNidNumber('12345678901234567'), true);
  assert.equal(validateNidNumber('১২৩৪৫৬৭৮৯০'), true);
  assert.equal(validateNidNumber('123456'), false);
});

test('Bangla/English digit conversion and timeline generation work deterministically', () => {
  assert.equal(toBanglaDigits(2026), '২০২৬');
  assert.equal(normalizeDigitsToEnglish('০১৭১১-০০০০০১'), '01711-000001');

  const approvedOnline = buildStatusTimeline('approved', 'online', '2026-12-01', '2026-12-02');
  assert.equal(approvedOnline.filter((s) => s.completed).length, 4);

  const approvedPostal = buildStatusTimeline('approved', 'physical_postal', '2026-12-01', '2026-12-02');
  assert.equal(approvedPostal.filter((s) => s.completed).length, 3);
});

test('mergeInstitutionInfo updates allowed fields and preserves heroImage and fallbacks', () => {
  const base = {
    brandTitle: 'সদর পৌরসভা',
    subtitle: 'সাবটাইটেল',
    tagline: 'ট্যাগলাইন',
    heroImage: '/src/assets/images/hero.jpg',
    address: 'ঠিকানা',
    officeHours: 'সময়',
    helpline: '১৬১২৩',
    email: 'a@b.com',
    website: 'w.com',
    established: '১৯৭২',
    aboutParagraph: 'বিস্তারিত',
  };
  const updated = mergeInstitutionInfo(base, {
    brandTitle: '  সাভার পৌরসভা  ',
    helpline: '',
    heroImage: 'javascript:alert(1)',
  });
  assert.equal(updated.brandTitle, 'সাভার পৌরসভা');
  assert.equal(updated.helpline, '১৬১২৩');
  assert.equal(updated.heroImage, '/src/assets/images/hero.jpg');
});

test('sanitizeServicesCatalog and validateUsername handle valid and invalid inputs safely', () => {
  assert.equal(validateUsername('admin'), true);
  assert.equal(validateUsername('super_admin.1'), true);
  assert.equal(validateUsername('ab'), false);
  assert.equal(validateUsername('admin!@#'), false);

  const updated = sanitizeServicesCatalog(SERVICES_CATALOG, [
    {
      ...SERVICES_CATALOG[0],
      baseFee: 120,
      processingDays: 5,
    },
    {
      ...SERVICES_CATALOG[1],
      baseFee: -50,
      processingDays: 0,
    },
  ]);
  assert.equal(updated.length, 2);
  assert.equal(updated[0].baseFee, 120);
  assert.equal(updated[0].processingDays, 5);
  assert.equal(updated[1].baseFee, SERVICES_CATALOG[1].baseFee);
  assert.equal(updated[1].processingDays, SERVICES_CATALOG[1].processingDays);
});


