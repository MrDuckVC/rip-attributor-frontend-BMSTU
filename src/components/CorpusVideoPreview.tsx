import { useEffect, useRef } from 'react'
import { DEFAULT_VIDEO } from '../modules/media'

export function CorpusVideoPreview({ file, url }: { file?: File; url?: string }) {
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const objectUrl = file ? URL.createObjectURL(file) : undefined
    if (video.current) video.current.src = objectUrl || url || DEFAULT_VIDEO
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [file, url])

  return <video
    ref={video}
    className="draft-preview"
    aria-label="Предпросмотр видео корпуса"
    controls
    muted
    playsInline
    preload="metadata"
  />
}
