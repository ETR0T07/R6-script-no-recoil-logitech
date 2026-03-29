import Link from 'next/link'
import Image from 'next/image'
import { formatDate, formatDuration } from '@/lib/utils'

export default function VideoCard({ video }) {
  return (
    <Link
      href={`/watch/${video.id}`}
      className="group block bg-dark-card border border-dark-border rounded-xl overflow-hidden hover:border-brand-600 transition-all duration-200 hover:shadow-lg hover:shadow-brand-900/20"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-dark-bg overflow-hidden">
        {video.thumbnail ? (
          <Image
            src={video.thumbnail}
            alt={video.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-4xl opacity-30">🎬</div>
          </div>
        )}

        {/* Duration badge */}
        {video.duration && (
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-mono">
            {formatDuration(video.duration)}
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="bg-brand-600/90 rounded-full w-12 h-12 flex items-center justify-center">
            <svg className="w-5 h-5 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="text-white font-medium text-sm line-clamp-2 group-hover:text-brand-300 transition-colors">
          {video.title}
        </h3>
        <p className="text-gray-500 text-xs mt-1">{formatDate(video.createdAt)}</p>
      </div>
    </Link>
  )
}
