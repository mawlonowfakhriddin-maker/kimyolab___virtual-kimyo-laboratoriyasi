import { Activity, RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface TemperatureDataPoint {
  timeLabel: string;
  elapsedSec: number;
  targetTemp: number;
  effectiveTemp: number;
}

interface TemperatureTimeChartProps {
  data: TemperatureDataPoint[];
  currentEffectiveTemp: number;
  currentTargetTemp: number;
  hasNitrogen: boolean;
  onClearHistory: () => void;
}

interface CustomTooltipPayloadItem {
  dataKey?: string;
  value?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: CustomTooltipPayloadItem[];
}

function ChartTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const effectiveEntry = payload.find((p) => p.dataKey === 'effectiveTemp');
  const targetEntry = payload.find((p) => p.dataKey === 'targetTemp');
  const effectiveVal = typeof effectiveEntry?.value === 'number' ? effectiveEntry.value : null;
  const targetVal = typeof targetEntry?.value === 'number' ? targetEntry.value : null;

  return (
    <div className="bg-white/95 border border-slate-200 rounded-lg px-3 py-2 shadow-sm text-xs space-y-1">
      <div className="font-mono font-semibold text-slate-800">Vaqt: {label}</div>
      {effectiveVal !== null && (
        <div className="flex items-center justify-between gap-3 text-sky-800">
          <span>Modda harorati:</span>
          <span className="font-mono font-semibold tabular-nums">
            {effectiveVal.toFixed(1)} °C ({Math.max(0, Math.round(effectiveVal + 273))} K)
          </span>
        </div>
      )}
      {targetVal !== null && (
        <div className="flex items-center justify-between gap-3 text-slate-600">
          <span>Gorelka / muhit:</span>
          <span className="font-mono font-medium tabular-nums">
            {targetVal.toFixed(1)} °C
          </span>
        </div>
      )}
    </div>
  );
}

export function TemperatureTimeChart({
  data,
  currentEffectiveTemp,
  currentTargetTemp,
  hasNitrogen,
  onClearHistory,
}: TemperatureTimeChartProps) {
  const temps = data.flatMap((d) => [d.effectiveTemp, d.targetTemp]);
  const minRecorded = temps.length > 0 ? Math.min(...temps) : currentEffectiveTemp;
  const maxRecorded = temps.length > 0 ? Math.max(...temps) : currentEffectiveTemp;

  // Give generous Y-axis breathing room while locking comfortably around active readings
  const yMin = Math.max(-280, Math.floor((minRecorded - 25) / 10) * 10);
  const yMax = Math.min(2050, Math.ceil((maxRecorded + 25) / 10) * 10);

  return (
    <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Activity className="w-4 h-4 text-sky-700" />
            <span>Harorat va vaqt grafigi (real vaqt rejimi)</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Qizdirish, sovutish va ekzotermik/endotermik reaksiyalar natijasidagi harorat dinamikasi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1 text-slate-700">
            <span>
              Min: <strong className="text-sky-800">{minRecorded.toFixed(0)} °C</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Joriy: <strong className="text-slate-900">{currentEffectiveTemp.toFixed(1)} °C</strong>
            </span>
            <span className="text-slate-300">|</span>
            <span>
              Maks: <strong className="text-orange-700">{maxRecorded.toFixed(0)} °C</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            Grafikni yangilash
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-sky-600 inline-block rounded" />
          Modda / reaksiya harorati ({currentEffectiveTemp.toFixed(1)} °C)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-slate-400 inline-block" />
          Gorelka / muhit ({currentTargetTemp.toFixed(0)} °C)
        </span>
        {hasNitrogen && (
          <span className="inline-flex items-center gap-1.5 text-sky-700">
            <span className="w-2 h-2 rounded-full bg-sky-500 inline-block" />
            N₂ qaynash: −195.8 °C
          </span>
        )}
      </div>

      <div className="w-full h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0284C7" stopOpacity={0.26} />
                <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis
              dataKey="timeLabel"
              tick={{ fontSize: 11, fill: '#64748B' }}
              tickLine={false}
              axisLine={{ stroke: '#CBD5E1' }}
              minTickGap={22}
            />
            <YAxis
              domain={[yMin, yMax]}
              tick={{ fontSize: 11, fill: '#64748B' }}
              tickLine={false}
              axisLine={{ stroke: '#CBD5E1' }}
              width={52}
              tickFormatter={(val: number) => `${val}°`}
            />
            <Tooltip content={<ChartTooltip />} />
            <ReferenceLine
              y={0}
              stroke="#38BDF8"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
            />
            <ReferenceLine
              y={100}
              stroke="#F59E0B"
              strokeDasharray="4 4"
              strokeOpacity={0.7}
            />
            {hasNitrogen && (
              <ReferenceLine
                y={-196}
                stroke="#0284C7"
                strokeDasharray="3 3"
                strokeOpacity={0.75}
              />
            )}
            <Area
              type="monotone"
              dataKey="targetTemp"
              stroke="#94A3B8"
              strokeWidth={1.6}
              strokeDasharray="5 4"
              fill="none"
              isAnimationActive={false}
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="effectiveTemp"
              stroke="#0284C7"
              strokeWidth={2.4}
              fill="url(#tempAreaGrad)"
              isAnimationActive={false}
              dot={false}
              activeDot={{ r: 4, fill: '#0284C7', stroke: '#FFFFFF', strokeWidth: 1.5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
