import { TTSApplication } from "@/components/tts-application"
import { ProtectedRoute } from "@/components/protected-route"

export default function AppPage() {
  return (
    <ProtectedRoute>
      <TTSApplication />
    </ProtectedRoute>
  )
}
