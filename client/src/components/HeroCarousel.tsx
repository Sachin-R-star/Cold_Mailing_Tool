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
    alt: 'Indian startup founders and engineer having a coffee chat in Bengaluru',
    tag: 'Bengaluru · Coffee Chat',
    caption: 'Turn shared roots into warm 15-minute founder chats',
  },
  {
    src: '/images/carousel-2.jpg',
    alt: 'Indian tech builders collaborating around a laptop in a startup office',
    tag: 'Early-Stage Teams',
    caption: 'Find high-craft Seed & Series A teams hiring builders',
  },
  {
    src: '/images/carousel-3.jpg',
    alt: 'Indian startup founder reading a personalized cold email on a laptop',
    tag: 'Zero AI Slop',
    caption: 'Short, fact-grounded emails founders actually reply to',
  },
  {
    src: '/images/carousel-4.jpg',
    alt: 'Indian engineers and founders discussing product ideas over coffee',
    tag: 'Proofr Network',
    caption: '24 curated Indian startups across AI, DevTools & Fintech',
  },
];

export function HeroCarousel({ slides = DEFAULT_SLIDES }: { slides?: CarouselSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const goPrev = () => setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setIndex((prev) => (prev + 1) % slides.length);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        position: 'relative',
        flex: '1 1 520px',
        minWidth: 300,
        height: 224,
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid var(--border)',
        boxShadow: '0 10px 26px rgba(4, 47, 46, 0.14)',
        background: '#042f2e',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          transform: `translateX(-${index * 100}%)`,
          transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {slides.map((slide) => (
          <div
            key={slide.src}
            style={{
              position: 'relative',
              minWidth: '100%',
              height: '100%',
            }}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center 25%',
                display: 'block',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(to top, rgba(4, 47, 46, 0.88) 0%, rgba(4, 47, 46, 0.25) 55%, transparent 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                padding: '14px 18px',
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
                  fontSize: 15,
                  fontWeight: 600,
                  letterSpacing: '-0.01em',
                }}
              >
                {slide.caption}
              </div>
            </div>
          </div>
        ))}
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
          background: 'rgba(4, 47, 46, 0.58)',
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
          background: 'rgba(4, 47, 46, 0.58)',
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
          right: 16,
          bottom: 16,
          display: 'flex',
          gap: 6,
        }}
      >
        {slides.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Show slide ${i + 1}`}
            onClick={() => setIndex(i)}
            style={{
              width: i === index ? 20 : 7,
              height: 7,
              borderRadius: 999,
              border: 0,
              padding: 0,
              cursor: 'pointer',
              background: i === index ? '#f59e0b' : 'rgba(255, 255, 255, 0.45)',
              transition: 'width 0.25s ease, background-color 0.25s ease',
            }}
          />
        ))}
      </div>
    </div>
  );
}
