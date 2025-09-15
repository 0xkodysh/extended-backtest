import { useEffect, useRef, useState, useCallback } from "react";

interface HeatmapData {
  x_values: number[];
  y_values: number[];
  performance_matrix: (number | null)[][];
  x_parameter: string;
  y_parameter: string;
  metric: string;
}

interface HeatmapChartProps {
  data: HeatmapData;
  height?: number;
  className?: string;
  isLoading?: boolean;
}

interface TooltipInfo {
  x: number;
  y: number;
  xValue: number;
  yValue: number;
  value: number | null;
  visible: boolean;
}

export function HeatmapChart({ data, height = 400, className = "", isLoading = false }: HeatmapChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipInfo>({
    x: 0,
    y: 0,
    xValue: 0,
    yValue: 0,
    value: null,
    visible: false,
  });
  const getThemeColors = useCallback(() => {
    // Dark-only theme colors
    return {
      backgroundColor: "#1F2937",
      textColor: "#E5E7EB",
      gridColor: "#374151",
      tooltipBackground: "#374151",
      tooltipBorder: "#4B5563",
    };
  }, []);

  const getColorForValue = useCallback((value: number | null, minValue: number, maxValue: number) => {
    if (value === null || value === undefined) {
      return "#6B7280"; // Gray for null values
    }

    const normalizedValue = Math.max(0, Math.min(1, (value - minValue) / (maxValue - minValue)));

    // Smooth color interpolation for better visual appeal
    const colorStops = [
      { pos: 0.0, color: [220, 38, 38] }, // Red
      { pos: 0.25, color: [234, 88, 12] }, // Orange
      { pos: 0.5, color: [234, 179, 8] }, // Yellow
      { pos: 0.75, color: [101, 163, 13] }, // Light green
      { pos: 1.0, color: [22, 163, 74] }, // Dark green
    ];

    // Find the two colors to interpolate between
    let lower = colorStops[0];
    let upper = colorStops[colorStops.length - 1];

    for (let i = 0; i < colorStops.length - 1; i++) {
      if (normalizedValue >= colorStops[i].pos && normalizedValue <= colorStops[i + 1].pos) {
        lower = colorStops[i];
        upper = colorStops[i + 1];
        break;
      }
    }

    // Interpolate between the two colors
    const t = (normalizedValue - lower.pos) / (upper.pos - lower.pos) || 0;
    const r = Math.round(lower.color[0] + t * (upper.color[0] - lower.color[0]));
    const g = Math.round(lower.color[1] + t * (upper.color[1] - lower.color[1]));
    const b = Math.round(lower.color[2] + t * (upper.color[2] - lower.color[2]));

    return `rgb(${r}, ${g}, ${b})`;
  }, []);

  const drawHeatmap = useCallback(() => {
    if (!canvasRef.current || !containerRef.current || !data) return;

    // Use requestAnimationFrame for smooth rendering
    requestAnimationFrame(() => {
      const canvas = canvasRef.current!;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const container = containerRef.current!;
      const dpr = window.devicePixelRatio || 1;

      // Set canvas size
      const rect = container.getBoundingClientRect();
      const width = rect.width;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";

      ctx.scale(dpr, dpr);

      const colors = getThemeColors();

      // Clear canvas
      ctx.fillStyle = colors.backgroundColor;
      ctx.fillRect(0, 0, width, height);

      // Margins
      const margin = { top: 60, right: 60, bottom: 80, left: 80 };
      const chartWidth = width - margin.left - margin.right;
      const chartHeight = height - margin.top - margin.bottom;

      if (chartWidth <= 0 || chartHeight <= 0) return;

      // Calculate cell dimensions
      const cellWidth = chartWidth / data.x_values.length;
      const cellHeight = chartHeight / data.y_values.length;

      // Get min/max values for color scaling
      const allValues = data.performance_matrix.flat().filter((v) => v !== null && v !== undefined) as number[];
      const minValue = Math.min(...allValues);
      const maxValue = Math.max(...allValues);

      // Draw heatmap cells
      data.performance_matrix.forEach((row, yIndex) => {
        row.forEach((value, xIndex) => {
          const x = margin.left + xIndex * cellWidth;
          const y = margin.top + yIndex * cellHeight;

          ctx.fillStyle = getColorForValue(value, minValue, maxValue);
          ctx.fillRect(x, y, cellWidth, cellHeight);

          // Add cell border
          ctx.strokeStyle = colors.gridColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cellWidth, cellHeight);

          // Add value text if cell is large enough
          if (cellWidth > 40 && cellHeight > 30 && value !== null) {
            ctx.fillStyle = colors.textColor;
            ctx.font = "10px Inter, system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            const text = value.toFixed(2);
            const textX = x + cellWidth / 2;
            const textY = y + cellHeight / 2;

            ctx.fillText(text, textX, textY);
          }
        });
      });

      // Draw axes labels
      ctx.fillStyle = colors.textColor;
      ctx.font = "12px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // X-axis labels
      data.x_values.forEach((value, index) => {
        const x = margin.left + index * cellWidth + cellWidth / 2;
        const y = height - margin.bottom + 20;
        ctx.fillText(value.toString(), x, y);
      });

      // Y-axis labels
      ctx.textAlign = "right";
      data.y_values.forEach((value, index) => {
        const x = margin.left - 10;
        const y = margin.top + index * cellHeight + cellHeight / 2;
        ctx.fillText(value.toString(), x, y);
      });

      // Draw axis titles
      ctx.font = "14px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";

      // X-axis title
      const xTitle = data.x_parameter.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
      ctx.fillText(xTitle, width / 2, height - 20);

      // Y-axis title (rotated)
      ctx.save();
      ctx.translate(20, height / 2);
      ctx.rotate(-Math.PI / 2);
      const yTitle = data.y_parameter.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
      ctx.fillText(yTitle, 0, 0);
      ctx.restore();

      // Draw chart title
      ctx.font = "16px Inter, system-ui, sans-serif";
      ctx.fillText(`${data.metric.replace(/_/g, " ").toUpperCase()} Heatmap`, width / 2, 25);

      // Draw color legend
      const legendWidth = 200;
      const legendHeight = 10;
      const legendX = width - margin.right - legendWidth;
      const legendY = margin.top - 30;

      // Legend gradient
      const gradient = ctx.createLinearGradient(legendX, 0, legendX + legendWidth, 0);
      gradient.addColorStop(0, "#DC2626");
      gradient.addColorStop(0.25, "#EA580C");
      gradient.addColorStop(0.5, "#EAB308");
      gradient.addColorStop(0.75, "#65A30D");
      gradient.addColorStop(1, "#16A34A");

      ctx.fillStyle = gradient;
      ctx.fillRect(legendX, legendY, legendWidth, legendHeight);

      // Legend labels
      ctx.font = "10px Inter, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = colors.textColor;
      ctx.fillText(minValue.toFixed(2), legendX, legendY - 5);
      ctx.textAlign = "right";
      ctx.fillText(maxValue.toFixed(2), legendX + legendWidth, legendY - 5);
    });
  }, [data, height, getThemeColors, getColorForValue]);

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (!canvasRef.current || !data) return;

      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      // Calculate margins (same as in drawHeatmap)
      const margin = { top: 60, right: 60, bottom: 80, left: 80 };
      const chartWidth = rect.width - margin.left - margin.right;
      const chartHeight = height - margin.top - margin.bottom;

      // Check if mouse is within chart area
      if (x < margin.left || x > margin.left + chartWidth || y < margin.top || y > margin.top + chartHeight) {
        setTooltip((prev) => ({ ...prev, visible: false }));
        return;
      }

      // Calculate cell dimensions
      const cellWidth = chartWidth / data.x_values.length;
      const cellHeight = chartHeight / data.y_values.length;

      // Find which cell the mouse is over
      const cellX = Math.floor((x - margin.left) / cellWidth);
      const cellY = Math.floor((y - margin.top) / cellHeight);

      if (cellX >= 0 && cellX < data.x_values.length && cellY >= 0 && cellY < data.y_values.length) {
        const value = data.performance_matrix[cellY]?.[cellX];

        setTooltip({
          x: event.clientX,
          y: event.clientY,
          xValue: data.x_values[cellX],
          yValue: data.y_values[cellY],
          value: value,
          visible: true,
        });
      }
    },
    [data, height]
  );

  const handleMouseLeave = useCallback(() => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  }, []);

  useEffect(() => {
    // Draw after short delay to avoid flicker
    const timeoutId = setTimeout(() => {
      drawHeatmap();
    }, 30);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [drawHeatmap]);

  // Redraw on window resize
  useEffect(() => {
    const handleResize = () => {
      setTimeout(drawHeatmap, 100);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [drawHeatmap]);

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-center text-muted-foreground">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-48 mx-auto mb-2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32 mx-auto"></div>
          </div>
          <div className="mt-4 text-sm">Processing heatmap data...</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-center text-muted-foreground">
          <div className="text-lg font-medium">No data to display</div>
          <div className="text-sm">Run optimization to generate the heatmap</div>
        </div>
      </div>
    );
  }

  const colors = getThemeColors();

  return (
    <div className={`relative ${className}`}>
      <div ref={containerRef} className="w-full">
        <canvas ref={canvasRef} onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave} style={{ cursor: "crosshair" }} role="img" aria-label={`Heatmap showing ${data.metric} optimization results with ${data.x_parameter} on X-axis and ${data.y_parameter} on Y-axis`} tabIndex={0} />
      </div>

      {/* Custom tooltip */}
      {tooltip.visible && (
        <div
          className="absolute z-50 pointer-events-none"
          style={{
            left: Math.max(10, Math.min(tooltip.x + 10, window.innerWidth - 200)),
            top: Math.max(10, tooltip.y - 80),
            backgroundColor: colors.tooltipBackground,
            border: `1px solid ${colors.tooltipBorder}`,
            borderRadius: "6px",
            padding: "8px 12px",
            fontSize: "12px",
            color: colors.textColor,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            fontFamily: "inherit",
            minWidth: "150px",
          }}
        >
          <div style={{ fontWeight: "600", marginBottom: "4px" }}>{data.metric.replace(/_/g, " ")}</div>
          <div style={{ lineHeight: "1.3" }}>
            <div>
              <span style={{ opacity: 0.7 }}>{data.x_parameter}:</span> <strong>{tooltip.xValue}</strong>
            </div>
            <div>
              <span style={{ opacity: 0.7 }}>{data.y_parameter}:</span> <strong>{tooltip.yValue}</strong>
            </div>
            <div>
              <span style={{ opacity: 0.7 }}>Value:</span>
              <strong>{tooltip.value != null ? tooltip.value.toFixed(4) : "N/A"}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Additional information panel */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="bg-muted p-3 rounded-lg">
          <div className="font-semibold text-muted-foreground">X Parameter</div>
          <div className="font-medium">{data.x_parameter.replace(/_/g, " ")}</div>
          <div className="text-xs text-muted-foreground">
            Range: {Math.min(...data.x_values)} - {Math.max(...data.x_values)}
          </div>
        </div>

        <div className="bg-muted p-3 rounded-lg">
          <div className="font-semibold text-muted-foreground">Y Parameter</div>
          <div className="font-medium">{data.y_parameter.replace(/_/g, " ")}</div>
          <div className="text-xs text-muted-foreground">
            Range: {Math.min(...data.y_values)} - {Math.max(...data.y_values)}
          </div>
        </div>

        <div className="bg-muted p-3 rounded-lg">
          <div className="font-semibold text-muted-foreground">Metric</div>
          <div className="font-medium">{data.metric.replace(/_/g, " ")}</div>
          <div className="text-xs text-muted-foreground">
            {(() => {
              const allValues = data.performance_matrix.flat().filter((v) => v !== null) as number[];
              return allValues.length > 0 ? `Range: ${Math.min(...allValues).toFixed(4)} - ${Math.max(...allValues).toFixed(4)}` : "No valid data";
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
