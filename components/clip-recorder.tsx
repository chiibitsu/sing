"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_CLIP_SECONDS, clipKind, clipProblem, type ClipKind } from "@/lib/clips";

// Records a clip with the camera and microphone, right on the page.
// It stops by itself at 30 seconds, shows the take, and only hands it to the
// page (which uploads it) when the singer says "Use this clip".

type Step = "off" | "asking" | "live" | "recording" | "review";
type Take = { video: Blob; kind: ClipKind; url: string };

const CAMERA_BLOCKED =
  "We can't reach your camera. Allow it in your browser, or upload a file instead.";

export function ClipRecorder({
  disabled,
  onUse,
}: {
  disabled: boolean;
  onUse: (video: Blob, kind: ClipKind) => void;
}) {
  const [step, setStep] = useState<Step>("off");
  const [secondsLeft, setSecondsLeft] = useState(MAX_CLIP_SECONDS);
  const [take, setTake] = useState<Take | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const liveVideo = useRef<HTMLVideoElement>(null);
  const camera = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const ticker = useRef<number | null>(null);
  const takeUrl = useRef<string | null>(null);

  // Turns the camera and microphone off, so the browser's "recording" light
  // goes out as soon as we're done.
  function releaseCamera() {
    if (ticker.current !== null) window.clearInterval(ticker.current);
    ticker.current = null;
    camera.current?.getTracks().forEach((track) => track.stop());
    camera.current = null;
  }

  function forgetTake() {
    if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
    takeUrl.current = null;
    setTake(null);
  }

  // If the singer leaves the page mid-recording, let go of everything.
  useEffect(() => {
    return () => {
      if (ticker.current !== null) window.clearInterval(ticker.current);
      if (recorder.current && recorder.current.state !== "inactive") {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      camera.current?.getTracks().forEach((track) => track.stop());
      if (takeUrl.current) URL.revokeObjectURL(takeUrl.current);
    };
  }, []);

  // Show the camera's picture once the live preview is on the page.
  useEffect(() => {
    if ((step === "live" || step === "recording") && liveVideo.current) {
      liveVideo.current.srcObject = camera.current;
    }
  }, [step]);

  async function openCamera() {
    setProblem(null);
    forgetTake();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setProblem(CAMERA_BLOCKED);
      return;
    }
    setStep("asking");
    try {
      camera.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      setSecondsLeft(MAX_CLIP_SECONDS);
      setStep("live");
    } catch (err) {
      console.error("Could not open the camera", err);
      releaseCamera();
      setStep("off");
      setProblem(CAMERA_BLOCKED);
    }
  }

  function startRecording() {
    const stream = camera.current;
    if (!stream) return;
    setProblem(null);

    // MP4 plays everywhere, including Safari, so take it when the browser
    // can record it. Otherwise WebM. Otherwise whatever the browser offers.
    const wanted = ["video/mp4", "video/webm"].find((type) =>
      MediaRecorder.isTypeSupported(type),
    );

    let rec: MediaRecorder;
    try {
      // A modest picture quality keeps 30 seconds well under the 25 MB limit.
      rec = new MediaRecorder(stream, {
        ...(wanted ? { mimeType: wanted } : {}),
        videoBitsPerSecond: 2_000_000,
        audioBitsPerSecond: 128_000,
      });
    } catch (err) {
      console.error("Could not start recording", err);
      releaseCamera();
      setStep("off");
      setProblem("Your browser can't record video here. Upload a file instead.");
      return;
    }

    const pieces: Blob[] = [];
    const startedAt = Date.now();
    rec.ondataavailable = (event) => {
      if (event.data.size > 0) pieces.push(event.data);
    };
    rec.onerror = (event) => {
      console.error("Recording failed", event);
    };
    rec.onstop = () => {
      const seconds = Math.min((Date.now() - startedAt) / 1000, MAX_CLIP_SECONDS);
      releaseCamera();
      const type = rec.mimeType || wanted || "";
      const kind = clipKind(type);
      const video = new Blob(pieces, { type: kind?.mime ?? type });
      // We timed the take ourselves, so we know its length for certain.
      const trouble = clipProblem(kind, video.size, seconds);
      if (trouble || !kind) {
        console.error("Recording could not be used", { type, size: video.size });
        setStep("off");
        setProblem(
          kind && video.size > 0
            ? trouble
            : "That recording didn't work. Try again, or upload a file instead.",
        );
        return;
      }
      const url = URL.createObjectURL(video);
      takeUrl.current = url;
      setTake({ video, kind, url });
      setStep("review");
    };

    recorder.current = rec;
    rec.start();
    setSecondsLeft(MAX_CLIP_SECONDS);
    setStep("recording");

    // Count down from the clock, not from the ticks, so a slow phone can't
    // stretch a clip past 30 seconds.
    ticker.current = window.setInterval(() => {
      const left = MAX_CLIP_SECONDS - Math.floor((Date.now() - startedAt) / 1000);
      setSecondsLeft(Math.max(left, 0));
      if (left <= 0) stopRecording();
    }, 250);
  }

  function stopRecording() {
    if (ticker.current !== null) window.clearInterval(ticker.current);
    ticker.current = null;
    if (recorder.current && recorder.current.state !== "inactive") {
      recorder.current.stop();
    }
  }

  function cancel() {
    if (recorder.current && recorder.current.state !== "inactive") {
      recorder.current.onstop = null;
      recorder.current.stop();
    }
    releaseCamera();
    forgetTake();
    setStep("off");
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="font-semibold">Or record one now</h2>
        <p className="text-sm opacity-70">
          Uses your camera and microphone. It stops by itself at {MAX_CLIP_SECONDS} seconds.
        </p>
      </div>

      {step === "off" ? (
        <button type="button" onClick={openCamera} disabled={disabled} className="btn">
          Record with your camera
        </button>
      ) : null}

      {step === "asking" ? (
        <p className="text-sm">Waiting for your camera… your browser may ask you to allow it.</p>
      ) : null}

      {step === "live" || step === "recording" ? (
        <>
          {/* Muted so the singer doesn't hear their own echo while singing. */}
          <video
            ref={liveVideo}
            autoPlay
            muted
            playsInline
            className="aspect-video w-full rounded-md bg-black"
          />
          {step === "live" ? (
            <div className="flex gap-2">
              <button type="button" onClick={startRecording} className="btn flex-1">
                Start recording
              </button>
              <button type="button" onClick={cancel} className="underline">
                Cancel
              </button>
            </div>
          ) : (
            <>
              <p role="timer" aria-live="off" className="text-center text-lg font-bold">
                Recording · {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"} left
              </p>
              <button type="button" onClick={stopRecording} className="btn">
                Stop
              </button>
            </>
          )}
        </>
      ) : null}

      {step === "review" && take ? (
        <>
          <video
            src={take.url}
            controls
            playsInline
            className="aspect-video w-full rounded-md bg-black"
          />
          <p className="text-sm">Here&apos;s your take. Happy with it?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onUse(take.video, take.kind)}
              disabled={disabled}
              className="btn flex-1"
            >
              Use this clip
            </button>
            <button type="button" onClick={openCamera} disabled={disabled} className="underline">
              Record again
            </button>
          </div>
        </>
      ) : null}

      {problem ? (
        <p role="status" className="notice-bad">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
