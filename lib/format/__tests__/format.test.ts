// Ported from ~/VerdaSense/test/components/formatters_test.dart, plus the
// website-only formatters (Change since, tissue points). Dates are Malaysia
// time, like the app on a Malaysian phone.
import {
  changeSinceLabel,
  formatArea,
  formatChangeSince,
  formatDate,
  formatDateCompact,
  formatDateTime,
  formatDayMonth,
  formatDoctorName,
  formatMonthAbbr,
  formatMonthYear,
  formatPercent,
  formatSignedArea,
  formatTime,
  formatTissueChange,
  formatWeekday,
  formatWeekdayDate,
  formatWeekdayShort,
  initialsOf,
  MINUS_SIGN,
  roundPercentsTo100,
  spokenArea,
} from '@/lib/format';

const myt = (y: number, m: number, d: number, h = 0, min = 0) =>
  new Date(Date.UTC(y, m - 1, d, h - 8, min));
const N = ' ';
const minus = MINUS_SIGN;

describe('formatDate', () => {
  it('day month year, no leading zero', () => {
    expect(formatDate(myt(2026, 10, 14))).toBe(`14${N}Oct${N}2026`);
    expect(formatDate(myt(2026, 9, 7))).toBe(`7${N}Sep${N}2026`);
  });
  it('across month and year boundaries', () => {
    expect(formatDate(myt(2026, 12, 31))).toBe(`31${N}Dec${N}2026`);
    expect(formatDate(myt(2027, 1, 1))).toBe(`1${N}Jan${N}2027`);
  });
});

describe('formatTime', () => {
  it('12-hour clock with AM/PM', () => {
    expect(formatTime(myt(2026, 10, 14, 10, 30))).toBe(`10:30${N}AM`);
    expect(formatTime(myt(2026, 10, 14, 14, 5))).toBe(`2:05${N}PM`);
  });
  it('midnight and noon', () => {
    expect(formatTime(myt(2026, 10, 14, 0, 0))).toBe(`12:00${N}AM`);
    expect(formatTime(myt(2026, 10, 14, 12, 0))).toBe(`12:00${N}PM`);
  });
  it('single-digit hour has no leading zero', () => {
    expect(formatTime(myt(2026, 10, 14, 9, 0))).toBe(`9:00${N}AM`);
  });
  it('never uses U+202F (narrow no-break space) from Intl', () => {
    expect(formatTime(myt(2026, 10, 14, 14, 0))).not.toMatch(/ /);
  });
});

it('formatDateTime joins date and time', () => {
  expect(formatDateTime(myt(2026, 10, 14, 10, 30))).toBe(`14${N}Oct${N}2026, 10:30${N}AM`);
});

it('UTC input is shown in Malaysia time', () => {
  expect(formatDateTime(new Date(Date.UTC(2026, 10, 15, 2, 30)))).toBe(
    `15${N}Nov${N}2026, 10:30${N}AM`,
  );
});

it('dates and times never contain an ordinary space', () => {
  const at = myt(2026, 11, 15, 10, 30);
  for (const text of [formatDate(at), formatTime(at), formatDayMonth(at)])
    expect(text.includes(' ')).toBe(false);
  expect(formatDateTime(at)).toBe(`15${N}Nov${N}2026, 10:30${N}AM`);
});

it('formatDateCompact: year omitted only in the current year', () => {
  const now = myt(2026, 11, 20);
  expect(formatDateCompact(myt(2026, 10, 7), now)).toBe(`7${N}Oct`);
  expect(formatDateCompact(myt(2025, 10, 7), now)).toBe(`7${N}Oct${N}2025`);
});

it('appointment formatters: weekday, month abbr, weekday date', () => {
  const at = myt(2026, 10, 23, 10, 30);
  expect(formatWeekday(at)).toBe('Friday');
  expect(formatWeekdayShort(at)).toBe('Fri');
  expect(formatMonthAbbr(at)).toBe('Oct');
  expect(formatWeekdayDate(at)).toBe(`Fri,${N}23${N}Oct${N}2026`);
  expect(formatMonthYear(at)).toBe('October 2026');
});

