"use client";

import { type SyntheticEvent, useEffect, useState } from "react";

interface ImageViewerOverlayProps {
  image: {
    src: string;
    title: string;
  } | null;
  onClose: () => void;
}

export function ImageViewerOverlay({
  image,
  onClose,
}: ImageViewerOverlayProps) {
  const [viewerScale, setViewerScale] = useState(1);
  const [viewerNaturalSize, setViewerNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!image) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [image, onClose]);

  useEffect(() => {
    setViewerScale(1);
    setViewerNaturalSize(null);
  }, [image]);

  const getFitScale = (width: number, height: number) => {
    if (typeof window === "undefined") {
      return 1;
    }

    const availableWidth = window.innerWidth - 160;
    const availableHeight = window.innerHeight - 220;

    return Math.min(1, availableWidth / width, availableHeight / height);
  };

  const handleImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    setViewerNaturalSize({ width: naturalWidth, height: naturalHeight });
    setViewerScale(getFitScale(naturalWidth, naturalHeight));
  };

  const zoomOut = () => {
    setViewerScale((current) => Math.max(0.25, Number((current - 0.25).toFixed(2))));
  };

  const zoomIn = () => {
    setViewerScale((current) => Math.min(4, Number((current + 0.25).toFixed(2))));
  };

  const zoomToOriginal = () => {
    setViewerScale(1);
  };

  const zoomToFit = () => {
    if (!viewerNaturalSize) {
      return;
    }

    setViewerScale(getFitScale(viewerNaturalSize.width, viewerNaturalSize.height));
  };

  if (!image) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="absolute left-4 right-4 top-4 z-10 md:left-6 md:right-6">
        <div
          className="flex items-center justify-between rounded-[24px] border border-white/10 bg-slate-950/80 px-4 py-3 shadow-2xl md:px-6"
          onClick={(event) => event.stopPropagation()}
        >
          <div>
            <p className="text-sm font-semibold text-slate-100">{image.title}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
              {viewerNaturalSize
                ? `${viewerNaturalSize.width} x ${viewerNaturalSize.height}`
                : "Loading image"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              onClick={(event) => {
                event.stopPropagation();
                zoomOut();
              }}
              type="button"
            >
              -
            </button>
            <button
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              onClick={(event) => {
                event.stopPropagation();
                zoomToOriginal();
              }}
              type="button"
            >
              100%
            </button>
            <button
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              onClick={(event) => {
                event.stopPropagation();
                zoomToFit();
              }}
              type="button"
            >
              Fit
            </button>
            <button
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              onClick={(event) => {
                event.stopPropagation();
                zoomIn();
              }}
              type="button"
            >
              +
            </button>
            <button
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-white/10"
              onClick={(event) => {
                event.stopPropagation();
                onClose();
              }}
              type="button"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      <div
        className="overlay-scrollbar h-full w-full overflow-auto p-6 pt-28 md:p-10 md:pt-32"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex min-h-full min-w-full items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt={image.title}
            className="max-w-none"
            onLoad={handleImageLoad}
            src={image.src}
            style={{
              width: viewerNaturalSize
                ? `${viewerNaturalSize.width * viewerScale}px`
                : undefined,
              height: viewerNaturalSize
                ? `${viewerNaturalSize.height * viewerScale}px`
                : undefined,
            }}
          />
        </div>
      </div>
    </div>
  );
}
