"use client";

import { useEffect, useRef } from "react";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pulse: number;
}

interface Packet {
  from: number;
  to: number;
  t: number;
  speed: number;
  color: string;
}

export function AiCircuitBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const nodeCount = Math.min(58, Math.max(26, Math.floor((width * height) / 28000)));
    const nodes: Node[] = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 1.8 + Math.random() * 1.8,
      pulse: Math.random() * Math.PI * 2,
    }));

    const colors = ["#38bdf8", "#60a5fa", "#818cf8", "#22d3ee"];
    const packets: Packet[] = Array.from({ length: 18 }, () => ({
      from: Math.floor(Math.random() * nodeCount),
      to: Math.floor(Math.random() * nodeCount),
      t: Math.random(),
      speed: 0.008 + Math.random() * 0.012,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const maxDist = 175;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Update nodes
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        n.pulse += 0.03;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      }

      // Draw animated internet wires / neural connections
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.35;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.moveTo(nodes[i].x, nodes[i].y);
            // Subtle circuit elbow
            const midX = (nodes[i].x + nodes[j].x) / 2;
            ctx.lineTo(midX, nodes[i].y);
            ctx.lineTo(midX, nodes[j].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw traveling AI data packets along wires
      for (const p of packets) {
        const a = nodes[p.from];
        const b = nodes[p.to];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist > maxDist * 1.4 || p.from === p.to) {
          p.from = Math.floor(Math.random() * nodeCount);
          // pick a nearby node
          let best = (p.from + 1) % nodeCount;
          for (let k = 0; k < nodeCount; k++) {
            if (k !== p.from && Math.hypot(nodes[p.from].x - nodes[k].x, nodes[p.from].y - nodes[k].y) < maxDist) {
              best = k;
              break;
            }
          }
          p.to = best;
          p.t = 0;
        }
        p.t += p.speed;
        if (p.t >= 1) {
          p.from = p.to;
          p.t = 0;
          const candidates: number[] = [];
          for (let k = 0; k < nodeCount; k++) {
            if (k !== p.from && Math.hypot(nodes[p.from].x - nodes[k].x, nodes[p.from].y - nodes[k].y) < maxDist) {
              candidates.push(k);
            }
          }
          p.to = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : (p.from + 1) % nodeCount;
        }
        const px = a.x + (b.x - a.x) * p.t;
        const py = a.y + (b.y - a.y) * p.t;
        ctx.beginPath();
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Draw glowing AI nodes
      for (const n of nodes) {
        const glow = 0.45 + 0.35 * Math.sin(n.pulse);
        ctx.beginPath();
        ctx.fillStyle = `rgba(125, 211, 252, ${glow.toFixed(3)})`;
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(14,165,233,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.26),_transparent_55%),linear-gradient(135deg,#040917_0%,#0a1936_50%,#0f2757_100%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-90" />
    </div>
  );
}
