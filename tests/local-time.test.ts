import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  describeDifference,
  describeTimeZone,
  formatTime,
  utcOffsetMinutes,
} from '../src/lib/local-time.ts'

const HOME = 'America/Costa_Rica'
const winter = new Date('2026-01-15T18:30:00Z')
const summer = new Date('2026-07-15T18:30:00Z')

function difference(now: Date, reader: string): string {
  return describeDifference(utcOffsetMinutes(now, HOME), utcOffsetMinutes(now, reader))
}

test('shows the local time and the zone it is in', () => {
  assert.equal(formatTime(winter, HOME).replace(/\s/g, ' '), '12:30 PM')
  assert.deepEqual(describeTimeZone(winter, HOME), {
    offset: 'UTC-6',
    name: 'Central Standard Time',
  })
})

test('describes the difference from the reader’s side', () => {
  assert.equal(difference(winter, 'America/Chicago'), 'Same time as you')
  assert.equal(difference(winter, 'America/New_York'), '1 hr behind you')
  assert.equal(difference(winter, 'America/Los_Angeles'), '2 hrs ahead of you')
  assert.equal(difference(winter, 'Europe/Berlin'), '7 hrs behind you')
})

test('follows the reader’s daylight saving time; Costa Rica has none', () => {
  assert.equal(difference(summer, 'America/Chicago'), '1 hr behind you')
  assert.equal(difference(summer, 'America/Los_Angeles'), '1 hr ahead of you')
  assert.equal(difference(summer, 'Europe/Berlin'), '8 hrs behind you')
})

test('keeps half-hour and quarter-hour zones exact', () => {
  assert.equal(difference(winter, 'Asia/Kolkata'), '11 hrs 30 min behind you')
  assert.equal(difference(winter, 'Asia/Kathmandu'), '11 hrs 45 min behind you')
  assert.equal(describeDifference(-360, -390), '30 min ahead of you')
})
