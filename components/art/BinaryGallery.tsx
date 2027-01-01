"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { segmentImage } from "./segmentImage";

type GalleryImage = { src: string; title: string };
const cols = 160, rows = 96, cell = 6;
const colors = ["#182557", "#fd9972", "#53d7d6", "#bda5ff"];

function VisionPicture({ image, moving, onInspect }: { image: GalleryImage; moving: boolean; onInspect: () => void }) {
  const photoRef = useRef<HTMLImageElement>(null);
  const [clusterCount, setClusterCount] = useState(4);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [counts, setCounts] = useState<number[]>([]);
  const [split, setSplit] = useState(48);


  function analyze(photo: HTMLImageElement, k: number) {
    const ctx = canvas.current?.getContext("2d");
    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const sampler = sample.getContext("2d");
    if (!ctx || !sampler) return;
    const scale = Math.max(cols / photo.naturalWidth, rows / photo.naturalHeight);
    const w = cols / scale, h = rows / scale;
    sampler.drawImage(photo, (photo.naturalWidth - w) / 2, (photo.naturalHeight - h) / 2, w, h, 0, 0, cols, rows);
    const { data } = sampler.getImageData(0, 0, cols, rows);
    const { groups, counts } = segmentImage(data, k);
    ctx.fillStyle = "#080e22";
    ctx.fillRect(0, 0, cols * cell, rows * cell);
    ctx.font = "8px monospace";
    for (let p = 0; p < groups.length; p++) {
      const x = p % cols, y = Math.floor(p / cols);
      const edge = (x > 0 && groups[p-1] !== groups[p]) || (y > 0 && groups[p-cols] !== groups[p]);
      ctx.fillStyle = edge ? "#d4fffb" : colors[groups[p]];
      ctx.fillRect(x * cell, y * cell, cell, cell);
      if (x % 3 === 0 && y % 2 === 0) {
        ctx.fillStyle = groups[p] === 0 ? "#415482" : "#192a5288";
        ctx.fillText(String(groups[p] % 2), x * cell, y * cell + cell);
      }
    }
    setCounts(Array.from(counts));
  }

  function inspect(value: number) {
    setSplit(value);
    onInspect();
  }

  return <>
    <div className={`vision-field${counts.length ? " ready" : ""}${moving ? " sweeping" : ""}`} style={{ "--scan": `${split}%` } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={photoRef} src={image.src} alt={image.title} onLoad={event => analyze(event.currentTarget, clusterCount)} />
      <canvas ref={canvas} width={cols * cell} height={rows * cell} aria-hidden="true" />
      {counts.length > 0 && <>
        <span className="vision-boundary" aria-hidden="true"><b>‹ ›</b></span>
        <input className="vision-scrub" type="range" min="0" max="100" value={split}
          aria-label="Compare photograph with color clusters" aria-valuetext={`${split}% photograph`}
          onFocus={() => inspect(split)} onChange={event => inspect(Number(event.target.value))} />
      </>}
    </div>
    {counts.length > 0 && <div className="vision-settings">
      <label>Clusters <select value={clusterCount} onChange={event => {
        const k = Number(event.target.value);
        setClusterCount(k);
        onInspect();
        if (photoRef.current) analyze(photoRef.current, k);
      }}>
        {[2, 3, 4].map(k => <option key={k}>{k}</option>)}
      </select></label>
      <div className="vision-results">
      <span>Cluster share</span>
      {counts.map((count, i) => <span key={i}><i style={{ background: colors[i] }} />{Math.round(count * 100 / (rows * cols))}%</span>)}
      </div>
    </div>}
  </>;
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
    <header className="vision-heading"><strong>Color segmentation</strong><span>k-means · RGB</span></header>
    <VisionPicture key={image.src} image={image} moving={playing && !reducedMotion} onInspect={() => setAutoPlay(false)} />
    <figcaption>
      <div><strong aria-live={playing ? "off" : "polite"}>{image.title}</strong><small>Drag to compare the photo and its clusters.</small></div>
      <div className="binary-controls">
        {slideCount > 1 && <button type="button" aria-label="Previous image" onClick={() => navigate(-1)}><ChevronLeft /></button>}
        <button type="button" aria-label={playing ? "Pause slideshow" : "Play slideshow"} onClick={() => setAutoPlay(!playing)}>
          {playing ? <Pause /> : <Play />}
        </button>
        {slideCount > 1 && <button type="button" aria-label="Next image" onClick={() => navigate(1)}><ChevronRight /></button>}
      </div>
    </figcaption>
  </figure>;
}
