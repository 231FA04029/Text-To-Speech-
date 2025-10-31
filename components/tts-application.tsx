"use client"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { useAuth } from "@/lib/auth-context"

export function TTSApplication() {
  const { signOut } = useAuth()
  const [text, setText] = useState("")
  const [voice, setVoice] = useState("en-US-neural2-c")
  const [speed, setSpeed] = useState([1])
  const [pitch, setPitch] = useState([0])
  const [isLoading, setIsLoading] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [error, setError] = useState("")

  const handleSynthesize = async () => {
    if (!text.trim()) {
      setError("Please enter some text to synthesize")
      return
    }

    setError("")
    setIsLoading(true)

    try {
      // Use Web Speech API directly for demo mode
      const synth = window.speechSynthesis

      // Cancel any ongoing speech
      synth.cancel()

      const utterance = new SpeechSynthesisUtterance(text)

      // Get available voices and select based on preference
      const voices = synth.getVoices()
      let selectedVoice = voices[0]

      if (voice.includes("UK")) {
        selectedVoice = voices.find((v) => v.lang.includes("en-GB")) || voices[0]
      } else if (voice.includes("Spanish")) {
        selectedVoice = voices.find((v) => v.lang.includes("es")) || voices[0]
      } else if (voice.includes("French")) {
        selectedVoice = voices.find((v) => v.lang.includes("fr")) || voices[0]
      } else if (voice.includes("German")) {
        selectedVoice = voices.find((v) => v.lang.includes("de")) || voices[0]
      } else if (voice.includes("Italian")) {
        selectedVoice = voices.find((v) => v.lang.includes("it")) || voices[0]
      } else if (voice.includes("Japanese")) {
        selectedVoice = voices.find((v) => v.lang.includes("ja")) || voices[0]
      } else if (voice.includes("Mandarin")) {
        selectedVoice = voices.find((v) => v.lang.includes("zh")) || voices[0]
      }

      utterance.voice = selectedVoice
      utterance.rate = Math.max(0.5, Math.min(2, speed[0])) // Clamp between 0.5 and 2
      utterance.pitch = Math.max(-20, Math.min(20, pitch[0])) // Clamp between -20 and 20
      utterance.volume = 1

      // Handle speech events
      utterance.onstart = () => {
        setIsPlaying(true)
      }

      utterance.onend = () => {
        setIsPlaying(false)
      }

      utterance.onerror = (event) => {
        setError(`Speech error: ${event.error}`)
        setIsPlaying(false)
      }

      // Speak the text
      synth.speak(utterance)

      // Create a dummy audio URL for UI consistency
      setAudioUrl("data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==")
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred during speech synthesis")
      setIsLoading(false)
    } finally {
      setIsLoading(false)
    }
  }

  const handlePlayPause = () => {
    const synth = window.speechSynthesis

    if (isPlaying) {
      synth.pause()
      setIsPlaying(false)
    } else if (synth.paused) {
      synth.resume()
      setIsPlaying(true)
    } else {
      // If nothing is playing, synthesize again
      handleSynthesize()
    }
  }

  const handleStop = () => {
    const synth = window.speechSynthesis
    synth.cancel()
    setIsPlaying(false)
  }

  const handleDownload = () => {
    // Note: Web Speech API doesn't provide downloadable audio directly
    // This is a limitation of the browser API
    setError("Audio download is only available when using a backend TTS service")
  }

  useEffect(() => {
    // Load voices when they become available
    const synth = window.speechSynthesis
    const loadVoices = () => {
      console.log("[v0] Voices loaded:", synth.getVoices().length)
    }

    synth.onvoiceschanged = loadVoices

    return () => {
      synth.cancel()
    }
  }, [])

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="grid gap-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight mb-2">Text to Speech</h1>
            <p className="text-muted-foreground">Convert your text into natural-sounding speech</p>
          </div>
          <Button variant="outline" onClick={signOut}>
            Sign Out
          </Button>
        </div>

        {/* Main Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Input Settings</CardTitle>
            <CardDescription>Configure your text and voice preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Text Input */}
            <div className="space-y-2">
              <label htmlFor="text" className="text-sm font-medium">
                Text to Convert
              </label>
              <Textarea
                id="text"
                placeholder="Enter the text you want to convert to speech..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="min-h-32 resize-none"
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground text-right">{text.length} characters</p>
            </div>

            {/* Voice Selection */}
            <div className="space-y-2">
              <label htmlFor="voice" className="text-sm font-medium">
                Voice
              </label>
              <Select value={voice} onValueChange={setVoice} disabled={isLoading}>
                <SelectTrigger id="voice">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-US-neural2-c">English (US)</SelectItem>
                  <SelectItem value="en-GB-neural2-a">English (UK)</SelectItem>
                  <SelectItem value="es-ES-neural2-a">Spanish</SelectItem>
                  <SelectItem value="fr-FR-neural2-a">French</SelectItem>
                  <SelectItem value="de-DE-neural2-b">German</SelectItem>
                  <SelectItem value="it-IT-neural2-a">Italian</SelectItem>
                  <SelectItem value="ja-JP-neural2-b">Japanese</SelectItem>
                  <SelectItem value="zh-CN-neural2-a">Mandarin Chinese</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Speed Control */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Speed: {speed[0].toFixed(1)}x</label>
              <Slider
                value={speed}
                onValueChange={setSpeed}
                min={0.5}
                max={2}
                step={0.1}
                disabled={isLoading || isPlaying}
                className="w-full"
              />
            </div>

            {/* Pitch Control */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Pitch: {pitch[0].toFixed(1)}</label>
              <Slider
                value={pitch}
                onValueChange={setPitch}
                min={-20}
                max={20}
                step={1}
                disabled={isLoading || isPlaying}
                className="w-full"
              />
            </div>

            {/* Error Display */}
            {error && <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-md">{error}</div>}

            {/* Synthesize Button */}
            <Button onClick={handleSynthesize} disabled={isLoading || !text.trim()} size="lg" className="w-full">
              {isLoading ? "Synthesizing..." : isPlaying ? "Playing..." : "Synthesize & Play"}
            </Button>
          </CardContent>
        </Card>

        {/* Audio Player */}
        {audioUrl && (
          <Card>
            <CardHeader>
              <CardTitle>Audio Output</CardTitle>
              <CardDescription>Control your speech playback</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <audio ref={audioRef} className="w-full" />

              <div className="flex gap-2">
                <Button onClick={handlePlayPause} variant="default" className="flex-1">
                  {isPlaying ? "Pause" : "Resume"}
                </Button>
                <Button onClick={handleStop} variant="outline" className="flex-1 bg-transparent">
                  Stop
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                Note: Speech synthesis uses your browser's native text-to-speech API
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
