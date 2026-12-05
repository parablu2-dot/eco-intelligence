import { test } from "node:test";
import assert from "node:assert/strict";
import { nowKst, compactDate, todayCompactKst } from "../src/lib/dates.mjs";

function withNow(iso, fn) {
  const real = Date.now;
  Date.now = () => new Date(iso).getTime();
  try {
    return fn();
  } finally {
    Date.now = real;
  }
}

test("UTC 자정 전후로 흩어진 아침 배치가 같은 KST 날짜를 받는다", () => {
  // 2026-09-27 KST 아침 배치: 실제 실행은 9/26 23:24 UTC ~ 9/27 00:56 UTC
  assert.equal(withNow("2026-09-26T23:24:30Z", todayCompactKst), "20260927");
  assert.equal(withNow("2026-09-27T00:56:16Z", todayCompactKst), "20260927");
});

test("KST 자정 경계", () => {
  assert.equal(withNow("2026-09-27T14:59:59Z", todayCompactKst), "20260927");
  assert.equal(withNow("2026-09-27T15:00:00Z", todayCompactKst), "20260928");
});

test("nowKst 달력 산술은 KST 기준", () => {
  const d = withNow("2026-09-30T20:00:00Z", nowKst); // KST 10/1 05:00
  d.setUTCDate(d.getUTCDate() - 1);
  assert.equal(compactDate(d), "20260930");
});

test("주간 구간 = 직전에 끝난 토~금 (KST)", async () => {
  const { lastSatFriWeekCompact } = await import("../src/lib/dates.mjs");
  const week = ["20261211", "20261210", "20261209", "20261208", "20261207", "20261206", "20261205"];
  // 정규 cron: 금 22:00 UTC = 토 07:00 KST → 어제(금)로 끝나는 주
  assert.deepEqual(withNow("2026-12-11T22:00:00Z", lastSatFriWeekCompact), week);
  // cron 지연·재시도(토 01:30 UTC = 토 10:30 KST)도 같은 주
  assert.deepEqual(withNow("2026-12-12T01:30:00Z", lastSatFriWeekCompact), week);
  // 금요일 KST 낮의 수동 실행은 오늘(금)을 빼고 지난주 토~금
  assert.deepEqual(withNow("2026-12-11T03:00:00Z", lastSatFriWeekCompact)[0], "20261204");
  // 수요일 수동 실행도 마지막으로 끝난 주
  assert.deepEqual(withNow("2026-12-16T03:00:00Z", lastSatFriWeekCompact), week);
});
