import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { RobloxShortStory } from '../types/schema';

export const ShortsHUD: React.FC<{ story: RobloxShortStory }> = ({ story }) => {
  const frame = useCurrentFrame();

  const currentCaption = story.captions.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        fontFamily: "'Nunito', 'Montserrat', 'Open Sans', sans-serif",
      }}
    >
      {currentCaption && (
        <div
          style={{
            position: 'absolute',
            left: 60,
            right: 60,
            top: '69.5%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              color: '#FFFFFF',
              fontSize: 76,
              fontWeight: 900,
              textAlign: 'center',
              lineHeight: 1.15,
              letterSpacing: '-1.5px',
              WebkitTextStroke: '8px #000000',
              paintOrder: 'stroke fill',
              textShadow: '0 6px 12px rgba(0, 0, 0, 0.85)',
              padding: '8px 16px',
              textTransform: 'none',
            }}
          >
            {currentCaption.text.split(/(\s+)/).map((chunk, i) => {
              const word = chunk.trim();
              const stressed = word.length > 1 && word === word.toUpperCase() && /[A-Z]/.test(word);
              if (!word) return chunk;
              return (
                <span key={i} style={{ color: stressed ? '#FDE047' : '#FFFFFF' }}>
                  {chunk}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