describe('formatArea', () => {
  it('calibrated: one decimal, cm²', () => {
    expect(formatArea(18.4, { calibrated: true })).toBe('18.4 cm²');
    expect(formatArea(18.45, { calibrated: true })).toBe('18.5 cm²');
    expect(formatArea(3, { calibrated: true })).toBe('3.0 cm²');
    expect(formatArea(1234.5, { calibrated: true })).toBe('1,234.5 cm²');
  });
  it('uncalibrated: whole pixels with thousands separator, px²', () => {
    expect(formatArea(1240, { calibrated: false })).toBe('1,240 px²');
    expect(formatArea(1239.6, { calibrated: false })).toBe('1,240 px²');
  });
  it('missing number is an em dash', () => {
    expect(formatArea(null, { calibrated: true })).toBe('—');
    expect(formatArea(Number.NaN, { calibrated: false })).toBe('—');
  });
  it('box areas are approx.', () => {
    expect(formatArea(18.4, { calibrated: true, approximate: true })).toBe('approx. 18.4 cm²');
  });
});

describe('formatSignedArea', () => {
  it('negative uses U+2212, not a hyphen', () => {
    const text = formatSignedArea(-2.1, { calibrated: true });
    expect(text).toBe(`${minus}2.1 cm²`);
    expect(text.includes('-')).toBe(false);
    expect(text.codePointAt(0)).toBe(0x2212);
  });
  it('positive has a plus sign', () => {
    expect(formatSignedArea(1.3, { calibrated: true })).toBe('+1.3 cm²');
  });
  it('zero, or rounding to zero, is unsigned', () => {
    expect(formatSignedArea(0, { calibrated: true })).toBe('0.0 cm²');
    expect(formatSignedArea(-0.04, { calibrated: true })).toBe('0.0 cm²');
    expect(formatSignedArea(0.04, { calibrated: true })).toBe('0.0 cm²');
  });
  it('halves round away from zero, for negatives too', () => {
    expect(formatSignedArea(-2.15, { calibrated: true })).toBe(`${minus}2.2 cm²`);
    expect(formatSignedArea(2.15, { calibrated: true })).toBe('+2.2 cm²');
    expect(formatSignedArea(-0.05, { calibrated: true })).toBe(`${minus}0.1 cm²`);
    expect(formatSignedArea(-1.25, { calibrated: true })).toBe(`${minus}1.3 cm²`);
    expect(formatSignedArea(-150.5, { calibrated: false })).toBe(`${minus}151 px²`);
  });
  it('uncalibrated delta in px²', () => {
    expect(formatSignedArea(-150.4, { calibrated: false })).toBe(`${minus}150 px²`);
    expect(formatSignedArea(2500, { calibrated: false })).toBe('+2,500 px²');
  });
  it('missing', () => {
    expect(formatSignedArea(null, { calibrated: true })).toBe('—');
  });
});

describe('formatPercent', () => {
  it('signed by default, U+2212 for negative', () => {
    expect(formatPercent(-29.2)).toBe(`${minus}29.2%`);
    expect(formatPercent(-29.2).includes('-')).toBe(false);
    expect(formatPercent(4)).toBe('+4.0%');
  });
  it('halves round away from zero, for negatives too', () => {
    expect(formatPercent(-29.25)).toBe(`${minus}29.3%`);
    expect(formatPercent(29.25)).toBe('+29.3%');
    expect(formatPercent(-0.05)).toBe(`${minus}0.1%`);
  });
  it('zero is unsigned', () => {
    expect(formatPercent(0)).toBe('0.0%');
    expect(formatPercent(-0.04)).toBe('0.0%');
  });
  it('unsigned share and decimals', () => {
    expect(formatPercent(62, { signed: false })).toBe('62.0%');
    expect(formatPercent(62.4, { signed: false, decimals: 0 })).toBe('62%');
    expect(formatPercent(78.25, { decimals: 0 })).toBe('+78%');
  });
  it('missing', () => {
    expect(formatPercent(null)).toBe('—');
  });
});

describe('formatChangeSince (website-only)', () => {
  it('arrow and word, one decimal', () => {
    expect(formatChangeSince(-0.3333)).toBe('↓ 33.3% smaller');
    expect(formatChangeSince(0.2444)).toBe('↑ 24.4% larger');
  });
  it('rounding to zero is "no change"', () => {
    expect(formatChangeSince(0)).toBe('→ 0.0% no change');
    expect(formatChangeSince(-0.0004)).toBe('→ 0.0% no change');
  });
  it('missing is an em dash', () => {
    expect(formatChangeSince(null)).toBe('—');
  });
  it('label names the baseline date', () => {
    expect(changeSinceLabel(myt(2026, 10, 16), myt(2026, 11, 20))).toBe(`Change since 16${N}Oct`);
  });
});

