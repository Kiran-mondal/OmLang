'use client';

import { useEffect, useRef } from 'react';

const DEFAULT_INK = '#58a6ff';

export default function Canvas({ scene, expanded = false }) {
  const ref = useRef(null);
  const box = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !scene) return;

    const { width, height, ops } = scene;

    const draw = () => {
    const ctx = canvas.getContext('2d');
    const ratio = window.devicePixelRatio || 1;

    // In visual mode the drawing grows to fill the panel, and is redrawn at the
    // larger size rather than stretched, so the lines stay sharp.
    let scale = 1;
    if (expanded && box.current) {
      const availableWidth = box.current.clientWidth - 8;
      const availableHeight = box.current.clientHeight - 8;
      if (availableWidth > 0 && availableHeight > 0) {
        scale = Math.min(availableWidth / width, availableHeight / height, 3);
        scale = Math.max(scale, 1);
      }
    }

    canvas.width = width * ratio * scale;
    canvas.height = height * ratio * scale;
    canvas.style.width = `${width * scale}px`;
    canvas.style.height = 'auto';        // keep the aspect ratio when it has to shrink
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = expanded ? '100%' : 'none';
    canvas.style.objectFit = 'contain';
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, width, height);

    let ink = DEFAULT_INK;
    for (const { op, args } of ops) {
      switch (op) {
        case 'clear':
          ctx.fillStyle = args[0] || '#0d1117';
          ctx.fillRect(0, 0, width, height);
          break;
        case 'color':
          ink = args[0] || DEFAULT_INK;
          break;
        case 'rect':
          ctx.fillStyle = ink;
          ctx.fillRect(args[0], args[1], args[2], args[3]);
          break;
        case 'circle':
          ctx.fillStyle = ink;
          ctx.beginPath();
          ctx.arc(args[0], args[1], Math.max(0, args[2]), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'line':
          ctx.strokeStyle = ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(args[0], args[1]);
          ctx.lineTo(args[2], args[3]);
          ctx.stroke();
          break;
        case 'text': {
          ctx.fillStyle = ink;
          const size = args[4] || 14;
          ctx.font = `${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textBaseline = 'top';
          const align = args[3] || 'left';
          ctx.textAlign = align === 'right' ? 'right' : align === 'center' ? 'center' : 'left';
          ctx.fillText(args[0], args[1], args[2]);
          ctx.textAlign = 'left';
          break;
        }
        default:
          break;
      }
    }
    };

    draw();
    window.addEventListener('resize', draw);
    // The panel has no height on the first paint after switching to visual
    // mode, so watch the box rather than measuring once.
    const observer =
      typeof ResizeObserver !== 'undefined' && box.current
        ? new ResizeObserver(() => draw())
        : null;
    if (observer && box.current) observer.observe(box.current);
    return () => {
      window.removeEventListener('resize', draw);
      if (observer) observer.disconnect();
    };
  }, [scene, expanded]);

  if (!scene) return null;

  return (
    <section className={`flex flex-col ${expanded ? "h-full min-h-0 flex-1 border-0 bg-transparent" : "shrink-0 border-t border-[#30363d] bg-[#010409]"}`} aria-label="Drawing output">
      {/* In visual mode the page draws its own heading, so this one is skipped. */}
      {!expanded && (
        <div className="flex items-center gap-2 border-b border-[#30363d] px-4">
          <h2 className="border-b-2 border-[#58a6ff] py-2 text-xs font-semibold uppercase tracking-wider text-[#e6edf3]">
            Visual Output
          </h2>
          <span className="mb-0.5 text-xs text-[#8b949e]">
            {scene.width} x {scene.height}
          </span>
        </div>
      )}
      <div
        ref={box}
        className={
          expanded
            ? 'flex min-h-0 flex-1 items-center justify-center overflow-hidden p-1'
            : 'no-scrollbar max-h-44 overflow-auto p-3 sm:max-h-72 sm:p-4'
        }
      >
        <canvas
          ref={ref}
          className="mx-auto block rounded border border-[#30363d]"
          aria-label="Program drawing"
        />
      </div>
    </section>
  );
}
