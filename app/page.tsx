"use client";

import { Dashboard } from "@/components/dashboard";
import { ImageViewerOverlay } from "@/components/image-viewer-overlay";
import { useState } from "react";

interface ActiveImage {
  src: string;
  title: string;
}

export default function HomePage() {
  const [activeImage, setActiveImage] = useState<ActiveImage | null>(null);

  const handleOpenImage = (src: string, title: string) => {
    setActiveImage({ src, title });
  };

  return (
    <>
      <Dashboard
        onOpenImage={handleOpenImage}
      />

      <ImageViewerOverlay image={activeImage} onClose={() => setActiveImage(null)} />
    </>
  );
}
