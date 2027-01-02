"""voice.json の台本を読み上げて voice/<言語>_<番号>.wav を作る。使い方は README。"""
import json, os, sys, pathlib, numpy as np, soundfile as sf
here = pathlib.Path(__file__).parent; V = pathlib.Path(os.environ["VOICE_HOME"]); out = here / "voice"; out.mkdir(exist_ok=True)
script = json.loads((here / "voice.json").read_text())

def trim(a, sr):
    k = np.flatnonzero(np.abs(a) > 0.012 * np.abs(a).max()); return a[max(0, k[0] - sr // 200): k[-1] + sr // 25]

def fit(name, line, synth):  # 枠に収まるまで話速を上げる
    speed = line["speed"]
    for _ in range(6):
        a, sr = synth(line, speed); a = trim(np.asarray(a, dtype=np.float32), sr); d = len(a) / sr
        if d <= line["max"]: break
        speed *= max(1.03, d / line["max"] * 1.01)
    sf.write(out / f"{name}.wav", a / np.abs(a).max() * 0.9, sr); print(name, line["text"], f"{d:.2f}s / {line['max']}s  speed {speed:.2f}", "" if d <= line["max"] else "はみ出し")

if "ja" in sys.argv[1:] or len(sys.argv) == 1:
    from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
    import io
    ort = Onnxruntime.load_once(filename=str(next(V.glob("ort/*/lib/libvoicevox_onnxruntime.so"))))
    s = Synthesizer(ort, OpenJtalk(str(next(V.glob("dic/*"))))); m = VoiceModelFile.open(os.environ["VVM"]); s.load_voice_model(m)
    def ja(l, speed):
        q = s.create_audio_query(l["text"], l["style"]); q.speed_scale = speed; q.intonation_scale = 1.35; q.pre_phoneme_length = q.post_phoneme_length = 0.05; q.pause_length_scale = 0.6
        l["kana"] = q.kana; return sf.read(io.BytesIO(s.synthesis(q, l["style"])))
    for i, l in enumerate(script["ja"]): fit(f"ja_{i}", l, ja); print("   読み:", l["kana"])
if "en" in sys.argv[1:] or len(sys.argv) == 1:
    from kokoro_onnx import Kokoro
    k = Kokoro(str(V / "kokoro.onnx"), str(V / "voices.bin"))
    for i, l in enumerate(script["en"]): fit(f"en_{i}", l, lambda l, speed: k.create(l["text"], voice="am_fenrir", speed=speed, lang="en-us"))
