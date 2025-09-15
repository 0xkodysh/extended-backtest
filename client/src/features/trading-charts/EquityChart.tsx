import { useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createChart, ColorType, LineStyle, CrosshairMode, LineSeries } from "lightweight-charts";
import type { IChartApi, LineData, UTCTimestamp } from "lightweight-charts";

interface EquityPoint {
  time: string;
  value: number;
  drawdown: number;
}

interface EquityChartProps {
  data: EquityPoint[];
  height?: number;
  className?: string;
}

export function EquityChart({ data, height = 400, className = "" }: EquityChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const equitySeriesRef = useRef<any | null>(null);
  const drawdownSeriesRef = useRef<any | null>(null);
  const getThemeColors = useCallback(() => {
    // Dark-only theme
    return {
      backgroundColor: "transparent",
      textColor: "#E5E7EB",
      gridColor: "#374151",
      equityColor: "#6366f1",
      drawdownColor: "#ef4444",
    };
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  useEffect(() => {
    if (!chartContainerRef.current || !data.length) return;

    // Clean up existing chart first
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      equitySeriesRef.current = null;
      drawdownSeriesRef.current = null;
    }

    // Clear container
    if (chartContainerRef.current) {
      chartContainerRef.current.innerHTML = '';
    }

    // Prevent flickering by ensuring theme is loaded
    const timeoutId = setTimeout(() => {
      if (!chartContainerRef.current) return;

      const colors = getThemeColors();

      // Create chart
      const chart = createChart(chartContainerRef.current, {
        layout: {
          background: { type: ColorType.Solid, color: colors.backgroundColor },
          textColor: colors.textColor,
          fontSize: 12,
          fontFamily: "inherit",
        },
        grid: {
          vertLines: { color: colors.gridColor, style: LineStyle.Dotted },
          horzLines: { color: colors.gridColor, style: LineStyle.Dotted },
        },
        crosshair: {
          mode: CrosshairMode.Normal,
          vertLine: {
            color: colors.textColor,
            width: 1,
            style: LineStyle.Dashed,
          },
          horzLine: {
            color: colors.textColor,
            width: 1,
            style: LineStyle.Dashed,
          },
        },
        rightPriceScale: {
          borderColor: colors.gridColor,
          scaleMargins: {
            top: 0.1,
            bottom: 0.3,
          },
        },
        timeScale: {
          borderColor: colors.gridColor,
          timeVisible: true,
          secondsVisible: false,
        },
        width: chartContainerRef.current.clientWidth,
        height: height,
      });

      chartRef.current = chart;

      // Add equity line series
      const equitySeries = chart.addSeries(LineSeries, {
        color: colors.equityColor,
        lineWidth: 2,
        title: "Equity",
        priceFormat: {
          type: "custom",
          formatter: (price: number) => formatCurrency(price),
        },
      });

      equitySeriesRef.current = equitySeries;

      // Add drawdown area series (as line with different scale)
      const drawdownSeries = chart.addSeries(LineSeries, {
        color: colors.drawdownColor,
        lineWidth: 2,
        title: "Drawdown %",
        priceScaleId: "drawdown",
        priceFormat: {
          type: "custom",
          formatter: (price: number) => `${price.toFixed(2)}%`,
        },
      });

      drawdownSeriesRef.current = drawdownSeries;

      // Create separate price scale for drawdown
      chart.priceScale("drawdown").applyOptions({
        scaleMargins: {
          top: 0.7,
          bottom: 0.05,
        },
        borderColor: colors.gridColor,
      });

      // Prepare data - sort by time first to ensure proper ordering
      const sortedData = [...data].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

      // Process data and handle duplicate timestamps
      const equityData: LineData[] = [];
      const drawdownData: LineData[] = [];
      let lastTimestamp = 0;

      sortedData.forEach((point) => {
        let timestamp = Math.floor(new Date(point.time).getTime() / 1000);

        // Handle duplicate timestamps by adding small increment
        if (timestamp <= lastTimestamp) {
          timestamp = lastTimestamp + 1;
        }
        lastTimestamp = timestamp;

        equityData.push({
          time: timestamp as UTCTimestamp,
          value: point.value,
        });

        drawdownData.push({
          time: timestamp as UTCTimestamp,
          value: -Math.abs(point.drawdown),
        });
      });

      // Set data
      equitySeries.setData(equityData);
      drawdownSeries.setData(drawdownData);

      // Custom tooltip
      const toolTip = document.createElement("div");
      toolTip.style.cssText = `
      position: absolute;
      display: none;
      padding: 12px;
      box-sizing: border-box;
      font-size: 12px;
      text-align: left;
      z-index: 1000;
      pointer-events: none;
      border: 1px solid ${colors.gridColor};
      border-radius: 6px;
      background: #1F2937;
      color: ${colors.textColor};
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      font-family: inherit;
    `;
      chartContainerRef.current.appendChild(toolTip);

      chart.subscribeCrosshairMove((param) => {
        if (param.point === undefined || !param.time || param.point.x < 0 || param.point.x > chartContainerRef.current!.clientWidth || param.point.y < 0 || param.point.y > height) {
          toolTip.style.display = "none";
        } else {
          const equityPrice = param.seriesData.get(equitySeries);
          const drawdownPrice = param.seriesData.get(drawdownSeries);

          if (equityPrice !== undefined && drawdownPrice !== undefined) {
            const date = new Date((param.time as number) * 1000);

            const startValue = data[0]?.value || 10000;
            const equityValue = typeof equityPrice === "number" ? equityPrice : (equityPrice as any)?.value || 0;
            const drawdownValue = typeof drawdownPrice === "number" ? drawdownPrice : (drawdownPrice as any)?.value || 0;
            const change = equityValue - startValue;
            const changePercent = (change / startValue) * 100;

            toolTip.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 8px; color: ${colors.equityColor};">Equity Curve</div>
            <div style="margin-bottom: 4px;">
              <strong>Date:</strong> ${date.toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
            </div>
            <div style="margin-bottom: 4px;">
              <strong>Equity:</strong> ${formatCurrency(equityValue)}
            </div>
            <div style="margin-bottom: 4px;">
              <strong>Drawdown:</strong> <span style="color: ${colors.drawdownColor};">${Math.abs(drawdownValue).toFixed(2)}%</span>
            </div>
            <div style="border-top: 1px solid ${colors.gridColor}; margin-top: 8px; padding-top: 8px;">
              <div style="color: ${change >= 0 ? "#10b981" : "#ef4444"}; font-weight: bold;">
                ${change >= 0 ? "+" : ""}${formatCurrency(change)} (${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(2)}%)
              </div>
              <div style="font-size: 11px; color: ${colors.textColor}; opacity: 0.7; margin-top: 2px;">Change since start</div>
            </div>
          `;

            const left = param.point.x + 15;
            const top = param.point.y - 100;

            toolTip.style.left = Math.min(left, chartContainerRef.current!.clientWidth - 250) + "px";
            toolTip.style.top = Math.max(top, 10) + "px";
            toolTip.style.display = "block";
          }
        }
      });

      // Handle resize
      const handleResize = () => {
        if (chartContainerRef.current && chartRef.current) {
          chartRef.current.applyOptions({
            width: chartContainerRef.current.clientWidth,
          });
        }
      };

      window.addEventListener("resize", handleResize);

      return () => {
        window.removeEventListener("resize", handleResize);
        if (toolTip.parentNode) {
          toolTip.parentNode.removeChild(toolTip);
        }
        if (chartRef.current) {
          chartRef.current.remove();
          chartRef.current = null;
        }
        equitySeriesRef.current = null;
        drawdownSeriesRef.current = null;
      };
    }, 50); // Small delay to prevent flickering

    return () => {
      clearTimeout(timeoutId);
      // Additional cleanup
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
      equitySeriesRef.current = null;
      drawdownSeriesRef.current = null;
    };
  }, [data, height, getThemeColors]);

  // Update chart theme when theme changes
  useEffect(() => {
    if (!chartRef.current) return;

    const colors = getThemeColors();

    chartRef.current.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: colors.backgroundColor },
        textColor: colors.textColor,
      },
      grid: {
        vertLines: { color: colors.gridColor },
        horzLines: { color: colors.gridColor },
      },
      rightPriceScale: {
        borderColor: colors.gridColor,
      },
      timeScale: {
        borderColor: colors.gridColor,
      },
    });

    // Update series colors
    if (equitySeriesRef.current) {
      equitySeriesRef.current.applyOptions({
        color: colors.equityColor,
      });
    }

    if (drawdownSeriesRef.current) {
      drawdownSeriesRef.current.applyOptions({
        color: colors.drawdownColor,
      });
    }
  }, [getThemeColors]);

  // Cleanup on unmount
  useLayoutEffect(() => {
    return () => {
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
      equitySeriesRef.current = null;
      drawdownSeriesRef.current = null;
      
      // Clear container
      if (chartContainerRef.current) {
        chartContainerRef.current.innerHTML = '';
      }
    };
  }, []);

  if (!data.length) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-center text-muted-foreground">
          <div className="text-lg font-medium">No data available</div>
          <div className="text-sm">Equity data will appear here after backtesting</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <div ref={chartContainerRef} />
      <button
        className="absolute top-2 right-2 px-2 py-1 text-xs rounded border border-border bg-card text-muted-foreground hover:text-foreground"
        title="Download PNG"
        onClick={() => {
          if (chartRef.current && (chartRef.current as any).takeScreenshot) {
            const shot = (chartRef.current as any).takeScreenshot();
            const link = document.createElement("a");
            link.download = `equity_chart_${new Date().toISOString()}.png`;
            link.href = shot.toDataURL();
            link.click();
          }
        }}
      >
        PNG
      </button>
    </div>
  );
}
