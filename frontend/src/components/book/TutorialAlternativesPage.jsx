import React from 'react';

/**
 * Tutorial Spread Right Page: Up to 2 clickable alternative videos + Search on YouTube button.
 */
export function TutorialAlternativesPage({
  recipeTitle = 'Recipe',
  videos = [],
  activeVideoId = '',
  onSelectVideo,
}) {
  const alternatives = videos.slice(0, 3).filter((v) => v.youtube_id !== activeVideoId).slice(0, 2);
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${recipeTitle} recipe`
  )}`;

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="flex flex-col gap-4">
        <div className="border-b border-line pb-3">
          <h2 className="m-0 font-display text-[22px] font-medium text-ink">
            More tutorials
          </h2>
          <p className="m-0 text-[13px] text-muted">
            Swap the main player or search YouTube directly
          </p>
        </div>

        {alternatives.length > 0 ? (
          <div className="flex flex-col gap-3">
            {alternatives.map((vid) => (
              <button
                key={vid.youtube_id}
                type="button"
                onClick={() => onSelectVideo(vid)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-line bg-surface/65 p-2.5 text-left transition-colors duration-fast hover:border-line-strong hover:bg-surface focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-2"
              >
                <img
                  src={`https://i.ytimg.com/vi/${vid.youtube_id}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  className="h-14 w-24 shrink-0 rounded-sm border border-line object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="m-0 line-clamp-2 text-[14px] font-medium leading-snug text-ink">
                    {vid.title}
                  </p>
                  <p className="m-0 mt-1 truncate text-[12px] text-muted">
                    {vid.channel} · {(vid.language || 'en').toUpperCase()}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="m-0 rounded-md border border-line bg-surface/60 p-4 text-[14px] text-muted">
            No extra cached alternatives for this dish yet.
          </p>
        )}
      </div>

      <div className="border-t border-line pt-4">
        <a
          href={searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rb-btn rb-btn--secondary w-full"
        >
          Search on YouTube ↗
        </a>
      </div>
    </div>
  );
}
