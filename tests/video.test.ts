import assert from 'node:assert/strict'
import { test } from 'node:test'
import { playableVideoUrl } from '../src/lib/video.ts'

test('resolves GitHub file pages to a streamable file', () => {
  assert.equal(
    playableVideoUrl('https://github.com/owner/repo/blob/main/docs/demo.mp4'),
    'https://raw.githubusercontent.com/owner/repo/main/docs/demo.mp4',
  )
})

test('keeps direct video files and rejects pages a video element cannot play', () => {
  assert.equal(
    playableVideoUrl('https://cdn.example.com/demo.webm'),
    'https://cdn.example.com/demo.webm',
  )
  assert.equal(playableVideoUrl('https://www.youtube.com/watch?v=abc'), undefined)
  assert.equal(playableVideoUrl(undefined), undefined)
})
