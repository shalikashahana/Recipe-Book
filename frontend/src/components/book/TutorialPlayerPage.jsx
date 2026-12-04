import React from 'react';
import { VideoEmbed } from '../recipe/VideoEmbed';

/**
 * Tutorial Spread Left Page: Main lazy-loaded YouTube tutorial player.
 */
export function TutorialPlayerPage({ recipeTitle, activeVideo }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="border-b border-line pb-3">
        <h2 className="m-0 font-display text-[22px] font-medium text-ink">
          Watch the tutorial
        </h2>
        <p className="m-0 text-[13px] text-muted">
          Click the thumbnail to load the player
        </p>
      </div>

      <VideoEmbed
        youtubeId={activeVideo?.youtube_id || ''}
        title={activeVideo?.title || `${recipeTitle} tutorial`}
        recipeTitle={recipeTitle}
        channel={activeVideo?.channel || ''}
      />
    </div>
  );
}
