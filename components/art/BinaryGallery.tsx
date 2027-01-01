"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

type GalleryImage = { src: string; title: string };

function BinaryPicture({ image }: { image: GalleryImage }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  function draw(photo: HTMLImageElement) {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const cols = 120, rows = 48;
    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const sampler = sample.getContext("2d");
    if (!sampler) return;

    // Sample the same centered crop shown by the underlying photograph.
    const width = cols * 8, height = rows * 12;
    const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
    const cropW = width / scale, cropH = height / scale;
    sampler.drawImage(photo, (photo.naturalWidth - cropW) / 2, (photo.naturalHeight - cropH) / 2,
      cropW, cropH, 0, 0, cols, rows);
    const { data } = sampler.getImageData(0, 0, cols, rows);
    ctx.clearRect(0, 0, width, height);
    ctx.font = "bold 12px monospace";
    ctx.textBaseline = "top";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = 4 * (y * cols + x);
        const tone = (data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07) / 255;
        ctx.fillStyle = `rgba(135, 247, 238, ${0.10 + 0.90 * Math.sqrt(tone)})`;
        ctx.fillText(tone > 0.45 ? "1" : "0", x * 8, y * 12);
      }
    }
    setReady(true);
  }

  return <div className={`binary-picture${ready ? " rendered" : ""}`}>
    {/* A native image supplies the full-color fallback and canvas sampling source. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={image.src} alt={image.title} onLoad={event => draw(event.currentTarget)} />
    <canvas ref={canvas} width={960} height={576} aria-hidden="true" />
  </div>;
}

export function BinaryGallery({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState<boolean | null>(null);
  const reducedMotion = useReducedMotion();
  const playing = autoPlay ?? reducedMotion === false;
  const slideCount = images.length;
  useEffect(() => {
    if (!playing || slideCount < 2) return;
    const timer = window.setTimeout(() => setIndex(i => (i + 1) % slideCount), 6000);
    return () => window.clearTimeout(timer);
  }, [index, playing, slideCount]);

  function navigate(direction: number) {
    setAutoPlay(false);
    setIndex(i => (i + direction + slideCount) % slideCount);
  }

  const image = images[index];
  return <figure className="binary-gallery">
    <BinaryPicture key={image.src} image={image} />
    <figcaption>
      <span aria-live={playing ? "off" : "polite"}>{image.title}</span>
      {images.length > 1 && <div className="binary-controls">
        <button type="button" aria-label="Previous image" onClick={() => navigate(-1)}><ChevronLeft /></button>
        <button type="button" aria-label={playing ? "Pause slideshow" : "Play slideshow"} onClick={() => setAutoPlay(!playing)}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button type="button" aria-label="Next image" onClick={() => navigate(1)}><ChevronRight /></button>
      </div>}
    </figcaption>
  </figure>;
}
