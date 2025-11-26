"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { X } from "lucide-react"

interface SettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: {
    eyeThreshold: number
    mouthThreshold: number
    consecutiveFrames: number
    apiUrl: string
  }
  onConfigChange: (config: any) => void
}

export function SettingsModal({ open, onOpenChange, config, onConfigChange }: SettingsModalProps) {
  const [tempConfig, setTempConfig] = useState(config)

  const handleSave = () => {
    onConfigChange(tempConfig)
    onOpenChange(false)
  }

  const handleReset = () => {
    setTempConfig(config)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 backdrop-blur-sm">
      <Card className="w-full max-w-lg">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle>Settings</CardTitle>
            <CardDescription>Configure detection thresholds and API connection</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} className="h-8 w-8 p-0">
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Eye Threshold */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Eyes Closed Threshold</label>
              <span className="text-sm font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
                {tempConfig.eyeThreshold.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={tempConfig.eyeThreshold}
              onChange={(e) =>
                setTempConfig({
                  ...tempConfig,
                  eyeThreshold: Number.parseFloat(e.target.value),
                })
              }
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-muted-foreground">Lower values = more sensitive detection</p>
          </div>

          {/* Mouth Threshold */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Mouth Open Threshold</label>
              <span className="text-sm font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
                {tempConfig.mouthThreshold.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={tempConfig.mouthThreshold}
              onChange={(e) =>
                setTempConfig({
                  ...tempConfig,
                  mouthThreshold: Number.parseFloat(e.target.value),
                })
              }
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-muted-foreground">Lower values = more sensitive detection</p>
          </div>

          {/* Consecutive Frames */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Consecutive Frames for Alert</label>
              <span className="text-sm font-mono bg-muted px-2 py-1 rounded text-muted-foreground">
                {tempConfig.consecutiveFrames}
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="30"
              step="1"
              value={tempConfig.consecutiveFrames}
              onChange={(e) =>
                setTempConfig({
                  ...tempConfig,
                  consecutiveFrames: Number.parseInt(e.target.value),
                })
              }
              className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-muted-foreground">Higher values = fewer false alerts</p>
          </div>

          {/* API URL */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">API URL</label>
            <input
              type="text"
              value={tempConfig.apiUrl}
              onChange={(e) => setTempConfig({ ...tempConfig, apiUrl: e.target.value })}
              className="w-full px-3 py-2 border border-border rounded-lg bg-input text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="http://127.0.0.1:5000"
            />
            <p className="text-xs text-muted-foreground">Flask API endpoint for detection</p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-4 border-t border-border">
            <Button variant="outline" onClick={handleReset} className="flex-1 bg-transparent">
              Reset
            </Button>
            <Button onClick={handleSave} className="flex-1">
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
