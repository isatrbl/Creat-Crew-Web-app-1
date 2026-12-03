import Konva from 'konva';
import {
  Download,
  Eraser,
  Highlighter,
  PenTool,
  Send,
  Share2,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type {
  CollaborativeStroke,
  StudioChatMessage,
  StudioUserPresence,
} from '../types';

interface CollaborativeStudioViewProps {
  onOpenAuth: () => void;
  onPublishCanvas: (blob: Blob, previewUrl: string) => void;
}

const PRESET_ROOMS = [
  { id: 'sala-principal', label: 'Sala Principal' },
  { id: 'urban-sketch', label: 'Rascunho Urbano' },
  { id: 'personagens', label: 'Personagens' },
];

const SWATCHES = ['#111111', '#D62822', '#1E3A8A', '#059669', '#D97706', '#7C3AED'];

const LOGICAL_WIDTH = 1200;
const LOGICAL_HEIGHT = 760;

export function CollaborativeStudioView({
  onOpenAuth,
  onPublishCanvas,
}: CollaborativeStudioViewProps) {
  const { user, profile } = useAuth();
  const [roomId, setRoomId] = useState('sala-principal');
  const [roomName, setRoomName] = useState('Sala Principal do Coletivo');
  const [customRoomInput, setCustomRoomInput] = useState('');

  const [tool, setTool] = useState<'pen' | 'marker' | 'eraser'>('pen');
  const [color, setColor] = useState('#111111');
  const [strokeSize, setStrokeSize] = useState(4);

  const [connected, setConnected] = useState(false);
  const [canCollaborate, setCanCollaborate] = useState(false);
  const [users, setUsers] = useState<StudioUserPresence[]>([]);
  const [remoteCursors, setRemoteCursors] = useState<
    Record<string, { userName: string; color: string; x: number; y: number }>
  >({});
  const [notes, setNotes] = useState<StudioChatMessage[]>([]);
  const [chatText, setChatText] = useState('');
  const [studioNotice, setStudioNotice] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const bgLayerRef = useRef<Konva.Layer | null>(null);
  const drawLayerRef = useRef<Konva.Layer | null>(null);
  const activeLineRef = useRef<Konva.Line | null>(null);
  const currentPointsRef = useRef<number[]>([]);
  const isDrawingRef = useRef(false);
  const renderedStrokeIdsRef = useRef<Set<string>>(new Set());
  const strokeNodesRef = useRef<Map<string, Konva.Line>>(new Map());
  const pendingStrokesRef = useRef<CollaborativeStroke[] | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const selfUserIdRef = useRef<string>('');
  const lastCursorSentRef = useRef<number>(0);

  const toolRef = useRef(tool);
  const colorRef = useRef(color);
  const strokeSizeRef = useRef(strokeSize);
  const canCollaborateRef = useRef(canCollaborate);

  useEffect(() => {
    toolRef.current = tool;
  }, [tool]);

  useEffect(() => {
    colorRef.current = color;
  }, [color]);

  useEffect(() => {
    strokeSizeRef.current = strokeSize;
  }, [strokeSize]);

  useEffect(() => {
    canCollaborateRef.current = canCollaborate;
  }, [canCollaborate]);

  const appendStrokeToCanvas = useCallback((stroke: CollaborativeStroke) => {
    const layer = drawLayerRef.current;
    if (!layer) return;
    if (renderedStrokeIdsRef.current.has(stroke.id)) return;

    renderedStrokeIdsRef.current.add(stroke.id);
    const line = new Konva.Line({
      id: stroke.id,
      points: stroke.points,
      stroke: stroke.tool === 'eraser' ? '#000000' : stroke.color,
      strokeWidth: stroke.tool === 'marker' ? stroke.size * 2.2 : stroke.size,
      opacity: stroke.tool === 'marker' ? 0.45 : 1,
      tension: 0.4,
      lineCap: 'round',
      lineJoin: 'round',
      globalCompositeOperation: stroke.tool === 'eraser' ? 'destination-out' : 'source-over',
    });
    strokeNodesRef.current.set(stroke.id, line);
    layer.add(line);
    layer.batchDraw();
  }, []);

  const clearCanvasNodes = useCallback(() => {
    const layer = drawLayerRef.current;
    if (!layer) return;
    layer.destroyChildren();
    renderedStrokeIdsRef.current.clear();
    strokeNodesRef.current.clear();
    layer.batchDraw();
  }, []);

  const removeStrokeFromCanvas = useCallback((strokeId: string) => {
    const node = strokeNodesRef.current.get(strokeId);
    if (node) {
      node.destroy();
      strokeNodesRef.current.delete(strokeId);
      renderedStrokeIdsRef.current.delete(strokeId);
      drawLayerRef.current?.batchDraw();
    }
  }, []);

  // Initialize Konva Stage once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = new Konva.Stage({
      container,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    });

    const bgLayer = new Konva.Layer({ listening: false });
    const paperRect = new Konva.Rect({
      x: 0,
      y: 0,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
      fill: '#FFFFFF',
    });
    bgLayer.add(paperRect);

    const drawLayer = new Konva.Layer();

    stage.add(bgLayer);
    stage.add(drawLayer);

    stageRef.current = stage;
    bgLayerRef.current = bgLayer;
    drawLayerRef.current = drawLayer;

    const fitScale = () => {
      if (!containerRef.current || !stageRef.current) return;
      const width = containerRef.current.clientWidth;
      if (!width) return;
      const scale = width / LOGICAL_WIDTH;
      stageRef.current.width(width);
      stageRef.current.height(LOGICAL_HEIGHT * scale);
      stageRef.current.scale({ x: scale, y: scale });
    };

    fitScale();
    const observer = new ResizeObserver(fitScale);
    observer.observe(container);

    // Flush any strokes buffered before mount
    if (pendingStrokesRef.current) {
      for (const s of pendingStrokesRef.current) {
        appendStrokeToCanvas(s);
      }
      pendingStrokesRef.current = null;
    }

    const getLogicalPointer = () => {
      const pos = stage.getPointerPosition();
      if (!pos) return null;
      const scale = stage.scaleX() || 1;
      return {
        x: Math.round((pos.x / scale) * 10) / 10,
        y: Math.round((pos.y / scale) * 10) / 10,
      };
    };

    stage.on('pointerdown', () => {
      if (!canCollaborateRef.current) {
        setStudioNotice('Entre com seu e-mail para desenhar junto ao coletivo.');
        return;
      }
      const pt = getLogicalPointer();
      if (!pt) return;

      isDrawingRef.current = true;
      currentPointsRef.current = [pt.x, pt.y, pt.x + 0.1, pt.y + 0.1];

      const activeTool = toolRef.current;
      const activeLine = new Konva.Line({
        points: currentPointsRef.current,
        stroke: activeTool === 'eraser' ? '#000000' : colorRef.current,
        strokeWidth:
          activeTool === 'marker' ? strokeSizeRef.current * 2.2 : strokeSizeRef.current,
        opacity: activeTool === 'marker' ? 0.45 : 1,
        tension: 0.4,
        lineCap: 'round',
        lineJoin: 'round',
        globalCompositeOperation: activeTool === 'eraser' ? 'destination-out' : 'source-over',
      });
      activeLineRef.current = activeLine;
      drawLayer.add(activeLine);
      drawLayer.batchDraw();
    });

    stage.on('pointermove', () => {
      const pt = getLogicalPointer();
      if (!pt) return;

      const now = Date.now();
      if (now - lastCursorSentRef.current > 45 && wsRef.current?.readyState === WebSocket.OPEN) {
        lastCursorSentRef.current = now;
        wsRef.current.send(JSON.stringify({ type: 'cursor:move', x: pt.x, y: pt.y }));
      }

      if (!isDrawingRef.current || !activeLineRef.current) return;
      currentPointsRef.current = [...currentPointsRef.current, pt.x, pt.y];
      activeLineRef.current.points(currentPointsRef.current);
      drawLayer.batchDraw();
    });

    const finishStroke = () => {
      if (!isDrawingRef.current || !activeLineRef.current) return;
      isDrawingRef.current = false;

      const points = currentPointsRef.current;
      const localLine = activeLineRef.current;
      activeLineRef.current = null;

      const strokeId =
        typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      localLine.id(strokeId);
      renderedStrokeIdsRef.current.add(strokeId);
      strokeNodesRef.current.set(strokeId, localLine);

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'stroke:add',
            stroke: {
              id: strokeId,
              color: colorRef.current,
              size: strokeSizeRef.current,
              tool: toolRef.current,
              points,
            },
          }),
        );
      }
    };

    stage.on('pointerup pointerleave pointercancel', finishStroke);

    return () => {
      observer.disconnect();
      stage.destroy();
      stageRef.current = null;
      bgLayerRef.current = null;
      drawLayerRef.current = null;
    };
  }, [appendStrokeToCanvas]);

  // Connect / Reconnect WebSocket when room or user auth changes
  useEffect(() => {
    let active = true;
    let reconnectTimer: number | null = null;
    let socket: WebSocket | null = null;

    const connect = async () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      let token = '';
      if (user && user.emailVerified) {
        try {
          token = await user.getIdToken();
        } catch {
          token = '';
        }
      }

      socket.onopen = () => {
        if (!active || !socket) return;
        setConnected(true);
        setStudioNotice(null);
        socket.send(
          JSON.stringify({
            type: 'room:join',
            roomId,
            token,
            userName: profile?.displayName || user?.displayName || 'Visitante',
            crewId: profile?.crewId || '',
          }),
        );
      };

      socket.onmessage = (event) => {
        if (!active) return;
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(event.data as string) as Record<string, unknown>;
        } catch {
          return;
        }

        if (data.type === 'room:init') {
          setRoomName((data.roomName as string) || roomId);
          setCanCollaborate(Boolean(data.authenticated));
          selfUserIdRef.current = (data.selfUserId as string) || '';
          setUsers((data.users as StudioUserPresence[]) || []);
          setNotes((data.notes as StudioChatMessage[]) || []);
          setRemoteCursors({});

          const initialStrokes = (data.strokes as CollaborativeStroke[]) || [];
          if (drawLayerRef.current) {
            clearCanvasNodes();
            for (const s of initialStrokes) {
              appendStrokeToCanvas(s);
            }
          } else {
            pendingStrokesRef.current = initialStrokes;
          }
          return;
        }

        if (data.type === 'stroke:added' && data.stroke) {
          appendStrokeToCanvas(data.stroke as CollaborativeStroke);
          return;
        }

        if (data.type === 'stroke:removed' && typeof data.strokeId === 'string') {
          removeStrokeFromCanvas(data.strokeId);
          return;
        }

        if (data.type === 'canvas:cleared') {
          clearCanvasNodes();
          if (typeof data.by === 'string') {
            setStudioNotice(`Tela limpa por ${data.by}.`);
          }
          return;
        }

        if (data.type === 'presence:updated' && Array.isArray(data.users)) {
          const list = data.users as StudioUserPresence[];
          setUsers(list);
          const activeIds = new Set(list.map((u) => u.userId));
          setRemoteCursors((prev) => {
            const next: typeof prev = {};
            for (const [k, v] of Object.entries(prev)) {
              if (activeIds.has(k)) next[k] = v;
            }
            return next;
          });
          return;
        }

        if (data.type === 'cursor:moved' && typeof data.userId === 'string') {
          if (data.userId === selfUserIdRef.current) return;
          setRemoteCursors((prev) => ({
            ...prev,
            [data.userId as string]: {
              userName: (data.userName as string) || 'Artista',
              color: (data.color as string) || '#D62822',
              x: Number(data.x) || 0,
              y: Number(data.y) || 0,
            },
          }));
          return;
        }

        if (data.type === 'chat:message' && data.message) {
          const msg = data.message as StudioChatMessage;
          setNotes((prev) => [...prev.slice(-99), msg]);
          return;
        }

        if (data.type === 'error' && typeof data.message === 'string') {
          setStudioNotice(data.message);
        }
      };

      socket.onclose = () => {
        if (!active) return;
        setConnected(false);
        reconnectTimer = window.setTimeout(() => {
          void connect();
        }, 2000);
      };
    };

    void connect();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
      wsRef.current = null;
    };
  }, [
    roomId,
    user,
    profile?.displayName,
    profile?.crewId,
    appendStrokeToCanvas,
    clearCanvasNodes,
    removeStrokeFromCanvas,
  ]);

  const handleUndo = () => {
    if (!canCollaborate) {
      onOpenAuth();
      return;
    }
    wsRef.current?.send(JSON.stringify({ type: 'stroke:undo' }));
  };

  const handleClear = () => {
    if (!canCollaborate) {
      onOpenAuth();
      return;
    }
    wsRef.current?.send(JSON.stringify({ type: 'canvas:clear' }));
  };

  const handleExportOrPublish = (publish: boolean) => {
    const stage = stageRef.current;
    if (!stage) return;

    // Export at logical resolution so drawing quality is crisp
    const prevScale = stage.scaleX() || 1;
    const prevWidth = stage.width();
    const prevHeight = stage.height();

    stage.scale({ x: 1, y: 1 });
    stage.width(LOGICAL_WIDTH);
    stage.height(LOGICAL_HEIGHT);

    const canvas = stage.toCanvas({ pixelRatio: 1 });

    stage.scale({ x: prevScale, y: prevScale });
    stage.width(prevWidth);
    stage.height(prevHeight);

    canvas.toBlob((blob) => {
      if (!blob) return;
      if (publish) {
        if (!user || !user.emailVerified) {
          onOpenAuth();
          return;
        }
        const previewUrl = URL.createObjectURL(blob);
        onPublishCanvas(blob, previewUrl);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `creat-crew-${roomId}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
    }, 'image/png');
  };

  const handleJoinCustomRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customRoomInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .slice(0, 32);
    if (cleaned.length >= 2) {
      setRoomId(cleaned);
      setCustomRoomInput('');
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCollaborate) {
      onOpenAuth();
      return;
    }
    const text = chatText.trim();
    if (!text) return;
    wsRef.current?.send(JSON.stringify({ type: 'chat:send', text }));
    setChatText('');
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-16 space-y-6">
      {/* Studio Header & Room Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#2A2018]/12 dark:border-[#F4EFE6]/10">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#221C18] dark:text-[#F4EFE6]">
            Estúdio Colaborativo — {roomName}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#685D53] dark:text-[#A89F93] mt-1">
            <span>{connected ? 'Sincronizado em tempo real' : 'Reconectando ao servidor...'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{users.length} conectados</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Sala: {roomId}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#EDE4D3]/80 dark:bg-[#191B24] rounded-xl border border-[#2A2018]/10 dark:border-[#F4EFE6]/10">
            {PRESET_ROOMS.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoomId(r.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  roomId === r.id
                    ? 'bg-[#FFFDF7] dark:bg-[#242733] text-[#221C18] dark:text-[#F4EFE6] shadow-xs'
                    : 'text-[#685D53] dark:text-[#A89F93] hover:text-[#221C18] dark:hover:text-[#F4EFE6]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleJoinCustomRoom} className="flex items-center gap-1.5">
            <input
              type="text"
              value={customRoomInput}
              onChange={(e) => setCustomRoomInput(e.target.value)}
              placeholder="Código da sala..."
              className="w-32 px-3 py-1.5 text-xs bg-[#FFFDF7] dark:bg-[#181A22] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172554] whitespace-nowrap shrink-0"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>

      {!canCollaborate && (
        <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/12 dark:border-[#F4EFE6]/12 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#4B4036] dark:text-[#D5CDC0]">
            Você está visualizando a prancheta em tempo real. Conecte seu e-mail para desenhar, conversar e publicar no portfólio.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-4 py-2 rounded-lg bg-[#D62822] text-white text-xs font-semibold hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
          >
            Entrar para Desenhar
          </button>
        </div>
      )}

      {studioNotice && (
        <div className="text-xs text-[#4B4036] dark:text-[#D5CDC0] bg-[#EDE4D3]/70 dark:bg-[#191B24] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-lg px-4 py-2">
          {studioNotice}
        </div>
      )}

      {/* Main Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Canvas + Toolbar */}
        <div className="lg:col-span-9 space-y-4">
          {/* Drawing Toolbar */}
          <div className="bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#EDE4D3]/75 dark:bg-[#20232E] rounded-xl">
                <button
                  type="button"
                  onClick={() => setTool('pen')}
                  title="Caneta"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    tool === 'pen'
                      ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#D62822] dark:text-[#FF6B63] shadow-xs'
                      : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                  }`}
                >
                  <PenTool
                    className={`w-3.5 h-3.5 ${
                      tool === 'pen'
                        ? 'text-[#D62822] dark:text-[#FF6B63]'
                        : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                    }`}
                  />
                  <span>Caneta</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTool('marker')}
                  title="Marcador"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    tool === 'marker'
                      ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#D62822] dark:text-[#FF6B63] shadow-xs'
                      : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                  }`}
                >
                  <Highlighter
                    className={`w-3.5 h-3.5 ${
                      tool === 'marker'
                        ? 'text-[#D62822] dark:text-[#FF6B63]'
                        : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                    }`}
                  />
                  <span>Marcador</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTool('eraser')}
                  title="Borracha"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    tool === 'eraser'
                      ? 'bg-[#FFFDF7] dark:bg-[#2A2E3D] text-[#D62822] dark:text-[#FF6B63] shadow-xs'
                      : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                  }`}
                >
                  <Eraser
                    className={`w-3.5 h-3.5 ${
                      tool === 'eraser'
                        ? 'text-[#D62822] dark:text-[#FF6B63]'
                        : 'text-[#1E3A8A] dark:text-[#7AA2FF]'
                    }`}
                  />
                  <span>Borracha</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 px-2">
                {SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Cor ${swatch}`}
                    onClick={() => {
                      setColor(swatch);
                      if (tool === 'eraser') setTool('pen');
                    }}
                    className={`w-6 h-6 rounded-full border transition-transform ${
                      color === swatch && tool !== 'eraser'
                        ? 'scale-110 ring-2 ring-[#221C18] dark:ring-[#F4EFE6] ring-offset-2 dark:ring-offset-[#181A22]'
                        : 'border-[#2A2018]/20 dark:border-white/25'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Selecionar cor personalizada"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value);
                    if (tool === 'eraser') setTool('pen');
                  }}
                  className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </div>

              <div className="flex items-center gap-2 px-2">
                <span className="text-xs font-mono tabular-nums text-[#685D53] dark:text-[#A89F93] w-10">
                  {strokeSize}px
                </span>
                <input
                  type="range"
                  min={2}
                  max={36}
                  value={strokeSize}
                  onChange={(e) => setStrokeSize(Number(e.target.value))}
                  aria-label="Espessura do traço"
                  className="w-24 accent-[#D62822]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2A2018]/12 dark:border-[#F4EFE6]/15 text-xs font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Desfazer</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-xs font-semibold text-[#D62822] dark:text-[#FF6B63] hover:bg-red-50 dark:hover:bg-red-950/50 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportOrPublish(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2A2018]/12 dark:border-[#F4EFE6]/15 text-xs font-semibold text-[#1E3A8A] dark:text-[#7AA2FF] hover:bg-[#EDE4D3]/60 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportOrPublish(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D62822] text-white text-xs font-semibold hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 text-white" />
                <span>Publicar no Portfólio</span>
              </button>
            </div>
          </div>

          {/* Konva Canvas Surface with Remote Cursors */}
          <div className="relative bg-white border border-[#2A2018]/14 dark:border-[#F4EFE6]/15 rounded-2xl overflow-hidden shadow-xs touch-none">
            <div ref={containerRef} className="w-full aspect-[1200/760] cursor-crosshair" />

            {/* Remote Artist Live Cursors */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {Object.entries(remoteCursors).map(([uid, cursor]) => (
                <div
                  key={uid}
                  className="absolute -translate-x-1 -translate-y-1 transition-transform duration-75"
                  style={{
                    left: `${(cursor.x / LOGICAL_WIDTH) * 100}%`,
                    top: `${(cursor.y / LOGICAL_HEIGHT) * 100}%`,
                  }}
                >
                  <div
                    className="w-3 h-3 rounded-full border-2 border-white shadow-xs"
                    style={{ backgroundColor: cursor.color }}
                  />
                  <span
                    className="mt-1 inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold text-white whitespace-nowrap shadow-xs"
                    style={{ backgroundColor: cursor.color }}
                  >
                    {cursor.userName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Presence & Live Studio Chat Sidebar */}
        <aside className="lg:col-span-3 bg-[#FFFDF7] dark:bg-[#181A22] border border-[#2A2018]/10 dark:border-[#F4EFE6]/10 rounded-2xl p-4 flex flex-col h-[540px]">
          <div className="pb-3 border-b border-[#2A2018]/10 dark:border-[#F4EFE6]/10">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#221C18] dark:text-[#F4EFE6]">
                <Users className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-[#7AA2FF]" />
                Artistas na sala
              </span>
              <span className="text-xs font-mono tabular-nums text-[#685D53] dark:text-[#A89F93]">
                {users.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#4B4036] dark:text-[#D5CDC0] max-h-20 overflow-y-auto">
              {users.map((u) => (
                <span key={u.userId} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: u.color }}
                  />
                  <span className="truncate max-w-[120px]">{u.userName}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
            {notes.length === 0 ? (
              <p className="text-xs text-[#685D53]/80 dark:text-[#A89F93]/80 text-center py-8">
                Combine referências ou peça feedback aos artistas desta sala.
              </p>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="text-xs leading-relaxed">
                  <span className="font-semibold text-[#221C18] dark:text-[#F4EFE6]">{n.userName}</span>{' '}
                  <span className="font-mono text-[10px] text-[#685D53]/80 dark:text-[#A89F93]/80">
                    {n.crewId}
                  </span>
                  <p className="text-[#4B4036] dark:text-[#D5CDC0] mt-0.5 break-words">{n.text}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendChat} className="pt-3 border-t border-[#2A2018]/10 dark:border-[#F4EFE6]/10 flex gap-2">
            <input
              type="text"
              maxLength={300}
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={canCollaborate ? 'Enviar nota na sala...' : 'Entre para enviar...'}
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#FAF5EC] dark:bg-[#20232E] text-[#221C18] dark:text-[#F4EFE6] border border-[#2A2018]/14 dark:border-[#F4EFE6]/12 rounded-lg focus:outline-none focus:border-[#1E3A8A] dark:focus:border-[#7AA2FF]"
            />
            <button
              type="submit"
              aria-label="Enviar mensagem"
              className="p-2 rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172554] transition-colors shrink-0"
            >
              <Send className="w-3.5 h-3.5 text-white" />
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
