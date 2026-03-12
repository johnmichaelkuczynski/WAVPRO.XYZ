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
} from "lucide-react";
import * as THREE from "three";

type VisualizerMode = "terrain" | "sphere" | "galaxy" | "tunnel";

const MODE_LABELS: Record<VisualizerMode, string> = {
  terrain: "Terrain",
  sphere: "Sphere",
  galaxy: "Galaxy",
  tunnel: "Tunnel",
};

const MODES: VisualizerMode[] = ["terrain", "sphere", "galaxy", "tunnel"];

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

  const initAudio = useCallback((file: File) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    cancelAnimationFrame(rafRef.current);

    const url = URL.createObjectURL(file);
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

    if (mode === "sphere") setupSphere(scene, camera, meshesRef);
    else if (mode === "terrain") setupTerrain(scene, camera, meshesRef);
    else if (mode === "galaxy") setupGalaxy(scene, camera, meshesRef);
    else if (mode === "tunnel") setupTunnel(scene, camera, meshesRef);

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

      if (mode === "sphere") animateSphere(meshesRef, dataArray, bass, mid, treble, elapsed);
      else if (mode === "terrain") animateTerrain(meshesRef, dataArray, bass, mid, treble, elapsed, camera);
      else if (mode === "galaxy") animateGalaxy(meshesRef, dataArray, bass, mid, treble, elapsed, camera);
      else if (mode === "tunnel") animateTunnel(meshesRef, dataArray, bass, mid, treble, elapsed, camera);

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
      renderer.dispose();
      scene.clear();
    };
  }, [hasAudio, mode]);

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
            <div className="flex gap-1">
              {MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 text-xs rounded-full transition-all ${
                    mode === m ? "bg-white/20 text-white" : "text-white/50 hover:text-white/80"
                  }`}
                >
                  {MODE_LABELS[m]}
                </button>
              ))}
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

function setupSphere(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
) {
  camera.position.set(0, 0, 4);
  camera.lookAt(0, 0, 0);

  const geo = new THREE.IcosahedronGeometry(1.5, 5);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x8844ff,
    wireframe: true,
    transparent: true,
    opacity: 0.6,
  });
  const sphere = new THREE.Mesh(geo, mat);
  scene.add(sphere);

  const innerGeo = new THREE.IcosahedronGeometry(1.2, 3);
  const innerMat = new THREE.MeshBasicMaterial({
    color: 0x44aaff,
    wireframe: true,
    transparent: true,
    opacity: 0.3,
  });
  const inner = new THREE.Mesh(innerGeo, innerMat);
  scene.add(inner);

  const coreGeo = new THREE.SphereGeometry(0.3, 32, 32);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  const core = new THREE.Mesh(coreGeo, coreMat);
  scene.add(core);

  const particleCount = 2000;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const r = 2 + Math.random() * 6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    const c = new THREE.Color().setHSL(0.7 + Math.random() * 0.3, 0.8, 0.6);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.03, vertexColors: true, transparent: true, opacity: 0.7 });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  meshesRef.current = [sphere, inner, core, particles];
}

function animateSphere(
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
  _data: Uint8Array,
  bass: number,
  mid: number,
  treble: number,
  elapsed: number,
) {
  const [sphere, inner, core, particles] = meshesRef.current;
  if (!sphere || !inner || !core) return;

  const scale = 1 + bass * 0.8;
  sphere.scale.setScalar(scale);
  sphere.rotation.x = elapsed * 0.15 + bass * 0.5;
  sphere.rotation.y = elapsed * 0.2;
  (sphere as THREE.Mesh).material = (sphere as THREE.Mesh).material as THREE.MeshBasicMaterial;
  ((sphere as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHSL(
    (0.75 + bass * 0.2 + elapsed * 0.02) % 1, 0.85, 0.55 + treble * 0.2
  );

  inner.scale.setScalar(1 + mid * 0.6);
  inner.rotation.x = -elapsed * 0.1;
  inner.rotation.z = elapsed * 0.12;
  ((inner as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHSL(
    (0.55 + mid * 0.3 + elapsed * 0.01) % 1, 0.8, 0.5 + mid * 0.2
  );

  core.scale.setScalar(0.3 + bass * 0.5);
  ((core as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.5 + bass * 0.5;

  if (particles) {
    particles.rotation.y = elapsed * 0.05;
    particles.rotation.x = elapsed * 0.02;
    (particles as THREE.Points).material = (particles as THREE.Points).material as THREE.PointsMaterial;
    ((particles as THREE.Points).material as THREE.PointsMaterial).size = 0.02 + treble * 0.06;
  }
}

function setupTerrain(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
) {
  camera.position.set(0, 3, 5);
  camera.lookAt(0, 0, -5);

  const geo = new THREE.PlaneGeometry(20, 30, 128, 128);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x8844ff,
    wireframe: true,
    transparent: true,
    opacity: 0.5,
  });
  const plane = new THREE.Mesh(geo, mat);
  plane.rotation.x = -Math.PI / 2.5;
  plane.position.y = -1;
  plane.position.z = -5;
  scene.add(plane);

  const mirrorGeo = new THREE.PlaneGeometry(20, 30, 64, 64);
  const mirrorMat = new THREE.MeshBasicMaterial({
    color: 0x4488ff,
    wireframe: true,
    transparent: true,
    opacity: 0.2,
  });
  const mirror = new THREE.Mesh(mirrorGeo, mirrorMat);
  mirror.rotation.x = Math.PI / 2.5;
  mirror.position.y = 5;
  mirror.position.z = -5;
  scene.add(mirror);

  const sunGeo = new THREE.SphereGeometry(1.5, 32, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.9 });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(0, 2, -15);
  scene.add(sun);

  meshesRef.current = [plane, mirror, sun];
}

function animateTerrain(
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
  data: Uint8Array,
  bass: number,
  _mid: number,
  treble: number,
  elapsed: number,
  _camera: THREE.PerspectiveCamera,
) {
  const [plane, mirror, sun] = meshesRef.current;
  if (!plane) return;

  const planeGeo = (plane as THREE.Mesh).geometry as THREE.BufferGeometry;
  const positions = planeGeo.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const freqIdx = Math.floor(Math.abs(x) / 10 * data.length) % data.length;
    const freq = data[freqIdx] / 255;
    const wave = Math.sin(x * 0.5 + elapsed * 2) * Math.cos(y * 0.3 + elapsed) * (1 + bass * 3);
    positions.setZ(i, wave * freq * 2);
  }
  positions.needsUpdate = true;

  ((plane as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHSL(
    (0.75 + elapsed * 0.02) % 1, 0.8, 0.4 + bass * 0.3
  );

  if (mirror) {
    const mGeo = (mirror as THREE.Mesh).geometry as THREE.BufferGeometry;
    const mPos = mGeo.attributes.position;
    for (let i = 0; i < mPos.count; i++) {
      const x = mPos.getX(i);
      const y = mPos.getY(i);
      const wave = Math.sin(x * 0.3 + elapsed * 1.5) * Math.cos(y * 0.2 + elapsed * 0.8) * bass * 2;
      mPos.setZ(i, wave);
    }
    mPos.needsUpdate = true;
  }

  if (sun) {
    sun.scale.setScalar(1 + bass * 0.8);
    ((sun as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHSL(
      (0.05 + treble * 0.1) % 1, 0.9, 0.5 + treble * 0.3
    );
  }
}

function setupGalaxy(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
) {
  camera.position.set(0, 3, 5);
  camera.lookAt(0, 0, 0);

  const count = 8000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const arms = 5;

  for (let i = 0; i < count; i++) {
    const radius = Math.random() * 5;
    const armAngle = ((i % arms) / arms) * Math.PI * 2;
    const spin = radius * 1.2;
    const randomX = (Math.random() - 0.5) * 0.5 * (1 + radius * 0.1);
    const randomY = (Math.random() - 0.5) * 0.3;
    const randomZ = (Math.random() - 0.5) * 0.5 * (1 + radius * 0.1);

    positions[i * 3] = Math.cos(armAngle + spin) * radius + randomX;
    positions[i * 3 + 1] = randomY;
    positions[i * 3 + 2] = Math.sin(armAngle + spin) * radius + randomZ;

    const c = new THREE.Color();
    c.setHSL(0.6 + radius * 0.06, 0.9, 0.4 + Math.random() * 0.4);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({ size: 0.04, vertexColors: true, transparent: true, opacity: 0.9 });
  const galaxy = new THREE.Points(geo, mat);
  scene.add(galaxy);

  const coreGeo = new THREE.SphereGeometry(0.2, 16, 16);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const core = new THREE.Mesh(coreGeo, coreMat);
  scene.add(core);

  meshesRef.current = [galaxy, core];
}

function animateGalaxy(
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
  _data: Uint8Array,
  bass: number,
  mid: number,
  treble: number,
  elapsed: number,
  camera: THREE.PerspectiveCamera,
) {
  const [galaxy, core] = meshesRef.current;
  if (!galaxy) return;

  galaxy.rotation.y = elapsed * 0.1 + bass * 0.3;

  const positions = (galaxy as THREE.Points).geometry.attributes.position as THREE.BufferAttribute;
  const colors = (galaxy as THREE.Points).geometry.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const dist = Math.sqrt(x * x + z * z);
    const freqIdx = Math.floor((dist / 5) * 255) % 256;
    const lift = (freqIdx < 128 ? bass : treble) * 0.5;
    const baseY = (Math.random() - 0.5) * 0.01;
    positions.setY(i, positions.getY(i) * 0.95 + (baseY + lift * Math.sin(elapsed + dist)) * 0.05);

    const c = new THREE.Color();
    c.setHSL((0.6 + dist * 0.06 + bass * 0.1 + elapsed * 0.01) % 1, 0.9, 0.4 + mid * 0.3);
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  positions.needsUpdate = true;
  colors.needsUpdate = true;

  ((galaxy as THREE.Points).material as THREE.PointsMaterial).size = 0.03 + bass * 0.08;

  if (core) {
    core.scale.setScalar(0.2 + bass * 1.0);
  }

  camera.position.x = Math.sin(elapsed * 0.15) * 5;
  camera.position.z = Math.cos(elapsed * 0.15) * 5;
  camera.position.y = 2 + Math.sin(elapsed * 0.1) * 1.5;
  camera.lookAt(0, 0, 0);
}

function setupTunnel(
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
) {
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);

  const rings: THREE.Mesh[] = [];
  const ringCount = 40;
  for (let i = 0; i < ringCount; i++) {
    const geo = new THREE.TorusGeometry(1.5 + Math.random() * 0.5, 0.02, 8, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setHSL(0.7 + (i / ringCount) * 0.3, 0.8, 0.5),
      transparent: true,
      opacity: 0.6,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.z = -i * 1.2;
    ring.rotation.x = Math.random() * 0.3;
    ring.rotation.y = Math.random() * 0.3;
    scene.add(ring);
    rings.push(ring);
  }

  const count = 3000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 1.2 + Math.random() * 0.8;
    const z = -Math.random() * 50;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = Math.sin(angle) * r;
    positions[i * 3 + 2] = z;
    const c = new THREE.Color().setHSL(0.7 + Math.random() * 0.3, 0.9, 0.6);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.03, vertexColors: true, transparent: true, opacity: 0.7 });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  meshesRef.current = [...rings, particles];
}

function animateTunnel(
  meshesRef: React.MutableRefObject<THREE.Object3D[]>,
  data: Uint8Array,
  bass: number,
  mid: number,
  treble: number,
  elapsed: number,
  camera: THREE.PerspectiveCamera,
) {
  const objects = meshesRef.current;
  const particles = objects[objects.length - 1] as THREE.Points;
  const rings = objects.slice(0, -1) as THREE.Mesh[];

  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const freqIdx = Math.floor((i / rings.length) * data.length);
    const val = data[freqIdx] / 255;

    ring.position.z += 0.3 + bass * 0.5;
    if (ring.position.z > 5) ring.position.z -= rings.length * 1.2;

    const s = 1 + val * 1.5;
    ring.scale.setScalar(s);
    ring.rotation.z = elapsed * 0.5 + i * 0.1;
    ((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHSL(
      (0.7 + i * 0.008 + elapsed * 0.03) % 1, 0.85, 0.3 + val * 0.4
    );
    ((ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.3 + val * 0.7;
  }

  if (particles) {
    const pos = particles.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let z = pos.getZ(i) + 0.2 + bass * 0.3;
      if (z > 5) z -= 55;
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
    (particles.material as THREE.PointsMaterial).size = 0.02 + treble * 0.06;
  }

  camera.position.x = Math.sin(elapsed * 0.3) * 0.3 * (1 + mid);
  camera.position.y = Math.cos(elapsed * 0.2) * 0.3 * (1 + mid);
  camera.lookAt(0, 0, -10);
}
