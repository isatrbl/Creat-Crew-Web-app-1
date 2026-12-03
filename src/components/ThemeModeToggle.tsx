import { motion } from 'motion/react';
import React, { useEffect, useRef } from 'react';

interface ThemeModeToggleProps {
  isDark: boolean;
  onToggle: (event: React.MouseEvent<HTMLButtonElement>) => void;
  mode?: 'dark' | 'light';
  hue?: number;
  saturation?: number;
  brightness?: number;
}

const VERTEX_SHADER = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_hover;
uniform float u_checked;
uniform float u_dark_mode;

float hash(vec2 p) {
  return fract(sin(dot(mod(p, 256.0), vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);

  vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 edge = abs(uv - 0.5) * 2.0;
  float bevel = smoothstep(0.65, 1.0, max(edge.x, edge.y));
  vec3 normal = normalize(vec3(
    -(uv.x - 0.5) * (0.45 + 0.9 * bevel),
    -(uv.y - 0.5) * (0.55 + 1.1 * bevel),
    1.0
  ));

  vec2 lightXY = mix(vec2(-0.35, 0.55), u_pointer * vec2(0.85, 0.75), u_hover);
  vec3 keyLight = normalize(vec3(lightXY.x, lightXY.y, 0.85));
  vec3 rimLight = normalize(vec3(0.45, -0.65, 0.45));

  float diff = max(0.0, dot(normal, keyLight));
  float spec = pow(max(0.0, dot(reflect(-keyLight, normal), vec3(0.0, 0.0, 1.0))), 26.0);
  float rim = pow(max(0.0, dot(normal, rimLight)), 3.0);

  vec3 darkBaseTop = vec3(0.118, 0.125, 0.165);
  vec3 darkBaseBot = vec3(0.072, 0.078, 0.105);
  vec3 lightBaseTop = vec3(0.992, 0.978, 0.945);
  vec3 lightBaseBot = vec3(0.945, 0.916, 0.865);

  vec3 base = mix(
    mix(lightBaseBot, lightBaseTop, uv.y),
    mix(darkBaseBot, darkBaseTop, uv.y),
    u_dark_mode
  );

  vec2 orbPos = vec2(0.5 + 0.22 * sin(u_time * 0.55), 0.5 + 0.18 * cos(u_time * 0.45));
  float orbDist = length((uv - orbPos) * vec2(aspect, 1.0));
  vec3 dayAccent = vec3(0.14, 0.34, 0.88);
  vec3 nightAccent = vec3(0.84, 0.22, 0.16);
  vec3 accent = mix(dayAccent, nightAccent, u_checked);

  float sheenWave = 0.5 + 0.5 * sin(centered.x * 2.2 - u_time * 0.85 + centered.y * 1.4);
  vec3 col = base;
  col += mix(0.02, 0.075, u_dark_mode) * diff;
  col += accent * exp(-orbDist * 2.4) * mix(0.09, 0.22, u_hover * 0.65 + 0.35);
  col += accent * sheenWave * 0.035;
  col += vec3(1.0) * spec * mix(0.06, 0.14 + 0.12 * u_hover, u_dark_mode);
  col += mix(dayAccent, vec3(0.55, 0.72, 1.0), u_dark_mode) * rim * 0.04;

  float grain = (hash(gl_FragCoord.xy) - 0.5) * 0.014;
  col += grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 0.78);
}
`;

export function ThemeModeToggle({
  isDark,
  onToggle,
  mode = 'dark',
  hue = 0,
  saturation = 1.0,
  brightness = 1.0,
}: ThemeModeToggleProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    hover: 0,
    targetHover: 0,
    pointerX: 0,
    pointerY: 0,
    checked: isDark ? 1 : 0,
    targetChecked: isDark ? 1 : 0,
    darkMode: mode === 'dark' ? 1 : 0,
  });

  useEffect(() => {
    stateRef.current.targetChecked = isDark ? 1 : 0;
    stateRef.current.darkMode = mode === 'dark' ? 1 : 0;
  }, [isDark, mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (!canvas || !button) return;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_res');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uPointer = gl.getUniformLocation(program, 'u_pointer');
    const uHover = gl.getUniformLocation(program, 'u_hover');
    const uChecked = gl.getUniformLocation(program, 'u_checked');
    const uDarkMode = gl.getUniformLocation(program, 'u_dark_mode');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(button.clientWidth * dpr));
      const h = Math.max(1, Math.round(button.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(button);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let last = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      st.hover += (st.targetHover - st.hover) * Math.min(1, dt * 8);
      st.checked += (st.targetChecked - st.checked) * Math.min(1, dt * 7);

      resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reducedMotion ? 1.2 : now / 1000);
      gl.uniform2f(uPointer, st.pointerX, st.pointerY);
      gl.uniform1f(uHover, st.hover);
      gl.uniform1f(uChecked, st.checked);
      gl.uniform1f(uDarkMode, st.darkMode);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame(last);

    return () => {
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    stateRef.current.pointerX = Math.max(-1, Math.min(1, nx));
    stateRef.current.pointerY = Math.max(-1, Math.min(1, ny));
    stateRef.current.targetHover = 1;
  };

  const handlePointerLeave = () => {
    stateRef.current.targetHover = 0;
  };

  const isDarkSurface = mode === 'dark';

  return (
    <button
      ref={buttonRef}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Desativar modo noturno' : 'Ativar modo noturno'}
      onClick={onToggle}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        filter:
          hue === 0 && saturation === 1 && brightness === 1
            ? undefined
            : `hue-rotate(${hue}deg) saturate(${saturation}) brightness(${brightness})`,
      }}
      className={`group relative isolate overflow-hidden inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border backdrop-blur-md transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer active:translate-y-[1px] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D62822] ${
        isDarkSurface
          ? 'bg-[#181A22]/72 border-[#F4EFE6]/18 text-[#F4EFE6] hover:bg-[#181A22]/85 hover:border-[#F4EFE6]/28 shadow-[0_6px_16px_-6px_rgba(8,10,22,0.42),inset_0_1px_1px_rgba(255,255,255,0.16)]'
          : 'bg-[#FAF5EC]/78 border-[#2A2018]/14 text-[#221C18] hover:bg-[#FAF5EC]/92 hover:border-[#1E3A8A]/35 shadow-[0_6px_14px_-6px_rgba(42,32,24,0.14),inset_0_1px_1px_rgba(255,255,255,0.85)]'
      }`}
    >
      {/* Translucent WebGL Soft-Surface Shader Layer */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full block opacity-80"
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2.5 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
      />

      <span className="relative z-10 text-[11px] font-semibold tracking-tight">
        {isDark ? 'Modo Noturno' : 'Modo Claro'}
      </span>

      {/* Compact Recessed Switch Well */}
      <span
        aria-hidden="true"
        className={`relative z-10 w-9 h-[18px] rounded-full p-0.5 overflow-hidden transition-colors duration-300 shadow-[inset_0_1.5px_4px_rgba(0,0,0,0.6),inset_0_-1px_0_rgba(255,255,255,0.14)] ${
          isDark
            ? 'bg-gradient-to-r from-[#171230] via-[#271842] to-[#361423]'
            : 'bg-gradient-to-r from-[#1A2644] to-[#243763]'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 460, damping: 28 }}
          className={`relative z-10 w-3.5 h-3.5 rounded-full flex items-center justify-center shadow-[0_1.5px_4px_rgba(0,0,0,0.45)] ${
            isDark
              ? 'ml-auto bg-gradient-to-br from-[#F97316] to-[#D62822] text-white'
              : 'mr-auto bg-gradient-to-b from-white to-[#DCE4F5] text-[#1E3A8A]'
          }`}
        >
          {isDark ? (
            <svg viewBox="0 0 20 20" className="w-2.5 h-2.5" fill="currentColor">
              <path d="M14.8 12.6A5.8 5.8 0 0 1 7.4 5.2a5.8 5.8 0 1 0 7.4 7.4z" />
            </svg>
          ) : (
            <svg viewBox="0 0 20 20" className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="10" cy="10" r="3.4" fill="currentColor" stroke="none" />
              <path strokeLinecap="round" d="M10 2.5v1.6M10 15.9v1.6M2.5 10h1.6M15.9 10h1.6" />
            </svg>
          )}
        </motion.span>
      </span>
    </button>
  );
}
