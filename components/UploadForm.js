'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function UploadForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const videoInputRef = useRef(null)
  const thumbInputRef = useRef(null)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!videoFile || !title.trim()) return

    setError('')
    setUploading(true)
    setProgress(0)

    const formData = new FormData()
    formData.append('title', title.trim())
    formData.append('description', description.trim())
    formData.append('video', videoFile)
    if (thumbnailFile) formData.append('thumbnail', thumbnailFile)

    try {
      // Use XMLHttpRequest for upload progress tracking
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100))
          }
        })
        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText))
          } else {
            try {
              const err = JSON.parse(xhr.responseText)
              reject(new Error(err.error || 'Upload failed'))
            } catch {
              reject(new Error('Upload failed'))
            }
          }
        })
        xhr.addEventListener('error', () => reject(new Error('Network error')))
        xhr.open('POST', '/api/videos')
        xhr.send(formData)
      })

      router.push('/')
      router.refresh()
    } catch (err) {
      setError(err.message)
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-6">
      {/* Video file */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Video File <span className="text-red-400">*</span>
        </label>
        <div
          onClick={() => videoInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
            videoFile
              ? 'border-brand-500 bg-brand-900/10'
              : 'border-dark-border hover:border-gray-500'
          }`}
        >
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => setVideoFile(e.target.files[0] ?? null)}
          />
          {videoFile ? (
            <div>
              <div className="text-brand-400 font-medium">{videoFile.name}</div>
              <div className="text-gray-500 text-sm mt-1">
                {(videoFile.size / 1024 / 1024).toFixed(1)} MB
              </div>
            </div>
          ) : (
            <div>
              <div className="text-3xl mb-2">🎬</div>
              <div className="text-gray-400">Click to select video file</div>
              <div className="text-gray-600 text-sm mt-1">MP4, MOV, AVI, MKV supported</div>
            </div>
          )}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Title <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter video title..."
          className="input-field"
          required
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description..."
          rows={3}
          className="input-field resize-none"
        />
      </div>

      {/* Thumbnail */}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Thumbnail Image (optional)
        </label>
        <div
          onClick={() => thumbInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
            thumbnailFile
              ? 'border-brand-500 bg-brand-900/10'
              : 'border-dark-border hover:border-gray-500'
          }`}
        >
          <input
            ref={thumbInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setThumbnailFile(e.target.files[0] ?? null)}
          />
          {thumbnailFile ? (
            <div className="text-brand-400 text-sm font-medium">{thumbnailFile.name}</div>
          ) : (
            <div className="text-gray-500 text-sm">Click to add thumbnail</div>
          )}
        </div>
      </div>

      {/* Upload progress */}
      {uploading && (
        <div>
          <div className="flex justify-between text-sm text-gray-400 mb-1">
            <span>Uploading...</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-dark-bg rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={uploading || !videoFile || !title.trim()}
        className="btn-primary w-full py-3"
      >
        {uploading ? `Uploading ${progress}%...` : 'Upload Video'}
      </button>
    </form>
  )
}
