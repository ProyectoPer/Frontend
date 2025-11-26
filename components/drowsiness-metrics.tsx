"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, Eye, Frown, TrendingUp } from "lucide-react"

interface Stats {
  totalAlerts: number
  eyesClosedCount: number
  mouthOpenCount: number
  consecutiveFrames: number
}

interface AlertEvent {
  id: string
  timestamp: Date
  type: "eyes_closed" | "mouth_open"
  severity: number
}

interface DrowsinessMetricsProps {
  stats: Stats
  alerts: AlertEvent[]
}

export function DrowsinessMetrics({ stats, alerts }: DrowsinessMetricsProps) {
  const lastAlertTime = alerts[0] ? Math.floor((Date.now() - alerts[0].timestamp.getTime()) / 1000) : null

  const MetricCard = ({
    icon: Icon,
    label,
    value,
    color,
  }: {
    icon: React.ComponentType<{ className: string }>
    label: string
    value: string | number
    color: string
  }) => (
    <Card className="border-border/50">
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-2">
          <Icon className={`w-4 h-4 ${color}`} />
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-4">
      <MetricCard icon={AlertCircle} label="Total Alerts" value={stats.totalAlerts} color="text-destructive" />
      <MetricCard icon={Eye} label="Eyes Closed" value={stats.eyesClosedCount} color="text-accent" />
      <MetricCard icon={Frown} label="Mouth Open" value={stats.mouthOpenCount} color="text-chart-2" />

      {lastAlertTime !== null && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-destructive flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Last Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{lastAlertTime}s</div>
            <p className="text-xs text-muted-foreground mt-1">
              {alerts[0]?.type === "eyes_closed" ? "Eyes closed detected" : "Mouth open detected"}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
