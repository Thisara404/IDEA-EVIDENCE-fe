'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  theme?: 'dark' | 'light';
  variant?: 'hero' | 'workspace'; // hero = rich silk, workspace = calm subtle backdrop
};

export function SilkFabricBackground({ theme, variant = 'hero' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetLightRef = useRef<number>(theme === 'light' ? 1.0 : 0.0);
  const targetWorkspaceRef = useRef<number>(variant === 'workspace' ? 1.0 : 0.0);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    targetWorkspaceRef.current = variant === 'workspace' ? 1.0 : 0.0;
  }, [variant]);

  useEffect(() => {
    if (theme) {
      targetLightRef.current = theme === 'light' ? 1.0 : 0.0;
    } else if (typeof document !== 'undefined') {
      const attr = document.documentElement.getAttribute('data-theme');
      targetLightRef.current = attr === 'light' ? 1.0 : 0.0;
    }
  }, [theme]);

  useEffect(() => {
    if (variant === 'workspace') {
      setWebglReady(false);
      return;
    }

    const isMobileOrCoarse =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 ||
        window.matchMedia('(pointer: coarse)').matches);

    if (isMobileOrCoarse) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let cleanupFn: (() => void) | null = null;

    const initWebgl = () => {
      if (cancelled) return;
      const readThemeLight = (): number => {
        if (theme) return theme === 'light' ? 1.0 : 0.0;
        return document.documentElement.getAttribute('data-theme') === 'light'
          ? 1.0
          : 0.0;
      };

      targetLightRef.current = readThemeLight();

      const gl = canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      });

      if (!gl) {
        return;
      }

    const vertSrc = `
      attribute vec2 p;
      void main() { gl_Position = vec4(p, 0.0, 1.0); }
    `;

    // Domain-warped flowing silk cloth shader with directional satin sheen + fine grain
    const fragSrc = `
      precision highp float;
      uniform vec2 u_res;
      uniform float u_time;
      uniform float u_light;
      uniform float u_workspace;

      float fold(vec2 uv, float t) {
        vec2 p = uv * 2.4;
        for (int i = 1; i < 5; i++) {
          float fi = float(i);
          p.x += 0.35 / fi * sin(fi * 1.9 * p.y + t * 0.45 + 0.6 * fi);
          p.y += 0.35 / fi * cos(fi * 1.7 * p.x - t * 0.38 + 0.4 * fi);
        }
        return 0.5 + 0.5 * sin(p.x * 2.2 + p.y * 1.4);
      }

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / max(u_res.xy, vec2(1.0));
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 st = (uv - 0.5) * vec2(aspect, 1.0);

        float t = u_time * 0.42;
        float h = fold(st, t);

        // Surface normal from neighboring heights for directional satin specular sheen
        float hx = fold(st + vec2(0.015, 0.0), t);
        float hy = fold(st + vec2(0.0, 0.015), t);
        vec3 normal = normalize(vec3((h - hx) * 18.0, (h - hy) * 18.0, 1.0));
        vec3 lightDir = normalize(vec3(-0.4, 0.55, 0.72));
        float spec = pow(max(dot(normal, lightDir), 0.0), 4.0);
        float rim  = pow(1.0 - max(normal.z, 0.0), 2.2);

        // Dark Obsidian-Graphite & Cool Steel Satin (#0E0F0F -> #1D1E21, titanium-cobalt sheen, subtle emerald rim — no loud purple)
        // Calm specular crests & rim in signed-in workspace views so dark mode stays serene
        vec3 dBase   = vec3(0.055, 0.057, 0.060);
        vec3 dShadow = vec3(0.114, 0.118, 0.129);
        vec3 dSheen  = vec3(0.365, 0.435, 0.560);
        vec3 dRim    = vec3(0.145, 0.475, 0.390);
        float dFoldAmt = mix(0.92, 0.36, u_workspace);
        float dSpecAmt = mix(0.30, 0.085, u_workspace);
        float dRimAmt  = mix(0.09, 0.025, u_workspace);
        vec3 darkCol = mix(dBase, dShadow, smoothstep(0.15, 0.85, h) * dFoldAmt);
        darkCol += dSheen * spec * dSpecAmt;
        darkCol += dRim * rim * dRimAmt * smoothstep(0.3, 0.9, uv.x);

        // Light Satin Frost (#F5F7FC -> #E6EBF8, #A5B4FC soft highlights)
        vec3 lBase   = vec3(0.961, 0.969, 0.988);
        vec3 lFold   = vec3(0.902, 0.922, 0.973);
        vec3 lIndigo = vec3(0.647, 0.706, 0.988);
        vec3 lightCol = mix(lBase, lFold, smoothstep(0.2, 0.85, h));
        lightCol = mix(lightCol, lIndigo, spec * mix(0.30, 0.18, u_workspace));

        vec3 col = mix(darkCol, lightCol, clamp(u_light, 0.0, 1.0));
        // Subtle woven film grain (prevents color banding)
        col += (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.022;

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    const prog = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !prog) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.useProgram(prog);
    setWebglReady(true);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uLight = gl.getUniformLocation(prog, 'u_light');
    const uWorkspace = gl.getUniformLocation(prog, 'u_workspace');

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let currentLight = targetLightRef.current;
    let currentWorkspace = targetWorkspaceRef.current;
    let raf = 0;
    let elapsed = 0;
    let lastTimestamp = performance.now();

    const renderFrame = (
      timeSec: number,
      lightMix: number,
      workspaceMix: number,
    ) => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, timeSec);
      gl.uniform1f(uLight, lightMix);
      gl.uniform1f(uWorkspace, workspaceMix);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const resize = () => {
      canvas.width = Math.max(1, Math.floor(window.innerWidth * 0.5));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * 0.5));
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (reducedMotion) {
        renderFrame(2.0, targetLightRef.current, targetWorkspaceRef.current);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    const observer = new MutationObserver(() => {
      targetLightRef.current = readThemeLight();
      if (reducedMotion) {
        currentLight = targetLightRef.current;
        renderFrame(2.0, currentLight, targetWorkspaceRef.current);
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    if (reducedMotion) {
      renderFrame(2.0, currentLight, currentWorkspace);
      cleanupFn = () => {
        observer.disconnect();
        window.removeEventListener('resize', resize);
        if (buf) gl.deleteBuffer(buf);
        gl.deleteProgram(prog);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      };
      return;
    }

    let lastDraw = 0;
    const tick = (now: number) => {
      if (!document.hidden) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        return;
      }
      if (now - lastDraw < 42) return;
      lastDraw = now;

      const dt = Math.min(0.05, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      // Gently slow cloth ripple speed in calm workspace mode
      elapsed += dt * (1.0 - 0.35 * currentWorkspace);

      // Smoothly crossfade dark <-> light palette on the GPU
      const target = targetLightRef.current;
      if (Math.abs(target - currentLight) > 0.002) {
        currentLight += (target - currentLight) * Math.min(1, dt * 8);
      } else {
        currentLight = target;
      }

      const targetWs = targetWorkspaceRef.current;
      if (Math.abs(targetWs - currentWorkspace) > 0.002) {
        currentWorkspace += (targetWs - currentWorkspace) * Math.min(1, dt * 6);
      } else {
        currentWorkspace = targetWs;
      }

      renderFrame(elapsed, currentLight, currentWorkspace);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else if (!raf) {
        lastTimestamp = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (!document.hidden) {
      raf = requestAnimationFrame(tick);
    }

    cleanupFn = () => {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (buf) gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
    };

    const timer = window.setTimeout(initWebgl, 450);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cleanupFn?.();
    };
  }, [theme, variant]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 ${
        variant === 'hero' ? 'opacity-100' : 'opacity-35'
      }`}
      style={{
        background:
          'radial-gradient(120% 90% at 15% 10%, rgba(111, 140, 250, 0.12), transparent 55%), radial-gradient(100% 80% at 85% 90%, rgba(34, 176, 122, 0.08), transparent 55%), var(--bg-canvas)',
      }}
    >
      {variant === 'hero' && (
        <canvas
          ref={canvasRef}
          className={`hidden h-full w-full transition-opacity duration-500 md:block ${
            webglReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
