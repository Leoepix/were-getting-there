/* hours.js: how busy a street is at each hour of an average weekday. Real counts: each list has 24 numbers, midnight first, the percentage of the day's total in that hour.
   WALK and STREET are DVRPC counts in Philadelphia (raw/gen/hours.py), HIGHWAY is PennDOT's table for urban interstates. See SOURCES.md. Run node --test raw/rig/hours.test.cjs. */
'use strict';
const Hours = {
  /* people on foot, in Center City (356 places) and in the rest of the city (654) */
  WALK: { centre: [.66, .39, .27, .18, .22, .72, 2.33, 4.72, 6.68, 5.64, 5.33, 6.14, 8.05, 7.49, 6.52, 6.77, 7.47, 8.59, 6.87, 5.19, 3.63, 2.68, 2.01, 1.42],
    rest: [1.32, .9, .63, .41, .47, .81, 2.16, 4.24, 5.61, 5.23, 5.23, 5.6, 6.66, 6.49, 6.5, 7.22, 7.48, 7.79, 7.02, 5.62, 4.42, 3.47, 2.65, 2.06] },
  /* cars on city streets (446 places) and on expressways */
  STREET: [1.01, .63, .47, .44, .67, 1.62, 3.57, 6.41, 6.61, 5.57, 5.11, 5.35, 5.67, 5.82, 6.53, 7.25, 7.43, 7.42, 6.19, 4.88, 3.98, 3.16, 2.45, 1.78],
  HIGHWAY: [1.17, .85, .78, .89, 1.31, 2.51, 4.18, 5.4, 5.37, 5.28, 5.56, 5.87, 6.13, 6.31, 6.77, 7.21, 7.34, 6.81, 5.44, 4.3, 3.55, 2.89, 2.34, 1.74],
  /* 0 to 1, 1 being the busiest hour. An hour's count belongs to its middle, and it is even in between. */
  at(L, day) { const h = ((day * 24 - .5) % 24 + 24) % 24, i = Math.floor(h), k = h - i; return (L[i] * (1 - k) + L[(i + 1) % 24] * k) / Math.max(...L); },
  /* never quite nobody */
  walk(day, zone) { return Math.max(.03, this.at(/^(cc|old)$/.test(zone) ? this.WALK.centre : this.WALK.rest, day)); },
  drive(day, highway) { return Math.max(.05, this.at(highway ? this.HIGHWAY : this.STREET, day)); }
};
