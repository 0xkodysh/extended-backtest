import { useEffect, useLayoutEffect, useRef, useCallback, useState } from "react";
import { createChart, ColorType, LineStyle, CrosshairMode, PriceScaleMode, CandlestickSeries, HistogramSeries, createSeriesMarkers } from "lightweight-charts";
import type { IChartApi, CandlestickData, HistogramData, UTCTimestamp } from "lightweight-charts";

interface Candle {
  time: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
}

interface Trade {
  time: string;
  price: number;
  type: "long" | "short";
  size: number;
  pnl: number;
  exitTime: string;
  exitPrice: number;
  id: string;
}

interface TradingChartProps {
  candles: Candle[];
  trades?: Trade[];
  height?: number;
  className?: string;
  isLoading?: boolean;
}

export function TradingChart({ candles, trades = [], height = 500, className = "", isLoading = false }: TradingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<any | null>(null);
  const volumeSeriesRef = useRef<any | null>(null);
  const markersRef = useRef<any | null>(null);
  const [showVolume, setShowVolume] = useState(true);
  const [showTrades, setShowTrades] = useState(true);
  const getThemeColors = useCallback(() => {
    // Dark-only theme
    return {
      backgroundColor: "transparent",
      textColor: "#E5E7EB",
      gridColor: "#374151",
      upColor: "#10b981",
      downColor: "#ef4444",
      volumeColor: "#60a5fa",
      entryColor: "#10b981",
      exitColor: "#ef4444",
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

  const formatVolume = (volume: number) => {
    if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(1)}M`;
    if (volume >= 1_000) return `${(volume / 1_000).toFixed(1)}K`;
    return Math.round(volume).toString();
  };

  useEffect(() => {
    if (!chartContainerRef.current || !candles.length) return;

    // Clean up existing chart first
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      candlestickSeriesRef.current = null;
      volumeSeriesRef.current = null;
      markersRef.current = null;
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
            bottom: 0.25,
          },
          mode: PriceScaleMode.Normal,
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

      // Add candlestick series with title
      const candlestickSeries = chart.addSeries(CandlestickSeries, {
        title: "Price (OHLC)",
        upColor: colors.upColor,
        downColor: colors.downColor,
        borderUpColor: colors.upColor,
        borderDownColor: colors.downColor,
        wickUpColor: colors.upColor,
        wickDownColor: colors.downColor,
        priceFormat: {
          type: "custom",
          formatter: (price: number) => formatCurrency(price),
        },
      });

      candlestickSeriesRef.current = candlestickSeries;

      // Add volume series with title
      const volumeSeries = chart.addSeries(HistogramSeries, {
        title: "Volume",
        color: colors.volumeColor,
        priceFormat: {
          type: "custom",
          formatter: (volume: number) => formatVolume(volume),
        },
        priceScaleId: "volume",
      });

      volumeSeriesRef.current = volumeSeries;

      // Create separate price scale for volume with better visibility
      chart.priceScale("volume").applyOptions({
        scaleMargins: {
          top: 0.75,
          bottom: 0.05,
        },
        borderColor: colors.gridColor,
        visible: true, // Make volume scale visible
      });

      // Sort candles by time first to ensure proper ordering
      const sortedCandles = [...candles].sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());

      // Prepare candlestick data with duplicate timestamp handling
      const candleData: CandlestickData[] = [];
      const volumeData: HistogramData[] = [];
      let lastTimestamp = 0;

      sortedCandles.forEach((candle) => {
        let timestamp = Math.floor(new Date(candle.time).getTime() / 1000);

        // Handle duplicate timestamps by adding small increment
        if (timestamp <= lastTimestamp) {
          timestamp = lastTimestamp + 1;
        }
        lastTimestamp = timestamp;

        candleData.push({
          time: timestamp as UTCTimestamp,
          open: parseFloat(candle.open),
          high: parseFloat(candle.high),
          low: parseFloat(candle.low),
          close: parseFloat(candle.close),
        });

        volumeData.push({
          time: timestamp as UTCTimestamp,
          value: parseFloat(candle.volume),
          color: parseFloat(candle.close) >= parseFloat(candle.open) ? colors.upColor + "40" : colors.downColor + "40",
        });
      });

      // Set data
      candlestickSeries.setData(candleData);
      volumeSeries.setData(showVolume ? volumeData : []);

      // Add trade markers with improved styling and clearer distinction
      if (trades.length > 0) {
        const markers = trades.flatMap((trade) => {
          const markers = [];

          // Entry marker - distinctive arrows
          if (trade.time) {
            markers.push({
              time: (new Date(trade.time).getTime() / 1000) as UTCTimestamp,
              position: trade.type === "long" ? "belowBar" : ("aboveBar" as const),
              color: trade.type === "long" ? "#10b981" : "#3b82f6", // Green for long, Blue for short
              shape: trade.type === "long" ? "arrowUp" : ("arrowDown" as const),
              text: `ВХОД ${trade.type.toUpperCase()}\n${formatCurrency(trade.price)}`,
              size: 2,
            } as any);
          }

          // Exit marker with clear PnL indication
          if (trade.exitTime) {
            const pnlColor = trade.pnl >= 0 ? "#10b981" : "#ef4444"; // Green profit, Red loss
            markers.push({
              time: (new Date(trade.exitTime).getTime() / 1000) as UTCTimestamp,
              position: trade.type === "long" ? "aboveBar" : ("belowBar" as const),
              color: pnlColor,
              shape: "circle",
              text: `ВЫХОД\n${trade.pnl >= 0 ? "+" : ""}${formatCurrency(trade.pnl)}`,
              size: 2,
            } as any);
          }

          return markers;
        });

        // Create or update markers using the new API
        const finalMarkers = showTrades ? markers : [];
        if (markersRef.current) {
          markersRef.current.setMarkers(finalMarkers);
        } else {
          markersRef.current = createSeriesMarkers(candlestickSeries, finalMarkers);
        }
      }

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
      max-width: 300px;
    `;
      chartContainerRef.current.appendChild(toolTip);

      chart.subscribeCrosshairMove((param) => {
        if (param.point === undefined || !param.time || param.point.x < 0 || param.point.x > chartContainerRef.current!.clientWidth || param.point.y < 0 || param.point.y > height) {
          toolTip.style.display = "none";
        } else {
          const candleData = param.seriesData.get(candlestickSeries);
          const volumeData = param.seriesData.get(volumeSeries);

          if (candleData !== undefined) {
            const date = new Date((param.time as number) * 1000);
            const candle = candleData as CandlestickData;

            // Check if there are any trades at this time
            const currentTrades = trades.filter((trade) => {
              const entryTime = new Date(trade.time).getTime();
              const exitTime = new Date(trade.exitTime).getTime();
              const currentTime = date.getTime();
              return Math.abs(entryTime - currentTime) < 3600000 || Math.abs(exitTime - currentTime) < 3600000; // within 1 hour
            });

            let tradesInfo = "";
            if (currentTrades.length > 0) {
              tradesInfo = `
              <div style="border-top: 1px solid ${colors.gridColor}; margin-top: 8px; padding-top: 8px;">
                <div style="font-weight: bold; margin-bottom: 4px;">Trades:</div>
                ${currentTrades
                  .map(
                    (trade) => `
                  <div style="margin-bottom: 2px; font-size: 11px;">
                    ${trade.type.toUpperCase()}: ${formatCurrency(trade.price)} → ${formatCurrency(trade.exitPrice)}
                    <span style="color: ${trade.pnl >= 0 ? colors.entryColor : colors.exitColor}; font-weight: bold;">
                      ${formatCurrency(trade.pnl)}
                    </span>
                  </div>
                `
                  )
                  .join("")}
              </div>
            `;
            }

            toolTip.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 8px;">OHLCV Data</div>
            <div style="margin-bottom: 4px;">
              <strong>Date:</strong> ${date.toLocaleDateString("en-US", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
            <div style="margin-bottom: 4px;">
              <strong>Open:</strong> ${formatCurrency(candle.open)}
            </div>
            <div style="margin-bottom: 4px;">
              <strong>High:</strong> ${formatCurrency(candle.high)}
            </div>
            <div style="margin-bottom: 4px;">
              <strong>Low:</strong> ${formatCurrency(candle.low)}
            </div>
            <div style="margin-bottom: 4px;">
              <strong>Close:</strong> ${formatCurrency(candle.close)}
            </div>
            ${
              volumeData !== undefined
                ? `
              <div style="margin-bottom: 4px;">
                <strong>Volume:</strong> ${formatVolume(typeof volumeData === "number" ? volumeData : (volumeData as any)?.value || 0)}
              </div>
            `
                : ""
            }
            ${tradesInfo}
          `;

            const left = param.point.x + 15;
            const top = param.point.y - 120;

            const containerWidth = chartContainerRef.current!.clientWidth;
            const tooltipWidth = 320;
            toolTip.style.left = Math.max(10, Math.min(left, containerWidth - tooltipWidth)) + "px";
            toolTip.style.top = Math.max(10, Math.min(top, height - 200)) + "px";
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
        if (markersRef.current) {
          markersRef.current = null;
        }
        if (chartRef.current) {
          chartRef.current.remove();
          chartRef.current = null;
        }
        candlestickSeriesRef.current = null;
        volumeSeriesRef.current = null;
      };
    }, 50); // Small delay to prevent flickering

    return () => {
      clearTimeout(timeoutId);
      // Additional cleanup
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
      candlestickSeriesRef.current = null;
      volumeSeriesRef.current = null;
      markersRef.current = null;
    };
  }, [candles, trades, height, getThemeColors, showVolume, showTrades]);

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
    if (candlestickSeriesRef.current) {
      candlestickSeriesRef.current.applyOptions({
        upColor: colors.upColor,
        downColor: colors.downColor,
        borderUpColor: colors.upColor,
        borderDownColor: colors.downColor,
        wickUpColor: colors.upColor,
        wickDownColor: colors.downColor,
      });
    }

    if (volumeSeriesRef.current) {
      volumeSeriesRef.current.applyOptions({
        color: colors.volumeColor,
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
      candlestickSeriesRef.current = null;
      volumeSeriesRef.current = null;
      markersRef.current = null;
      
      // Clear container
      if (chartContainerRef.current) {
        chartContainerRef.current.innerHTML = '';
      }
    };
  }, []);

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-center text-muted-foreground">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-56 mx-auto mb-3"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-40 mx-auto mb-2"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-48 mx-auto"></div>
          </div>
          <div className="mt-4 text-sm">Loading market data...</div>
        </div>
      </div>
    );
  }

  if (!candles.length) {
    return (
      <div className={`flex items-center justify-center ${className}`} style={{ height }}>
        <div className="text-center text-muted-foreground">
          <div className="text-lg font-medium">No market data available</div>
          <div className="text-sm">Candlestick data will appear here after loading market data</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`}>
      {/* Chart Header with Legend */}
      <div className="mb-4 p-4 bg-card rounded-lg border border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Price Chart with Entry/Exit Points</h3>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span>
              {candles.length} candles • {trades.length} trades
            </span>
            <span className="hidden md:inline">|</span>
            <button
              onClick={() => setShowVolume((v) => !v)}
              className={`px-2 py-1 rounded border ${showVolume ? "border-primary/40 text-foreground" : "border-border text-muted-foreground"}`}
              title={showVolume ? "Hide volume" : "Show volume"}
            >
              Volume
            </button>
            <button
              onClick={() => setShowTrades((v) => !v)}
              className={`px-2 py-1 rounded border ${showTrades ? "border-primary/40 text-foreground" : "border-border text-muted-foreground"}`}
              title={showTrades ? "Hide trades" : "Show trades"}
            >
              Trades
            </button>
            <button
              onClick={() => {
                if (chartRef.current && (chartRef.current as any).takeScreenshot) {
                  const shot = (chartRef.current as any).takeScreenshot();
                  const link = document.createElement("a");
                  link.download = `trading_chart_${new Date().toISOString()}.png`;
                  link.href = shot.toDataURL();
                  link.click();
                }
              }}
              className="px-2 py-1 rounded border border-border text-muted-foreground hover:text-foreground"
              title="Download PNG"
            >
              PNG
            </button>
          </div>
        </div>
        
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-3 bg-green-500 rounded-sm"></div>
            <span>Price rise</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-3 bg-red-500 rounded-sm"></div>
            <span>Price fall</span>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-4 h-2 ${showVolume ? "bg-blue-400 opacity-60" : "bg-muted"} rounded-sm`}></div>
            <span>Trading volume</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-0 h-0 border-l-2 border-r-2 border-b-3 border-l-transparent border-r-transparent border-b-green-500"></div>
            <span>▲ Long entry</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-0 h-0 border-l-2 border-r-2 border-t-3 border-l-transparent border-r-transparent border-t-blue-500"></div>
            <span>▼ Short entry</span>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 ${showTrades ? "bg-green-500" : "bg-muted"} rounded-full`}></div>
            <span>● Profitable exit</span>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 ${showTrades ? "bg-red-500" : "bg-muted"} rounded-full`}></div>
            <span>● Loss exit</span>
          </div>
        </div>
      </div>

      {/* Chart Container */}
      <div 
        ref={chartContainerRef} 
        className="border rounded-lg"
        role="img" 
        aria-label={`Trading chart showing ${candles.length} candlesticks with ${trades.length} trade markers`} 
        tabIndex={0} 
      />
    </div>
  );
}
