import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Download } from "lucide-react";
import type { OptimizationSummary, OptimizationMetric } from "@/entities/optimization";

type MetricKey =
  | "total_return_pct"
  | "total_return_value"
  | "sharpe_ratio"
  | "max_drawdown_pct"
  | "win_rate_pct"
  | "profit_factor"
  | "total_trades";

interface HeatmapVisualizationProps {
  results: OptimizationSummary;
  metrics: OptimizationMetric[];
}

interface HeatmapData {
  x: string | number;
  y: string | number;
  value: number;
  result: any;
}

export function HeatmapVisualization({ results, metrics }: HeatmapVisualizationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("total_return_pct");
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [parameterNames, setParameterNames] = useState<string[]>([]);
  const [selectedParams, setSelectedParams] = useState<[string, string]>(["", ""]);
  const xValuesRef = useRef<(string | number)[]>([]);
  const yValuesRef = useRef<(string | number)[]>([]);
  const layoutRef = useRef({
    margin: { top: 40, right: 60, bottom: 60, left: 60 },
    chartWidth: 0,
    chartHeight: 0,
    cellWidth: 0,
    cellHeight: 0,
    width: 0,
    height: 0,
  });
  const [hover, setHover] = useState<{
    x: number;
    y: number;
    xv: string | number;
    yv: string | number;
    value: number;
  } | null>(null);

  // Extract parameter names from results
  useEffect(() => {
    if (results.all_results && results.all_results.length > 0) {
      const params = Object.keys(results.all_results[0][0]); // [0][0] = first result's parameters
      setParameterNames(params);
      if (params.length >= 2) {
        setSelectedParams([params[0], params[1]]);
      }
    }
  }, [results]);

  // Process data for heatmap
  useEffect(() => {
    if (!selectedParams[0] || !selectedParams[1] || !results.all_results || !results.all_results.length) return;

    const data: HeatmapData[] = [];

    results.all_results.forEach(([parameters, performance]) => {
      const xValue = parameters[selectedParams[0]];
      const yValue = parameters[selectedParams[1]];
      const metricValue = performance[selectedMetric];

      if (xValue !== undefined && yValue !== undefined && metricValue !== undefined) {
        data.push({
          x: xValue,
          y: yValue,
          value: Number(metricValue),
          result: { parameters, performance },
        });
      }
    });

    setHeatmapData(data);
  }, [selectedParams, selectedMetric, results]);

  // Draw heatmap
  useEffect(() => {
    if (!canvasRef.current || !heatmapData.length) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const margin = layoutRef.current.margin;
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Get unique x and y values and sort them
    const xValues = [...new Set(heatmapData.map((d) => d.x))].sort((a, b) => Number(a) - Number(b));
    const yValues = [...new Set(heatmapData.map((d) => d.y))].sort((a, b) => Number(a) - Number(b));
    xValuesRef.current = xValues;
    yValuesRef.current = yValues;

    if (xValues.length === 0 || yValues.length === 0) return;

    // Create grid
    const cellWidth = chartWidth / xValues.length;
    const cellHeight = chartHeight / yValues.length;
    layoutRef.current = {
      ...layoutRef.current,
      chartWidth,
      chartHeight,
      cellWidth,
      cellHeight,
      width,
      height,
    };

    // Get min/max values for color scaling
    const values = heatmapData.map((d) => d.value);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const valueRange = maxValue - minValue;

    // Respect metric inversion (e.g., lower drawdown is better)
    const metricCfg = metrics.find((m) => (m.key as MetricKey) === selectedMetric);
    const invert = !!metricCfg?.inverse || selectedMetric === "max_drawdown_pct";

    // Create a data map for quick lookup
    const dataMap = new Map<string, number>();
    heatmapData.forEach((d) => {
      dataMap.set(`${d.x},${d.y}`, d.value);
    });

    // Draw cells
    yValues.forEach((yVal, yIndex) => {
      xValues.forEach((xVal, xIndex) => {
        const value = dataMap.get(`${xVal},${yVal}`);

        if (value !== undefined) {
          // Normalize value to 0-1 range
          let normalizedValue = valueRange === 0 ? 0.5 : (value - minValue) / valueRange;
          if (invert) normalizedValue = 1 - normalizedValue;

          // Smooth red → yellow → green in HSL for better dark-theme contrast
          const t = normalizedValue;
          const h = t < 0.5 ? 0 + t * 2 * 60 : 60 + (t - 0.5) * 2 * 60; // 0→60→120
          const s = 90; // saturation
          const l = 45; // lightness
          ctx.fillStyle = `hsl(${h} ${s}% ${l}%)`;
        } else {
          // No data - gray
          ctx.fillStyle = "rgba(120, 120, 120, 0.2)";
        }

        const x = margin.left + xIndex * cellWidth;
        const y = margin.top + yIndex * cellHeight;

        ctx.fillRect(x, y, cellWidth, cellHeight);

        // Add border
        const isDark = document.documentElement.classList.contains("dark");
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, cellWidth, cellHeight);

        // Add value text if cell is large enough
        if (cellWidth > 40 && cellHeight > 20 && value !== undefined) {
          const isDark = document.documentElement.classList.contains("dark");
          ctx.fillStyle = isDark ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.8)";
          ctx.font = "10px monospace";
          ctx.textAlign = "center";
          ctx.fillText(value.toFixed(1), x + cellWidth / 2, y + cellHeight / 2 + 4);
        }
      });
    });

    // Draw axes labels
    ctx.fillStyle = document.documentElement.classList.contains("dark")
      ? "rgba(229,231,235,0.85)" /* gray-200 */
      : "#374151"; /* gray-700 */
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";

    // X-axis labels
    const xStep = Math.max(1, Math.floor(xValues.length / 10));
    xValues.forEach((xVal, xIndex) => {
      if (xIndex % xStep !== 0) return;
      const x = margin.left + xIndex * cellWidth + cellWidth / 2;
      const y = height - margin.bottom + 20;
      ctx.fillText(String(xVal), x, y);
    });

    // Y-axis labels
    ctx.textAlign = "right";
    const yStep = Math.max(1, Math.floor(yValues.length / 10));
    yValues.forEach((yVal, yIndex) => {
      if (yIndex % yStep !== 0) return;
      const x = margin.left - 10;
      const y = margin.top + yIndex * cellHeight + cellHeight / 2 + 4;
      ctx.fillText(String(yVal), x, y);
    });

    // Axis titles
    ctx.font = "14px sans-serif";
    ctx.textAlign = "center";

    // X-axis title
    ctx.fillText(
      selectedParams[0].replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      width / 2,
      height - 10
    );

    // Y-axis title
    ctx.save();
    ctx.translate(20, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(
      selectedParams[1].replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      0,
      0
    );
    ctx.restore();

    // Color scale legend
    const legendWidth = 20;
    const legendHeight = 100;
    const legendX = width - margin.right + 20;
    const legendY = margin.top;

    // Draw legend gradient
    const gradient = ctx.createLinearGradient(0, legendY + legendHeight, 0, legendY);
    gradient.addColorStop(0, "rgb(255, 0, 0)"); // Red (low)
    gradient.addColorStop(0.5, "rgb(255, 255, 0)"); // Yellow (medium)
    gradient.addColorStop(1, "rgb(0, 255, 0)"); // Green (high)

    ctx.fillStyle = gradient;
    ctx.fillRect(legendX, legendY, legendWidth, legendHeight);

    ctx.strokeStyle = document.documentElement.classList.contains("dark")
      ? "rgba(229,231,235,0.3)"
      : "#374151";
    ctx.lineWidth = 0.5;
    ctx.strokeRect(legendX, legendY, legendWidth, legendHeight);

    // Legend labels
    ctx.font = "10px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = document.documentElement.classList.contains("dark")
      ? "rgba(229,231,235,0.85)"
      : "#374151";
    ctx.fillText(maxValue.toFixed(2), legendX + legendWidth + 5, legendY + 12);
    ctx.fillText(minValue.toFixed(2), legendX + legendWidth + 5, legendY + legendHeight);
  }, [heatmapData, selectedParams]);

  const downloadHeatmap = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `heatmap_${selectedParams[0]}_vs_${selectedParams[1]}_${selectedMetric}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const allowedKeys: MetricKey[] = [
    "total_return_pct",
    "total_return_value",
    "sharpe_ratio",
    "max_drawdown_pct",
    "win_rate_pct",
    "profit_factor",
    "total_trades",
  ];

  const availableMetricOptions = metrics.filter((m): m is OptimizationMetric & { key: MetricKey } => {
    return allowedKeys.includes(m.key as MetricKey);
  });

  if (parameterNames.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Parameter Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <div className="text-lg font-medium mb-2">Insufficient parameters</div>
            <div className="text-sm">A minimum of 2 parameters is required to build a heatmap</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Parameter Heatmap</CardTitle>
          <Button variant="outline" size="sm" onClick={downloadHeatmap}>
            <Download className="h-4 w-4 mr-2" />
            Download PNG
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">X-axis (horizontal)</label>
            <Select value={selectedParams[0]} onValueChange={(value) => setSelectedParams([value, selectedParams[1]])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {parameterNames.map((param) => (
                  <SelectItem key={param} value={param}>
                    {param.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Y-axis (vertical)</label>
            <Select value={selectedParams[1]} onValueChange={(value) => setSelectedParams([selectedParams[0], value])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {parameterNames.map((param) => (
                  <SelectItem key={param} value={param}>
                    {param.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Metric</label>
            <Select value={selectedMetric} onValueChange={(v) => setSelectedMetric(v as MetricKey)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableMetricOptions.map((metric) => (
                  <SelectItem key={metric.key} value={metric.key}>
                    {metric.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Info */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div>Showing {heatmapData.length} data points</div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span>Low values</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-yellow-500 rounded"></div>
              <span>Medium values</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span>High values</span>
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div
          className="relative border border-border rounded-lg overflow-hidden bg-card"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const { margin, cellWidth, cellHeight } = layoutRef.current;
            const xi = Math.floor((x - margin.left) / (cellWidth || 1));
            const yi = Math.floor((y - margin.top) / (cellHeight || 1));
            const xv = xValuesRef.current[xi];
            const yv = yValuesRef.current[yi];
            if (xv === undefined || yv === undefined) {
              setHover(null);
              return;
            }
            const match = heatmapData.find((d) => d.x === xv && d.y === yv);
            if (!match) {
              setHover(null);
              return;
            }
            setHover({ x: e.clientX, y: e.clientY, xv, yv, value: match.value });
          }}
        >
          <canvas ref={canvasRef} className="w-full" style={{ height: "500px" }} />
          {hover && (
            <div
              className="pointer-events-none absolute z-10 rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-md"
              style={{
                left: Math.min(
                  Math.max(8, hover.x - (canvasRef.current?.getBoundingClientRect().left || 0) + 8),
                  (canvasRef.current?.clientWidth || 0) - 160
                ),
                top: Math.max(8, hover.y - (canvasRef.current?.getBoundingClientRect().top || 0) + 8),
                width: 152,
              }}
            >
              <div className="mb-1 font-semibold text-foreground">{selectedMetric.replace(/_/g, " ")}</div>
              <div className="text-muted-foreground">
                <div>
                  <span className="text-foreground">{selectedParams[0]}:</span> {String(hover.xv)}
                </div>
                <div>
                  <span className="text-foreground">{selectedParams[1]}:</span> {String(hover.yv)}
                </div>
                <div>
                  <span className="text-foreground">value:</span> {hover.value.toFixed(3)}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Statistics */}
        {heatmapData.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
            <div>
              <div className="text-sm text-muted-foreground">Best result</div>
              <Badge variant="default">{Math.max(...heatmapData.map((d) => d.value)).toFixed(3)}</Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Worst result</div>
              <Badge variant="secondary">{Math.min(...heatmapData.map((d) => d.value)).toFixed(3)}</Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Average value</div>
              <Badge variant="outline">{(heatmapData.reduce((sum, d) => sum + d.value, 0) / heatmapData.length).toFixed(3)}</Badge>
            </div>
            <div>
              <div className="text-sm text-muted-foreground">Standard deviation</div>
              <Badge variant="outline">
                {(() => {
                  const mean = heatmapData.reduce((sum, d) => sum + d.value, 0) / heatmapData.length;
                  const variance = heatmapData.reduce((sum, d) => sum + Math.pow(d.value - mean, 2), 0) / heatmapData.length;
                  return Math.sqrt(variance).toFixed(3);
                })()}
              </Badge>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
