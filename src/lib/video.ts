const videoFile = /\.(mp4|webm)$/i
const githubBlobPath = /^\/([^/]+\/[^/]+)\/blob\/(.+)$/

/**
 * Returns a URL a <video> element can stream, or undefined when the link is not a video file.
 * GitHub's file pages do not play larger videos, so those links resolve to the raw file.
 */
export function playableVideoUrl(videoUrl: string | undefined): string | undefined {
  if (!videoUrl) return undefined
  const { hostname, pathname } = new URL(videoUrl)
  if (!videoFile.test(pathname)) return undefined
  if (hostname !== 'github.com') return videoUrl

  const blob = githubBlobPath.exec(pathname)
  return blob ? `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}` : videoUrl
}
