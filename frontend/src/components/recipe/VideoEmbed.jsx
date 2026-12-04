import React, { useEffect, useState } from 'react';

/**
 * Privacy-friendly, lazy-loaded YouTube tutorial embed.
 * Shows the hqdefault thumbnail + Play button first, mounting the
 * youtube-nocookie.com iframe only after the user clicks.
 */
export function VideoEmbed({
  youtubeId = '',
  title = 'Recipe tutorial',
  recipeTitle = 'Recipe',
  channel = '',
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setHasError(false);
  }, [youtubeId]);

  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${recipeTitle} recipe`
  )}`;

  if (!youtubeId || hasError) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-md border border-line bg-surface p-5 text-center">
        <p className="m-0 text-[15px] font-medium text-ink">
          Video not available right now
        </p>
        <a
          href={searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rb-btn rb-btn--secondary h-10 px-4 text-[14px]"
        >
          Search on YouTube ↗
        </a>
      </div>
    );
  }

  const thumbnailUrl = `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
  const embedUrl = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&autoplay=1`;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-line bg-ink">
        {!isPlaying ? (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`Play video: ${title}`}
            className="group relative block h-full w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-2"
          >
            <img
              src={thumbnailUrl}
              alt={title}
              loading="lazy"
              onError={() => setHasError(true)}
              className="h-full w-full object-cover transition-transform duration-fast ease-ui group-hover:scale-[1.02]"
            />

            {/* Soft dark scrim + centered play button */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink/35 transition-colors duration-fast group-hover:bg-ink/45"
              aria-hidden="true"
            >
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink shadow-hover transition-transform duration-fast group-hover:scale-105">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              <span className="max-w-[85%] truncate rounded-pill bg-ink/80 px-3 py-1 text-[12px] font-medium text-card">
                {title}
              </span>
            </div>
          </button>
        ) : (
          <iframe
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onError={() => setHasError(true)}
            className="h-full w-full border-0"
          />
        )}
      </div>

      {channel && (
        <p className="m-0 text-[13px] text-muted">
          Video by <span className="font-medium text-ink">{channel}</span> on YouTube
        </p>
      )}
    </div>
  );
}
