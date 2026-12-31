import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts';
import {
  BellPlus,
  CandlestickChart,
  ChevronDown,
  GitCompareArrows,
  LineChart,
  Minus,
  MousePointer2,
  RefreshCw,
  SlidersHorizontal,
  Star,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  CandleBar,
  ChartDrawing,
  ChartStyle,
  DrawingPoint,
  DrawingTool,
  IndicatorConfig,
  PriceAlert,
  StockHistory,
  StockQuote,
  TimeframeKey,
} from '../types/trading';
import { NSE_STOCKS } from '../data/nseCatalog';
import { calcEMA, calcMACD, calcRSI, calcSMA, normalizeToPctChange } from '../utils/indicators';
import { directionArrow, formatINR, formatSignedINR, formatSignedPct, formatVolume } from '../utils/format';

interface ChartWorkspaceProps {
  symbol: string;
  quote: StockQuote | undefined;
  history: StockHistory | null;
  compareHistory: StockHistory | null;
  compareSymbol: string | null;
  timeframe: TimeframeKey;
  chartStyle: ChartStyle;
  indicators: IndicatorConfig;
  drawings: ChartDrawing[];
  alerts: PriceAlert[];
  isWatchlisted: boolean;
  loadingHistory: boolean;
  historyError: string | null;
  onChangeTimeframe: (tf: TimeframeKey) => void;
  onChangeChartStyle: (style: ChartStyle) => void;
  onToggleIndicator: (key: keyof IndicatorConfig) => void;
  onChangeCompareSymbol: (sym: string | null) => void;
  onToggleWatchlist: (sym: string) => void;
  onRetryHistory: () => void;
  onAddDrawing: (kind: 'trendline' | 'hline', points: DrawingPoint[], color: string) => void;
  onDeleteDrawing: (drawingId: string) => void;
  onClearDrawings: () => void;
  onQuickAlert: (targetPrice: number, condition: 'above' | 'below') => void;
}

const TIMEFRAMES: TimeframeKey[] = ['1D', '5D', '1M', '3M', '6M', '1Y', '5Y'];

const COMPARE_OPTIONS = [
  { symbol: '^NSEI', label: 'NIFTY 50' },
  { symbol: '^NSEBANK', label: 'BANKNIFTY' },
  ...NSE_STOCKS.filter((s) => !s.isIndex).slice(0, 14).map((s) => ({ symbol: s.symbol, label: s.symbol })),
];

