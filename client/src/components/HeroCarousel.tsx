import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CarouselSlide {
  src: string;
  alt: string;
  tag: string;
  caption: string;
}

const DEFAULT_SLIDES: CarouselSlide[] = [
  {
    src: '/images/carousel-1.jpg',
    alt: 'Indian startup founders having a sunlit coffee chat in Bengaluru',
    tag: 'Bengaluru · Coffee Chat',
    caption: 'Turn shared roots into warm 15-minute founder chats',
  },
  {
    src: '/images/carousel-2.jpg',
    alt: 'Indian startup founder and engineer collaborating in a sunlit studio',
    tag: 'Early-Stage Teams',
    caption: 'Find high-craft Seed & Series A teams hiring builders',
  },
  {
    src: '/images/carousel-3.jpg',
    alt: 'Indian software builder crafting a personalized cold email',
    tag: 'Zero AI Slop',
    caption: 'Short, fact-grounded emails founders actually reply to',
  },
  {
    src: '/images/carousel-4.jpg',
    alt: 'Indian startup founders connecting in a modern co-working lounge',
    tag: 'Proofr Network',
    caption: '24 curated Indian startups across AI, DevTools & Fintech',
  },
];

/**
 * Seamless infinite horizontal carousel:
 * appends a clone of the first slide at the end so advancing from the last
 * slide never rewinds backwards, then silently resets to index 0 on transitionEnd.
 */
export function HeroCarousel({ slides = DEFAULT_SLIDES }: { slides?: CarouselSlide[] }) {
  const [trackIndex, setTrackIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);

  const extendedSlides = slides.length > 1 ? [...slides, slides[0]] : slides;
  const activeDot = trackIndex % slides.length;

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setAnimate(true);
      setTrackIndex((prev) => prev + 1);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const handleTransitionEnd = () => {
    if (trackIndex >= slides.length) {
      setAnimate(false);
      setTrackIndex(0);
    }
  };

  const goPrev = () => {
    if (trackIndex === 0) {
      setAnimate(false);
      setTrackIndex(slides.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimate(true);
          setTrackIndex(slides.length - 1);
        });
      });
      return;
    }
    setAnimate(true);
    setTrackIndex((prev) => prev - 1);
  };

  const goNext = () => {
    setAnimate(true);
    setTrackIndex((prev) => prev + 1);
  };

  const goTo = (idx: number) => {
    setAnimate(true);
    setTrackIndex(idx);
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        position: 'relative',
        flex: '1 1 540px',
        minWidth: 300,
        height: 236,
        borderRadius: 14,
        overflow: 'hidden',
        border: '1px solid var(--border)',
        boxShadow: '0 12px 28px rgba(4, 47, 46, 0.16)',
        background: '#042f2e',
      }}
    >
      <div
        onTransitionEnd={handleTransitionEnd}
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          willChange: 'transform',
          transform: `translate3d(-${trackIndex * 100}%, 0, 0)`,
          transition: animate
            ? 'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'none',
        }}
      >
        {extendedSlides.map((slide, idx) => {
          const isCurrent = idx === trackIndex;
          return (
            <div
              key={`${slide.src}-${idx}`}
              style={{
                position: 'relative',
                minWidth: '100%',
                height: '100%',
                overflow: 'hidden',
              }}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 22%',
                  display: 'block',
                  transform: isCurrent ? 'scale(1.03)' : 'scale(1)',
                  transition: 'transform 4.2s ease-out',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(to top, rgba(4, 47, 46, 0.88) 0%, rgba(4, 47, 46, 0.22) 52%, transparent 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: '16px 20px',
                }}
              >
                <span
                  style={{
                    alignSelf: 'flex-start',
                    fontFamily: 'var(--mono)',
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: '#fcd34d',
                    background: 'rgba(4, 47, 46, 0.72)',
                    border: '1px solid rgba(252, 211, 77, 0.35)',
                    padding: '2px 8px',
                    borderRadius: 999,
                    marginBottom: 6,
                  }}
                >
                  {slide.tag}
                </span>
                <div
                  style={{
                    color: '#ffffff',
                    fontFamily: 'var(--font-display)',
                    fontSize: 15.5,
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {slide.caption}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        aria-label="Previous slide"
        onClick={goPrev}
        style={{
          position: 'absolute',
          left: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 32,
          height: 32,
          borderRadius: '50%',
          border: '1px solid rgba(255, 255, 255, 0.28)',
          background: 'rgba(4, 47, 46, 0.55)',
          backdropFilter: 'blur(6px)',
          color: '#ffffff',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <ChevronLeft size={16} />
      </button>

      <button
        type="button"
        aria-label="Next slide"
        onClick={goNext}
        style={{
          position: 'absolute',
          right: 10,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 32,
          height: 32,
          borderRadius: '50%',
          border: '1px solid rgba(255, 255, 255, 0.28)',
          background: 'rgba(4, 47, 46, 0.55)',
          backdropFilter: 'blur(6px)',
          color: '#ffffff',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <ChevronRight size={16} />
      </button>

      <div
        style={{
          position: 'absolute',
          right: 18,
          bottom: 18,
          display: 'flex',
          gap: 6,
        }}
      >
        {slides.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Show slide ${i + 1}`}
            onClick={() => goTo(i)}
            style={{
              width: i === activeDot ? 22 : 7,
              height: 7,
              borderRadius: 999,
              border: 0,
              padding: 0,
              cursor: 'pointer',
              background: i === activeDot ? '#f59e0b' : 'rgba(255, 255, 255, 0.45)',
              transition: 'width 0.3s ease, background-color 0.3s ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}