describe('formatTissueChange (website-only)', () => {
  it('percentage points, never %', () => {
    expect(formatTissueChange(35)).toBe('+35 pts');
    expect(formatTissueChange(-4.4)).toBe(`${minus}4 pts`);
    expect(formatTissueChange(0.2)).toBe('0 pts');
    expect(formatTissueChange(null)).toBe('—');
  });
});

describe('formatDoctorName', () => {
  it('prefixes Dr. to the display name exactly as given', () => {
    expect(formatDoctorName('Lee')).toBe('Dr. Lee');
    expect(formatDoctorName('Tan Mei Ling')).toBe('Dr. Tan Mei Ling');
    expect(formatDoctorName('Nurul Aina binti Ahmad')).toBe('Dr. Nurul Aina binti Ahmad');
  });
  it('trims whitespace', () => {
    expect(formatDoctorName('  Siti Aminah  ')).toBe('Dr. Siti Aminah');
  });
  it('does not double the prefix', () => {
    expect(formatDoctorName('Dr. Lim Wei')).toBe('Dr. Lim Wei');
    expect(formatDoctorName('dr Lim Wei')).toBe('dr Lim Wei');
  });
  it('names starting with "Dr" letters are still prefixed', () => {
    expect(formatDoctorName('Drusilla Ong')).toBe('Dr. Drusilla Ong');
  });
  it('null or empty returns null (caller hides the line)', () => {
    expect(formatDoctorName(null)).toBeNull();
    expect(formatDoctorName('')).toBeNull();
    expect(formatDoctorName('   ')).toBeNull();
  });
});

describe('initialsOf', () => {
  it('first letter of the first two words', () => {
    expect(initialsOf('Wing Teng')).toBe('WT');
    expect(initialsOf('Tan Mei Ling')).toBe('TM');
    expect(initialsOf('nurul aina')).toBe('NA');
  });
  it('skips Malay and Indian connector words, case-insensitively', () => {
    expect(initialsOf('Muhammad bin Ali')).toBe('MA');
    expect(initialsOf('Siti binti Abdullah')).toBe('SA');
    expect(initialsOf('Aminah bt Hassan')).toBe('AH');
    expect(initialsOf('Rajesh a/l Kumar')).toBe('RK');
    expect(initialsOf('Priya A/P Raman')).toBe('PR');
    expect(initialsOf('Ahmad BIN Yusof')).toBe('AY');
  });
  it('one word, extra spaces, no name', () => {
    expect(initialsOf('Pat')).toBe('P');
    expect(initialsOf('  Wing   Teng  ')).toBe('WT');
    expect(initialsOf('')).toBeNull();
    expect(initialsOf('   ')).toBeNull();
    expect(initialsOf(null)).toBeNull();
    expect(initialsOf('bin')).toBeNull();
  });
});

describe('roundPercentsTo100', () => {
  const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
  it('always sums to 100 by largest remainder', () => {
    expect(roundPercentsTo100([71.6, 23.1, 5.3])).toEqual([72, 23, 5]);
    expect(roundPercentsTo100([33.3, 33.3, 33.4])).toEqual([33, 33, 34]);
    expect(roundPercentsTo100([33.33, 33.33, 33.33])).toEqual([34, 33, 33]);
    expect(roundPercentsTo100([66.7, 33.4, 0])).toEqual([67, 33, 0]);
    for (const v of [
      [50.05, 49.95, 0],
      [99.9, 0.1, 0],
      [12.5, 12.5, 75],
    ]) {
      expect(sum(roundPercentsTo100(v)), String(v)).toBe(100);
    }
  });
  it('0, negative, NaN and all-zero input', () => {
    expect(roundPercentsTo100([100, 0, 0])).toEqual([100, 0, 0]);
    expect(roundPercentsTo100([0, 0, 0])).toEqual([0, 0, 0]);
    expect(sum(roundPercentsTo100([Number.NaN, -5, 40]))).toBe(100);
  });
});

describe('spokenArea (app formatters.dart)', () => {
  it('reads "approx." as "approximately"; exact areas unchanged', () => {
    expect(spokenArea(formatArea(13, { calibrated: true, approximate: true }))).toBe(
      `approximately ${formatArea(13, { calibrated: true })}`,
    );
    expect(spokenArea(formatArea(12.4, { calibrated: true }))).toBe(
      formatArea(12.4, { calibrated: true }),
    );
  });
});
