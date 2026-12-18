import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canLogYesterday } from '../src/domain/practiceDay.ts'

// Each row is [description, signup day, today, expected result].
const cases = [
  ['joined today', '2026-06-01', '2026-06-01', false],
  ['joined yesterday', '2026-06-01', '2026-06-02', true],
  ['joined last month', '2026-05-31', '2026-06-01', true],
  ['joined several months ago', '2026-02-15', '2026-10-03', true],
  ['signup is in the future', '2026-06-02', '2026-06-01', false],
  // Your turn. Add a case where yesterday was February 29.
]

for (const [description, signupDay, today, expected] of cases) {
  test(description, () => {
    assert.equal(canLogYesterday(signupDay, today), expected)
  })
}
