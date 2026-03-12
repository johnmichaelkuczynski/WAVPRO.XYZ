import { useRef, useState, useCallback, useEffect } from "react";
import {
  Upload,
  Play,
  Pause,
  SkipBack,
  Volume2,
  VolumeX,
  Circle,
  Square,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import * as THREE from "three";
import {
  setupSphere, animateSphere,
  setupCube, animateCube,
  setupTorus, animateTorus,
  setupOctahedron, animateOctahedron,
  setupDodecahedron, animateDodecahedron,
  setupTorusKnot, animateTorusKnot,
  setupTetrahedron, animateTetrahedron,
  setupCylinder, animateCylinder,
  setupCone, animateCone,
  setupTerrain, animateTerrain,
  setupGalaxy, animateGalaxy,
  setupTunnel, animateTunnel,
  setupPyramid, animatePyramid,
} from "../lib/visualizations";

type VisualizerMode = "sphere" | "cube" | "torus" | "octahedron" | "dodecahedron" | "torusknot" | "tetrahedron" | "cylinder" | "cone" | "terrain" | "galaxy" | "tunnel" | "pyramid";

const MODE_LABELS: Record<VisualizerMode, string> = {
  sphere: "Sphere",
  cube: "Cube",
  torus: "Torus",
  octahedron: "Octahedron",
  dodecahedron: "Dodecahedron",
  torusknot: "Torus Knot",
  tetrahedron: "Tetrahedron",
  cylinder: "Cylinder",
  cone: "Cone",
  terrain: "Terrain",
  galaxy: "Galaxy",
  tunnel: "Tunnel",
  pyramid: "Pyramid",
};

const MODES: VisualizerMode[] = ["sphere", "cube", "torus", "octahedron", "dodecahedron", "torusknot", "tetrahedron", "cylinder", "cone", "terrain", "galaxy", "tunnel", "pyramid"];

export default function Visualizer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number>(0);
  const meshesRef = useRef<THREE.Object3D[]>([]);
  const clockRef = useRef(new THREE.Clock());
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordMimeRef = useRef<string>("video/mp4");

  const [fileName, setFileName] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [mode, setMode] = useState<VisualizerMode>("sphere");
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragCountRef = useRef(0);
  const [audioSessionId, setAudioSessionId] = useState(0);
  const audioUrlRef = useRef<string | null>(null);

  const initAudio = useCallback((file: File) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
    }

    const url = URL.createObjectURL(file);
    audioUrlRef.current = url;
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.src = url;
    audioRef.current = audio;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    const ctx = audioCtxRef.current;

    if (sourceRef.current) {
      sourceRef.current.disconnect();
    }

    const source = ctx.createMediaElementSource(audio);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.82;
    source.connect(analyser);
    analyser.connect(ctx.destination);

    sourceRef.current = source;
    analyserRef.current = analyser;

    audio.addEventListener("loadedmetadata", () => setDuration(audio.duration));
    audio.addEventListener("timeupdate", () => setCurrentTime(audio.currentTime));
    audio.addEventListener("ended", () => {
      setIsPlaying(false);
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
        recorderRef.current = null;
        setIsRecording(false);
      }
    });

    setFileName(file.name);
    setHasAudio(true);
    setCurrentTime(0);
    setAudioSessionId((prev) => prev + 1);

    audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  }, []);

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) initAudio(file);
    },
    [initAudio],
  );

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    const ctx = audioCtxRef.current;
    if (!audio || !ctx) return;
    if (ctx.state === "suspended") await ctx.resume();
    if (audio.paused) {
      await audio.play();
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const restart = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(!isMuted);
  }, [isMuted]);

  const startRecording = useCallback(() => {
    const renderer = rendererRef.current;
    const audioCtx = audioCtxRef.current;
    const analyser = analyserRef.current;
    if (!renderer || !audioCtx || !analyser) return;

    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    const canvasStream = renderer.domElement.captureStream(30);
    const dest = audioCtx.createMediaStreamDestination();
    analyser.connect(dest);
    dest.stream.getAudioTracks().forEach((t) => canvasStream.addTrack(t));

    chunksRef.current = [];
    const mimeType = MediaRecorder.isTypeSupported("video/mp4;codecs=avc1,mp4a.40.2")
      ? "video/mp4;codecs=avc1,mp4a.40.2"
      : MediaRecorder.isTypeSupported("video/mp4")
        ? "video/mp4"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
          ? "video/webm;codecs=vp9,opus"
          : "video/webm";
    recordMimeRef.current = mimeType;
    const recorder = new MediaRecorder(canvasStream, { mimeType, videoBitsPerSecond: 5000000 });

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      setDownloadUrl(URL.createObjectURL(blob));
      analyser.disconnect(dest);
    };

    recorder.start(100);
    recorderRef.current = recorder;
    setIsRecording(true);
  }, [downloadUrl]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    recorder.stop();
    recorderRef.current = null;
    setIsRecording(false);
  }, []);

  const seek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const t = Number(e.target.value);
    audio.currentTime = t;
    setCurrentTime(t);
  }, []);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    const container = containerRef.current;
    const analyser = analyserRef.current;
    if (!container || !analyser) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x050510);
    rendererRef.current = renderer;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    for (const obj of meshesRef.current) {
      if (obj.parent) obj.parent.remove(obj);
    }
    meshesRef.current = [];

    const setupMap: Record<VisualizerMode, () => void> = {
      sphere: () => setupSphere(scene, camera, meshesRef),
      cube: () => setupCube(scene, camera, meshesRef),
      torus: () => setupTorus(scene, camera, meshesRef),
      octahedron: () => setupOctahedron(scene, camera, meshesRef),
      dodecahedron: () => setupDodecahedron(scene, camera, meshesRef),
      torusknot: () => setupTorusKnot(scene, camera, meshesRef),
      tetrahedron: () => setupTetrahedron(scene, camera, meshesRef),
      cylinder: () => setupCylinder(scene, camera, meshesRef),
      cone: () => setupCone(scene, camera, meshesRef),
      terrain: () => setupTerrain(scene, camera, meshesRef),
      galaxy: () => setupGalaxy(scene, camera, meshesRef),
      tunnel: () => setupTunnel(scene, camera, meshesRef),
      pyramid: () => setupPyramid(scene, camera, meshesRef),
    };
    setupMap[mode]();

    const clock = clockRef.current;
    clock.start();

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      analyser.getByteFrequencyData(dataArray);

      let bass = 0, mid = 0, treble = 0;
      const third = Math.floor(bufferLength / 3);
      for (let i = 0; i < third; i++) bass += dataArray[i];
      for (let i = third; i < third * 2; i++) mid += dataArray[i];
      for (let i = third * 2; i < bufferLength; i++) treble += dataArray[i];
      bass = bass / third / 255;
      mid = mid / third / 255;
      treble = treble / (bufferLength - third * 2) / 255;

      const animateMap: Record<VisualizerMode, () => void> = {
        sphere: () => animateSphere(meshesRef, dataArray, bass, mid, treble, elapsed),
        cube: () => animateCube(meshesRef, dataArray, bass, mid, treble, elapsed),
        torus: () => animateTorus(meshesRef, dataArray, bass, mid, treble, elapsed),
        octahedron: () => animateOctahedron(meshesRef, dataArray, bass, mid, treble, elapsed),
        dodecahedron: () => animateDodecahedron(meshesRef, dataArray, bass, mid, treble, elapsed),
        torusknot: () => animateTorusKnot(meshesRef, dataArray, bass, mid, treble, elapsed),
        tetrahedron: () => animateTetrahedron(meshesRef, dataArray, bass, mid, treble, elapsed),
        cylinder: () => animateCylinder(meshesRef, dataArray, bass, mid, treble, elapsed, camera),
        cone: () => animateCone(meshesRef, dataArray, bass, mid, treble, elapsed),
        terrain: () => animateTerrain(meshesRef, dataArray, bass, mid, treble, elapsed),
        galaxy: () => animateGalaxy(meshesRef, dataArray, bass, mid, treble, elapsed, camera),
        tunnel: () => animateTunnel(meshesRef, dataArray, bass, mid, treble, elapsed, camera),
        pyramid: () => animatePyramid(meshesRef, dataArray, bass, mid, treble, elapsed, camera),
      };
      animateMap[mode]();

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
      meshesRef.current.forEach((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const m = (obj as THREE.Mesh).material;
        if (m) { if (Array.isArray(m)) m.forEach((mt) => mt.dispose()); else (m as THREE.Material).dispose(); }
        obj.traverse((child) => {
          if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
          const cm = (child as THREE.Mesh).material;
          if (cm) { if (Array.isArray(cm)) cm.forEach((mt) => mt.dispose()); else (cm as THREE.Material).dispose(); }
        });
      });
      meshesRef.current = [];
      renderer.dispose();
      scene.clear();
    };
  }, [hasAudio, mode, audioSessionId]);

  const onDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCountRef.current++;
    if (dragCountRef.current === 1) setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCountRef.current--;
    if (dragCountRef.current === 0) setIsDragging(false);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const onDropAnywhere = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      dragCountRef.current = 0;
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && (file.type.startsWith("audio/") || /\.(mp3|wav)$/i.test(file.name))) {
        initAudio(file);
      }
    },
    [initAudio],
  );

  return (
    <div
      className="relative min-h-screen bg-[#050510] text-white flex flex-col overflow-hidden"
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDropAnywhere}
    >
      <div ref={containerRef} className="absolute inset-0" />

      {isDragging && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="border-2 border-dashed border-purple-400 rounded-3xl p-20 text-center animate-pulse">
            <Upload className="w-16 h-16 mx-auto mb-4 text-purple-400" />
            <p className="text-purple-300 text-xl font-medium">Drop your audio file</p>
            <p className="text-white/40 text-sm mt-2">MP3 or WAV</p>
          </div>
        </div>
      )}

      <div className="relative z-10 flex flex-col min-h-screen pointer-events-none">
        <header className="flex items-center justify-between px-6 py-4 pointer-events-auto">
          <h1 className="text-lg font-semibold tracking-tight bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Music Visualizer
          </h1>
          {hasAudio && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => { const i = MODES.indexOf(mode); setMode(MODES[(i - 1 + MODES.length) % MODES.length]); }}
                className="p-1.5 text-white/50 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex gap-1 overflow-x-auto max-w-[500px] scrollbar-hide">
                {MODES.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`px-3 py-1.5 text-xs rounded-full transition-all whitespace-nowrap ${
                      mode === m ? "bg-white/20 text-white" : "text-white/50 hover:text-white/80"
                    }`}
                  >
                    {MODE_LABELS[m]}
                  </button>
                ))}
              </div>
              <button
                onClick={() => { const i = MODES.indexOf(mode); setMode(MODES[(i + 1) % MODES.length]); }}
                className="p-1.5 text-white/50 hover:text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </header>

        <div className="flex-1 flex items-center justify-center pointer-events-auto">
          {!hasAudio && (
            <label className="cursor-pointer group">
              <input type="file" accept=".mp3,.wav,audio/*" onChange={handleFile} className="hidden" />
              <div className="border-2 border-dashed border-white/20 rounded-2xl p-16 text-center hover:border-purple-400/50 transition-colors group-hover:bg-white/[0.02]">
                <Upload className="w-12 h-12 mx-auto mb-4 text-white/30 group-hover:text-purple-400 transition-colors" />
                <p className="text-white/60 text-lg mb-2">Drag & drop your audio file anywhere</p>
                <p className="text-white/30 text-sm">or click here to browse — MP3 and WAV supported</p>
              </div>
            </label>
          )}
        </div>

        {hasAudio && (
          <div className="px-6 pb-6 pointer-events-auto">
            <div className="max-w-2xl mx-auto backdrop-blur-xl bg-white/[0.06] rounded-2xl p-5 border border-white/10">
              <div className="flex items-center gap-4 mb-3">
                <button onClick={restart} className="text-white/60 hover:text-white transition-colors">
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={togglePlay}
                  className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 flex items-center justify-center hover:scale-105 transition-transform"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white/80 truncate">{fileName}</p>
                </div>
                <button onClick={toggleMute} className="text-white/60 hover:text-white transition-colors">
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <div className="w-px h-5 bg-white/10" />
                {!isRecording && !downloadUrl && (
                  <button
                    onClick={startRecording}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                  >
                    <Circle className="w-3 h-3 fill-current" />
                    Record
                  </button>
                )}
                {isRecording && (
                  <button
                    onClick={stopRecording}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full bg-red-500/30 text-red-300 hover:bg-red-500/40 transition-colors animate-pulse"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Stop
                  </button>
                )}
                {downloadUrl && !isRecording && (
                  <div className="flex items-center gap-1">
                    <a
                      href={downloadUrl}
                      download={`${fileName.replace(/\.[^.]+$/, "")}-visualizer.${recordMimeRef.current.includes("mp4") ? "mp4" : "webm"}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-full bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors"
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </a>
                    <button
                      onClick={startRecording}
                      className="flex items-center gap-1.5 px-2 py-1.5 text-xs rounded-full text-white/40 hover:text-white/70 transition-colors"
                    >
                      <Circle className="w-3 h-3 fill-current" />
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-white/40 w-10 text-right tabular-nums">{formatTime(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 0}
                  value={currentTime}
                  onChange={seek}
                  step={0.1}
                  className="flex-1 h-1 accent-purple-500 cursor-pointer"
                />
                <span className="text-xs text-white/40 w-10 tabular-nums">{formatTime(duration)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