interface ProjectedDrawing {
  id: string;
  kind: 'trendline' | 'hline';
  color: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function ChartWorkspace({
  symbol,
  quote,
  history,
  compareHistory,
  compareSymbol,
  timeframe,
  chartStyle,
  indicators,
  drawings,
  alerts,
  isWatchlisted,
  loadingHistory,
  historyError,
  onChangeTimeframe,
  onChangeChartStyle,
  onToggleIndicator,
  onChangeCompareSymbol,
  onToggleWatchlist,
  onRetryHistory,
  onAddDrawing,
  onDeleteDrawing,
  onClearDrawings,
  onQuickAlert,
}: ChartWorkspaceProps) {
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const rsiContainerRef = useRef<HTMLDivElement>(null);
  const macdContainerRef = useRef<HTMLDivElement>(null);

  const mainChartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const rsiChartRef = useRef<IChartApi | null>(null);
  const macdChartRef = useRef<IChartApi | null>(null);

  const [hoveredBar, setHoveredBar] = useState<CandleBar | null>(null);
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('cursor');
  const [pendingPoint, setPendingPoint] = useState<DrawingPoint | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [projectedDrawings, setProjectedDrawings] = useState<ProjectedDrawing[]>([]);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [indicatorsOpen, setIndicatorsOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [alertPopoverOpen, setAlertPopoverOpen] = useState(false);
  const [quickAlertPrice, setQuickAlertPrice] = useState('');

  const indicatorsMenuRef = useRef<HTMLDivElement>(null);
  const compareMenuRef = useRef<HTMLDivElement>(null);
  const alertMenuRef = useRef<HTMLDivElement>(null);

  const candles = history?.candles ?? [];
  const latestBar = hoveredBar ?? candles[candles.length - 1] ?? null;

  const isComparing = Boolean(compareSymbol && compareHistory && compareHistory.candles.length > 0);
  const symbolDrawings = useMemo(
    () => drawings.filter((d) => d.symbol === symbol),
    [drawings, symbol]
  );
  const symbolAlerts = useMemo(
    () => alerts.filter((a) => a.symbol === symbol && !a.triggered),
    [alerts, symbol]
  );

  // Close popovers on outside click
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (indicatorsMenuRef.current && !indicatorsMenuRef.current.contains(e.target as Node)) {
        setIndicatorsOpen(false);
      }
      if (compareMenuRef.current && !compareMenuRef.current.contains(e.target as Node)) {
        setCompareOpen(false);
      }
      if (alertMenuRef.current && !alertMenuRef.current.contains(e.target as Node)) {
        setAlertPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  // Reset pending drawing when switching tool or symbol
  useEffect(() => {
    setPendingPoint(null);
    setSelectedDrawingId(null);
  }, [drawingTool, symbol]);

  const barMap = useMemo(() => {
    const m = new Map<number, CandleBar>();
    for (const c of candles) m.set(c.time, c);
    return m;
  }, [candles]);

  // Project saved drawings into SVG pixel coordinates
  const recomputeDrawings = useCallback(() => {
    const chart = mainChartRef.current;
    const series = mainSeriesRef.current;
    const container = mainContainerRef.current;
    if (!chart || !series || !container || isComparing) {
      setProjectedDrawings([]);
      return;
    }

    const w = container.clientWidth;
    const h = container.clientHeight;
    setCanvasSize({ w, h });

    const ts = chart.timeScale();
    const out: ProjectedDrawing[] = [];

    for (const d of symbolDrawings) {
      if (d.kind === 'hline' && d.points[0]) {
        const y = series.priceToCoordinate(d.points[0].price);
        if (y === null || !Number.isFinite(y)) continue;
        out.push({ id: d.id, kind: 'hline', color: d.color, x1: 0, y1: y, x2: w, y2: y });
      } else if (d.kind === 'trendline' && d.points[0] && d.points[1]) {
        const x1 = ts.timeToCoordinate(d.points[0].time as UTCTimestamp);
        const y1 = series.priceToCoordinate(d.points[0].price);
        const x2 = ts.timeToCoordinate(d.points[1].time as UTCTimestamp);
        const y2 = series.priceToCoordinate(d.points[1].price);
        if (x1 === null || y1 === null || x2 === null || y2 === null) continue;
        out.push({ id: d.id, kind: 'trendline', color: d.color, x1, y1, x2, y2 });
      }
    }
    setProjectedDrawings(out);
  }, [symbolDrawings, isComparing]);

  // Build main chart + optional indicators + comparison overlay
  useEffect(() => {
    const container = mainContainerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#131722' },
        textColor: '#848E9F',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1D2332' },
        horzLines: { color: '#1D2332' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#3A455C', labelBackgroundColor: '#252C3D' },
        horzLine: { color: '#3A455C', labelBackgroundColor: '#252C3D' },
      },
      rightPriceScale: {
        borderColor: '#252C3D',
        scaleMargins: {
          top: 0.08,
          bottom: indicators.volume && !isComparing ? 0.24 : 0.08,
        },
      },
      timeScale: {
        borderColor: '#252C3D',
        timeVisible: timeframe === '1D' || timeframe === '5D' || timeframe === '1M',
        secondsVisible: false,
      },
    });

    mainChartRef.current = chart;

    let seriesForCoords: ISeriesApi<any> | null = null;

    if (candles.length > 0) {
      if (isComparing && compareHistory) {
        const mainPctSeries = chart.addSeries(LineSeries, {
          color: '#2962FF',
          lineWidth: 2,
          priceFormat: {
            type: 'custom',
            formatter: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`,
          },
          title: symbol,
        });
        mainPctSeries.setData(
          normalizeToPctChange(candles).map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
        );

        const cmpPctSeries = chart.addSeries(LineSeries, {
          color: '#F59E0B',
          lineWidth: 2,
          priceFormat: {
            type: 'custom',
            formatter: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`,
          },
          title: compareSymbol || '',
        });
        cmpPctSeries.setData(
          normalizeToPctChange(compareHistory.candles).map((p) => ({
            time: p.time as UTCTimestamp,
            value: p.value,
          }))
        );
        seriesForCoords = mainPctSeries;
      } else {
        if (chartStyle === 'candlestick') {
          const candleSeries = chart.addSeries(CandlestickSeries, {
            upColor: '#089981',
            downColor: '#F23645',
            borderUpColor: '#089981',
            borderDownColor: '#F23645',
            wickUpColor: '#089981',
            wickDownColor: '#F23645',
          });
          candleSeries.setData(
            candles.map((c) => ({
              time: c.time as UTCTimestamp,
              open: c.open,
              high: c.high,
              low: c.low,
              close: c.close,
            }))
          );
          seriesForCoords = candleSeries;
        } else {
          const isUp = candles[candles.length - 1].close >= candles[0].close;
          const areaSeries = chart.addSeries(AreaSeries, {
            lineColor: isUp ? '#089981' : '#F23645',
            topColor: isUp ? 'rgba(8, 153, 129, 0.28)' : 'rgba(242, 54, 69, 0.28)',
            bottomColor: isUp ? 'rgba(8, 153, 129, 0.02)' : 'rgba(242, 54, 69, 0.02)',
            lineWidth: 2,
          });
          areaSeries.setData(
            candles.map((c) => ({ time: c.time as UTCTimestamp, value: c.close }))
          );
          seriesForCoords = areaSeries;
        }

        // Volume histogram
        if (indicators.volume) {
          const volSeries = chart.addSeries(HistogramSeries, {
            priceFormat: { type: 'volume' },
            priceScaleId: 'volume',
          });
          chart.priceScale('volume').applyOptions({
            scaleMargins: { top: 0.8, bottom: 0 },
          });
          volSeries.setData(
            candles.map((c) => ({
              time: c.time as UTCTimestamp,
              value: c.volume,
              color:
                c.close >= c.open
                  ? 'rgba(8, 153, 129, 0.36)'
                  : 'rgba(242, 54, 69, 0.36)',
            }))
          );
        }

        // Moving average overlays
        const overlays: Array<{ active: boolean; data: Array<{ time: number; value: number }>; color: string; title: string }> = [
          { active: indicators.sma20, data: calcSMA(candles, 20), color: '#60A5FA', title: 'SMA 20' },
          { active: indicators.sma50, data: calcSMA(candles, 50), color: '#F59E0B', title: 'SMA 50' },
          { active: indicators.sma200, data: calcSMA(candles, 200), color: '#C084FC', title: 'SMA 200' },
          { active: indicators.ema12, data: calcEMA(candles, 12), color: '#34D399', title: 'EMA 12' },
          { active: indicators.ema26, data: calcEMA(candles, 26), color: '#FB7185', title: 'EMA 26' },
        ];

        for (const ov of overlays) {
          if (!ov.active || ov.data.length === 0) continue;
          const line = chart.addSeries(LineSeries, {
            color: ov.color,
            lineWidth: 1,
            priceLineVisible: false,
            lastValueVisible: false,
            title: ov.title,
          });
          line.setData(ov.data.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
        }

        // Active price alert lines
        for (const a of symbolAlerts) {
          seriesForCoords.createPriceLine({
            price: a.targetPrice,
            color: '#F59E0B',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: `Alert ${a.condition === 'above' ? '≥' : '≤'} ₹${a.targetPrice}`,
          });
        }
      }

      chart.timeScale().fitContent();
    }

    mainSeriesRef.current = seriesForCoords;

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        setHoveredBar(null);
        return;
      }
      const key = typeof param.time === 'number' ? param.time : null;
      if (key !== null) {
        const match = barMap.get(key);
        setHoveredBar(match ?? null);
      }
    });

    let syncing = false;
    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      recomputeDrawings();
      if (syncing || !range) return;
      syncing = true;
      try {
        rsiChartRef.current?.timeScale().setVisibleLogicalRange(range);
        macdChartRef.current?.timeScale().setVisibleLogicalRange(range);
      } catch {
        // Ignore unmounted sub-chart errors
      } finally {
        syncing = false;
      }
    });

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
      recomputeDrawings();
    });
    resizeObs.observe(container);

    // Initial drawing projection after first paint
    requestAnimationFrame(recomputeDrawings);

    return () => {
      resizeObs.disconnect();
      chart.remove();
      mainChartRef.current = null;
      mainSeriesRef.current = null;
    };
  }, [
    candles,
    chartStyle,
    timeframe,
    indicators.volume,
    indicators.sma20,
    indicators.sma50,
    indicators.sma200,
    indicators.ema12,
    indicators.ema26,
    isComparing,
    compareHistory,
    compareSymbol,
    symbol,
    symbolAlerts,
    barMap,
    recomputeDrawings,
  ]);

  // Re-project drawings whenever drawing list updates
  useEffect(() => {
    recomputeDrawings();
  }, [symbolDrawings, recomputeDrawings]);

  // RSI (14) sub-chart
  const rsiData = useMemo(() => (indicators.rsi && !isComparing ? calcRSI(candles, 14) : []), [candles, indicators.rsi, isComparing]);

  useEffect(() => {
    if (!indicators.rsi || isComparing || !rsiContainerRef.current || rsiData.length === 0) {
      return;
    }
    const container = rsiContainerRef.current;
    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#131722' },
        textColor: '#848E9F',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 10,
      },
      grid: {
        vertLines: { color: '#1D2332' },
        horzLines: { color: '#1D2332' },
      },
      rightPriceScale: { borderColor: '#252C3D' },
      timeScale: { borderColor: '#252C3D', visible: false },
    });

    const line = chart.addSeries(LineSeries, {
      color: '#A78BFA',
      lineWidth: 1,
      priceLineVisible: false,
    });
    line.setData(rsiData.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));
    line.createPriceLine({ price: 70, color: 'rgba(242,54,69,0.5)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: '' });
    line.createPriceLine({ price: 30, color: 'rgba(8,153,129,0.5)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: '' });

    chart.timeScale().fitContent();
    rsiChartRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
      rsiChartRef.current = null;
    };
  }, [indicators.rsi, isComparing, rsiData]);

  // MACD (12, 26, 9) sub-chart
  const macdResult = useMemo(
    () => (indicators.macd && !isComparing ? calcMACD(candles, 12, 26, 9) : null),
    [candles, indicators.macd, isComparing]
  );

  useEffect(() => {
    if (!indicators.macd || isComparing || !macdContainerRef.current || !macdResult || macdResult.macd.length === 0) {
      return;
    }
    const container = macdContainerRef.current;
    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#131722' },
        textColor: '#848E9F',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 10,
      },
      grid: {
        vertLines: { color: '#1D2332' },
        horzLines: { color: '#1D2332' },
      },
      rightPriceScale: { borderColor: '#252C3D' },
      timeScale: { borderColor: '#252C3D', visible: false },
    });

    const hist = chart.addSeries(HistogramSeries, { priceLineVisible: false });
    hist.setData(macdResult.histogram.map((p) => ({ time: p.time as UTCTimestamp, value: p.value, color: p.color })));

    const macdLine = chart.addSeries(LineSeries, { color: '#60A5FA', lineWidth: 1, priceLineVisible: false });
    macdLine.setData(macdResult.macd.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));

    const signalLine = chart.addSeries(LineSeries, { color: '#F59E0B', lineWidth: 1, priceLineVisible: false });
    signalLine.setData(macdResult.signal.map((p) => ({ time: p.time as UTCTimestamp, value: p.value })));

    chart.timeScale().fitContent();
    macdChartRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
      macdChartRef.current = null;
    };
  }, [indicators.macd, isComparing, macdResult]);

  // Drawing SVG overlay click handler
  const handleOverlayClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (drawingTool === 'cursor' || isComparing) return;
    const chart = mainChartRef.current;
    const series = mainSeriesRef.current;
    if (!chart || !series || !mainContainerRef.current) return;

    const rect = mainContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const timeVal = chart.timeScale().coordinateToTime(x);
    const priceVal = series.coordinateToPrice(y);

    if (priceVal === null || !Number.isFinite(priceVal)) return;

    if (drawingTool === 'hline') {
      const t = typeof timeVal === 'number' ? timeVal : candles[candles.length - 1]?.time ?? 0;
      onAddDrawing('hline', [{ time: t, price: priceVal }], '#60A5FA');
      setDrawingTool('cursor');
      return;
    }

    if (drawingTool === 'trendline') {
      if (typeof timeVal !== 'number') return;
      if (!pendingPoint) {
        setPendingPoint({ time: timeVal, price: priceVal });
      } else {
        onAddDrawing('trendline', [pendingPoint, { time: timeVal, price: priceVal }], '#38BDF8');
        setPendingPoint(null);
        setDrawingTool('cursor');
      }
    }
  };

  const handleOverlayMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (drawingTool !== 'trendline' || !pendingPoint || !mainContainerRef.current) return;
    const rect = mainContainerRef.current.getBoundingClientRect();
    setCursorCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const pendingPixel = useMemo(() => {
    if (!pendingPoint || !mainChartRef.current || !mainSeriesRef.current) return null;
    const x = mainChartRef.current.timeScale().timeToCoordinate(pendingPoint.time as UTCTimestamp);
    const y = mainSeriesRef.current.priceToCoordinate(pendingPoint.price);
    if (x === null || y === null) return null;
    return { x, y };
  }, [pendingPoint, cursorCoords]);

  const up = (quote?.change ?? 0) >= 0;
  const activeIndicatorCount = Object.values(indicators).filter(Boolean).length;
  const lastRsi = rsiData.length > 0 ? rsiData[rsiData.length - 1].value : null;
  const lastMacd = macdResult && macdResult.macd.length > 0 ? macdResult.macd[macdResult.macd.length - 1].value : null;

  return (
    <section className="flex-1 min-w-0 flex flex-col bg-[#131722] min-h-[420px]">
      {/* Symbol Header Bar */}
      <div className="px-4 py-2.5 border-b border-[#252C3D] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold font-mono text-[#E5E9F0] whitespace-nowrap">
                {symbol}
              </h1>
              <span className="text-xs text-[#848E9F] truncate max-w-[200px]">
                {quote?.name || history?.name || symbol}
              </span>
              <button
                type="button"
                onClick={() => onToggleWatchlist(symbol)}
                className={`p-1 rounded transition-colors cursor-pointer ${
                  isWatchlisted ? 'text-[#F59E0B]' : 'text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
                title={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
                aria-label="Toggle watchlist"
              >
                <Star className={`w-3.5 h-3.5 ${isWatchlisted ? 'fill-[#F59E0B]' : ''}`} />
              </button>
            </div>
            <div className="text-[11px] text-[#848E9F] flex items-center gap-1.5 mt-0.5 whitespace-nowrap">
              <span>{quote?.exchange || 'NSE'}</span>
              <span aria-hidden="true">·</span>
              <span>{quote?.sector || 'Equity'}</span>
              {quote && quote.week52High > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    52W {formatINR(quote.week52Low, { decimals: 0 })} – {formatINR(quote.week52High, { decimals: 0 })}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Live Quote Readout */}
        <div className="flex items-center gap-5 shrink-0">
          <div className="text-right">
            <div className="font-mono text-lg font-bold tabular-nums text-[#E5E9F0] leading-tight">
              {quote ? formatINR(quote.price) : '—'}
            </div>
            <div
              className={`font-mono text-xs tabular-nums ${
                !quote ? 'text-[#848E9F]' : up ? 'text-[#089981]' : 'text-[#F23645]'
              }`}
            >
              {quote
                ? `${directionArrow(quote.change)} ${formatSignedINR(quote.change)} (${formatSignedPct(quote.changePct)})`
                : 'Fetching quote…'}
            </div>
          </div>
          {quote && (
            <div className="hidden xl:grid grid-cols-4 gap-x-4 text-[11px] border-l border-[#252C3D] pl-4 font-mono tabular-nums">
              <div>
                <div className="text-[#848E9F] font-sans">Open</div>
                <div className="text-[#E5E9F0]">{formatINR(quote.open, { decimals: 1 })}</div>
              </div>
              <div>
                <div className="text-[#848E9F] font-sans">High</div>
                <div className="text-[#E5E9F0]">{formatINR(quote.dayHigh, { decimals: 1 })}</div>
              </div>
              <div>
                <div className="text-[#848E9F] font-sans">Low</div>
                <div className="text-[#E5E9F0]">{formatINR(quote.dayLow, { decimals: 1 })}</div>
              </div>
              <div>
                <div className="text-[#848E9F] font-sans">Volume</div>
                <div className="text-[#E5E9F0]">{formatVolume(quote.volume)}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Analysis Toolbar Row */}
      <div className="px-3 py-1.5 border-b border-[#252C3D] bg-[#131722] flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Left: Timeframes & Chart Style */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-0.5 bg-[#0E1116] p-0.5 rounded border border-[#252C3D]">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onChangeTimeframe(tf)}
                className={`px-2 py-1 text-[11px] font-mono font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === tf
                    ? 'bg-[#2962FF] text-white'
                    : 'text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 bg-[#0E1116] p-0.5 rounded border border-[#252C3D]">
            <button
              type="button"
              onClick={() => onChangeChartStyle('candlestick')}
              className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                chartStyle === 'candlestick'
                  ? 'bg-[#1E2433] text-[#E5E9F0]'
                  : 'text-[#848E9F] hover:text-[#E5E9F0]'
              }`}
              title="Candlestick chart"
              aria-label="Candlestick chart"
            >
              <CandlestickChart className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeChartStyle('area')}
              className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                chartStyle === 'area'
                  ? 'bg-[#1E2433] text-[#E5E9F0]'
                  : 'text-[#848E9F] hover:text-[#E5E9F0]'
              }`}
              title="Area chart"
              aria-label="Area chart"
            >
              <LineChart className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Indicators, Compare, Drawing Tools & Quick Alert */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Indicators Dropdown */}
          <div className="relative" ref={indicatorsMenuRef}>
            <button
              type="button"
              onClick={() => setIndicatorsOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                indicatorsOpen
                  ? 'bg-[#1E2433] border-[#2962FF] text-[#E5E9F0]'
                  : 'bg-[#0E1116] border-[#252C3D] text-[#E5E9F0] hover:bg-[#1E2433]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#848E9F]" />
              Indicators
              <span className="font-mono text-[11px] text-[#848E9F]">{activeIndicatorCount}</span>
              <ChevronDown className="w-3 h-3 text-[#848E9F]" />
            </button>

            {indicatorsOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-[#171C28] border border-[#252C3D] rounded-md shadow-xl shadow-black/50 p-2 z-40">
                <div className="text-[11px] font-medium text-[#848E9F] px-2 py-1">Overlays</div>
                {(
                  [
                    ['sma20', 'SMA 20', '#60A5FA'],
                    ['sma50', 'SMA 50', '#F59E0B'],
                    ['sma200', 'SMA 200', '#C084FC'],
                    ['ema12', 'EMA 12', '#34D399'],
                    ['ema26', 'EMA 26', '#FB7185'],
                    ['volume', 'Volume Bars', '#848E9F'],
                  ] as Array<[keyof IndicatorConfig, string, string]>
                ).map(([key, label, swatch]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleIndicator(key)}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs rounded hover:bg-[#1E2433] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-[#E5E9F0]">
                      <span
                        className="w-2.5 h-0.5 rounded-full"
                        style={{ backgroundColor: swatch }}
                      />
                      {label}
                    </span>
                    <span
                      className={`font-mono text-[10px] ${
                        indicators[key] ? 'text-[#089981]' : 'text-[#848E9F]'
                      }`}
                    >
                      {indicators[key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
                <div className="my-1.5 border-t border-[#252C3D]" />
                <div className="text-[11px] font-medium text-[#848E9F] px-2 py-1">Oscillators</div>
                {(
                  [
                    ['rsi', 'RSI (14)', '#A78BFA'],
                    ['macd', 'MACD (12, 26, 9)', '#60A5FA'],
                  ] as Array<[keyof IndicatorConfig, string, string]>
                ).map(([key, label, swatch]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleIndicator(key)}
                    className="w-full flex items-center justify-between px-2 py-1.5 text-xs rounded hover:bg-[#1E2433] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 text-[#E5E9F0]">
                      <span
                        className="w-2.5 h-0.5 rounded-full"
                        style={{ backgroundColor: swatch }}
                      />
                      {label}
                    </span>
                    <span
                      className={`font-mono text-[10px] ${
                        indicators[key] ? 'text-[#089981]' : 'text-[#848E9F]'
                      }`}
                    >
                      {indicators[key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Compare Dropdown */}
          <div className="relative" ref={compareMenuRef}>
            <button
              type="button"
              onClick={() => setCompareOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                compareSymbol
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B]/60 text-[#F59E0B]'
                  : 'bg-[#0E1116] border-[#252C3D] text-[#E5E9F0] hover:bg-[#1E2433]'
              }`}
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {compareSymbol ? `vs ${compareSymbol}` : 'Compare'}
            </button>

            {compareOpen && (
              <div className="absolute right-0 mt-1.5 w-44 max-h-64 overflow-y-auto bg-[#171C28] border border-[#252C3D] rounded-md shadow-xl shadow-black/50 p-1.5 z-40">
                {compareSymbol && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeCompareSymbol(null);
                      setCompareOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-[#F23645] hover:bg-[#1E2433] rounded mb-1 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                    Clear comparison
                  </button>
                )}
                {COMPARE_OPTIONS.filter((o) => o.symbol !== symbol).map((opt) => (
                  <button
                    key={opt.symbol}
                    type="button"
                    onClick={() => {
                      onChangeCompareSymbol(opt.symbol);
                      setCompareOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 text-xs font-mono rounded hover:bg-[#1E2433] transition-colors cursor-pointer ${
                      compareSymbol === opt.symbol ? 'text-[#F59E0B] bg-[#1E2433]' : 'text-[#E5E9F0]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Drawing Tools */}
          {!isComparing && (
            <div className="flex items-center gap-0.5 bg-[#0E1116] p-0.5 rounded border border-[#252C3D]">
              <button
                type="button"
                onClick={() => setDrawingTool('cursor')}
                className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                  drawingTool === 'cursor'
                    ? 'bg-[#1E2433] text-[#E5E9F0]'
                    : 'text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
                title="Pointer / Pan chart"
                aria-label="Pointer tool"
              >
                <MousePointer2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawingTool('trendline')}
                className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                  drawingTool === 'trendline'
                    ? 'bg-[#2962FF] text-white'
                    : 'text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
                title="Draw trendline (click 2 points)"
                aria-label="Trendline tool"
              >
                <TrendingUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawingTool('hline')}
                className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                  drawingTool === 'hline'
                    ? 'bg-[#2962FF] text-white'
                    : 'text-[#848E9F] hover:text-[#E5E9F0]'
                }`}
                title="Draw horizontal line (click price level)"
                aria-label="Horizontal line tool"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              {selectedDrawingId && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteDrawing(selectedDrawingId);
                    setSelectedDrawingId(null);
                  }}
                  className="p-1.5 rounded-sm text-[#F23645] hover:bg-[#1E2433] cursor-pointer"
                  title="Delete selected drawing"
                  aria-label="Delete selected drawing"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {symbolDrawings.length > 0 && !selectedDrawingId && (
                <button
                  type="button"
                  onClick={onClearDrawings}
                  className="px-1.5 py-1 text-[10px] font-mono text-[#848E9F] hover:text-[#F23645] cursor-pointer"
                  title={`Clear all ${symbolDrawings.length} drawings`}
                >
                  Clear ({symbolDrawings.length})
                </button>
              )}
            </div>
          )}

          {/* Quick Alert Popover */}
          <div className="relative" ref={alertMenuRef}>
            <button
              type="button"
              onClick={() => {
                setQuickAlertPrice(quote ? quote.price.toFixed(2) : '');
                setAlertPopoverOpen((v) => !v);
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-[#252C3D] bg-[#0E1116] text-[#E5E9F0] hover:bg-[#1E2433] whitespace-nowrap shrink-0 cursor-pointer"
              title="Set price alert"
            >
              <BellPlus className="w-3.5 h-3.5 text-[#F59E0B]" />
              Alert
            </button>

            {alertPopoverOpen && (
              <div className="absolute right-0 mt-1.5 w-60 bg-[#171C28] border border-[#252C3D] rounded-md shadow-xl shadow-black/50 p-3 z-40">
                <div className="text-xs font-semibold text-[#E5E9F0] mb-2">
                  Price Alert · {symbol}
                </div>
                <input
                  type="number"
                  step="0.05"
                  min="0.05"
                  value={quickAlertPrice}
                  onChange={(e) => setQuickAlertPrice(e.target.value)}
                  placeholder="Target ₹ price"
                  className="w-full bg-[#0E1116] border border-[#252C3D] rounded px-2.5 py-1.5 text-xs font-mono tabular-nums text-[#E5E9F0] focus:outline-none focus:border-[#2962FF] mb-2"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(quickAlertPrice);
                      if (val > 0) {
                        onQuickAlert(val, 'above');
                        setAlertPopoverOpen(false);
                      }
                    }}
                    className="py-1.5 text-xs font-medium bg-[#089981] hover:bg-[#07826E] text-white rounded cursor-pointer"
                  >
                    Above ≥
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(quickAlertPrice);
                      if (val > 0) {
                        onQuickAlert(val, 'below');
                        setAlertPopoverOpen(false);
                      }
                    }}
                    className="py-1.5 text-xs font-medium bg-[#F23645] hover:bg-[#DC2626] text-white rounded cursor-pointer"
                  >
                    Below ≤
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Chart Viewport */}
      <div className="relative flex-1 min-h-[300px] w-full overflow-hidden">
        {/* Top-left floating OHLCV crosshair readout */}
        <div className="pointer-events-none absolute top-2 left-3 z-20 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono tabular-nums">
          {isComparing ? (
            <>
              <span className="text-[#2962FF] font-semibold">{symbol} (%)</span>
              <span className="text-[#F59E0B] font-semibold">{compareSymbol} (%)</span>
            </>
          ) : latestBar ? (
            <>
              <span className="text-[#848E9F]">
                O <span className="text-[#E5E9F0]">{latestBar.open.toFixed(2)}</span>
              </span>
              <span className="text-[#848E9F]">
                H <span className="text-[#E5E9F0]">{latestBar.high.toFixed(2)}</span>
              </span>
              <span className="text-[#848E9F]">
                L <span className="text-[#E5E9F0]">{latestBar.low.toFixed(2)}</span>
              </span>
              <span className="text-[#848E9F]">
                C{' '}
                <span
                  className={
                    latestBar.close >= latestBar.open ? 'text-[#089981]' : 'text-[#F23645]'
                  }
                >
                  {latestBar.close.toFixed(2)}
                </span>
              </span>
              <span className="text-[#848E9F]">
                V <span className="text-[#E5E9F0]">{formatVolume(latestBar.volume)}</span>
              </span>
            </>
          ) : null}

          {drawingTool === 'trendline' && (
            <span className="text-[#38BDF8] font-sans ml-2">
              {pendingPoint ? 'Click second point to finish trendline' : 'Click first point on chart'}
            </span>
          )}
          {drawingTool === 'hline' && (
            <span className="text-[#60A5FA] font-sans ml-2">
              Click price level for horizontal line
            </span>
          )}
        </div>

        <div ref={mainContainerRef} className="w-full h-full" />

        {/* Synchronized SVG Drawing Overlay */}
        {!isComparing && (
          <svg
            width={canvasSize.w}
            height={canvasSize.h}
            onClick={handleOverlayClick}
            onMouseMove={handleOverlayMove}
            className={`absolute inset-0 z-10 ${
              drawingTool === 'cursor' ? 'pointer-events-none' : 'pointer-events-auto cursor-crosshair'
            }`}
          >
            {projectedDrawings.map((d) => {
              const isSelected = selectedDrawingId === d.id;
              return (
                <g
                  key={d.id}
                  className="pointer-events-auto cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (drawingTool === 'cursor') {
                      setSelectedDrawingId(isSelected ? null : d.id);
                    }
                  }}
                >
                  {/* Wider invisible hit line */}
                  <line
                    x1={d.x1}
                    y1={d.y1}
                    x2={d.x2}
                    y2={d.y2}
                    stroke="transparent"
                    strokeWidth={12}
                  />
                  <line
                    x1={d.x1}
                    y1={d.y1}
                    x2={d.x2}
                    y2={d.y2}
                    stroke={isSelected ? '#FFFFFF' : d.color}
                    strokeWidth={isSelected ? 2.5 : 1.75}
                    strokeDasharray={d.kind === 'hline' ? '5 4' : undefined}
                  />
                  {d.kind === 'trendline' && (
                    <>
                      <circle cx={d.x1} cy={d.y1} r={isSelected ? 4 : 3} fill={isSelected ? '#FFFFFF' : d.color} />
                      <circle cx={d.x2} cy={d.y2} r={isSelected ? 4 : 3} fill={isSelected ? '#FFFFFF' : d.color} />
                    </>
                  )}
                </g>
              );
            })}

            {/* Live Rubberband Preview while drawing trendline */}
            {drawingTool === 'trendline' && pendingPixel && cursorCoords && (
              <>
                <line
                  x1={pendingPixel.x}
                  y1={pendingPixel.y}
                  x2={cursorCoords.x}
                  y2={cursorCoords.y}
                  stroke="#38BDF8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
                <circle cx={pendingPixel.x} cy={pendingPixel.y} r={3.5} fill="#38BDF8" />
              </>
            )}
          </svg>
        )}

        {/* Loading State */}
        {loadingHistory && (
          <div className="absolute inset-0 bg-[#131722]/75 z-30 flex items-center justify-center">
            <div className="flex items-center gap-2 text-xs text-[#848E9F] font-mono">
              <RefreshCw className="w-4 h-4 animate-spin text-[#2962FF]" />
              Loading {symbol} {timeframe} chart…
            </div>
          </div>
        )}

        {/* Honest Error State */}
        {!loadingHistory && historyError && (
          <div className="absolute inset-0 bg-[#131722] z-30 flex flex-col items-center justify-center p-6 text-center">
            <p className="text-sm text-[#E5E9F0] font-medium mb-1">
              Unable to load {symbol} chart data
            </p>
            <p className="text-xs text-[#848E9F] max-w-sm mb-4">{historyError}</p>
            <button
              type="button"
              onClick={onRetryHistory}
              className="px-3.5 py-1.5 text-xs font-medium bg-[#2962FF] hover:bg-[#1E53E5] text-white rounded cursor-pointer"
            >
              Retry Chart
            </button>
          </div>
        )}
      </div>

      {/* Synchronized RSI (14) Pane */}
      {indicators.rsi && !isComparing && (
        <div className="border-t border-[#252C3D] h-[110px] shrink-0 relative bg-[#131722]">
          <div className="absolute top-1 left-3 z-10 text-[10px] font-mono text-[#848E9F] pointer-events-none">
            RSI (14){' '}
            {lastRsi !== null && (
              <span
                className={
                  lastRsi >= 70
                    ? 'text-[#F23645]'
                    : lastRsi <= 30
                    ? 'text-[#089981]'
                    : 'text-[#A78BFA]'
                }
              >
                {lastRsi.toFixed(2)}
              </span>
            )}
          </div>
          <div ref={rsiContainerRef} className="w-full h-full" />
        </div>
      )}

      {/* Synchronized MACD (12, 26, 9) Pane */}
      {indicators.macd && !isComparing && (
        <div className="border-t border-[#252C3D] h-[110px] shrink-0 relative bg-[#131722]">
          <div className="absolute top-1 left-3 z-10 text-[10px] font-mono text-[#848E9F] pointer-events-none">
            MACD (12, 26, 9){' '}
            {lastMacd !== null && (
              <span className={lastMacd >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                {lastMacd.toFixed(2)}
              </span>
            )}
          </div>
          <div ref={macdContainerRef} className="w-full h-full" />
        </div>
      )}
    </section>
  );
}
