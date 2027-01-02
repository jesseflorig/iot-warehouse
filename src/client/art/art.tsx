import { LinearActuator } from './linear-actuator.tsx'
import { LimitSwitch } from './limit-switch.tsx'
import { Rocker } from './rocker.tsx'
import { PushButton } from './push-button.tsx'
import { MiniPir } from './mini-pir.tsx'
import { DoorSwitch } from './door-switch.tsx'
import { Solenoid } from './solenoid.tsx'
import { Strike } from './strike.tsx'
import { Stepper } from './stepper.tsx'
import { BH1750 } from './bh1750.tsx'
import { DHT22 } from './dht22.tsx'
import { Dimmer } from './dimmer.tsx'
import { DisplayKitArt } from './display-kit.tsx'
import { Feather } from './feather.tsx'
import { MaxM10S } from './max-m10s.tsx'
import { PoeFeatherWing } from './poe.tsx'
import { RelayModule } from './relay.tsx'
import { Shim } from './shim.tsx'

// Decorative silhouettes only. These are never used for pin assignment.
const shapes: Record<string, string> = {
  home: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  catalog: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 4l9 5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5v.25',
  plus: 'M12 5v14M5 12h14',
  search: 'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  file: 'M5 2h9l5 5v15H5zM13 2v6h6m-10 5h6m-6 4h4',
  tag: 'M3 3h9l10 10-9 9L3 12z M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  archive: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  chevron: 'M9 6l6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  chip: 'M5 5h14v14H5zM8 2v3m4-3v3m4-3v3M8 19v3m4-3v3m4-3v3M2 8h3m-3 4h3m-3 4h3M19 8h3m-3 4h3m-3 4h3',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  close: 'M5 5l14 14M5 19 19 5',
  photo: 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M15 8h1',
  edit: 'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3',
  server: 'M3 4h18v6H3zM3 14h18v6H3zM6 7h1m-1 10h1',
}
export function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[name]} />
    </svg>
  )
}
function LedStrip({ red = false }: { red?: boolean }) {
  return (
    <svg
      className="art"
      role="img"
      aria-label={red ? 'Red LED strip segment' : 'SunWave tunable white LED strip segment'}
      viewBox="-222 -130 444 260"
    >
      <g transform="rotate(-16)">
        <rect x="-198" y="-40" width="396" height="80" rx="2" fill="#efeee7" stroke="#c8c8bf" />
        {(red ? [-190, 190] : [-190, 0, 190]).map((x) => (
          <g key={x}>
            {(red ? [-19, 19] : [-24, 0, 24]).map((y) => (
              <rect key={y} x={x - 7} y={y - 8} width="14" height="16" rx="2" fill="#d99b62" />
            ))}
          </g>
        ))}
        {!red && <path d="M0 -40V40" stroke="#705b4b" strokeDasharray="4 3" />}
        {Array.from({ length: red ? 12 : 8 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${red ? i * 31 - 170.5 : (i % 4) * 46 + (i < 4 ? -164 : 26)} 0)`}
          >
            <rect x="-12" y="-15" width="24" height="30" rx="3" fill="#fff" stroke="#c2c1bb" />
            <rect
              x="-9"
              y="-12"
              width="18"
              height="24"
              rx="4"
              fill={red ? '#e3413b' : i % 2 ? '#ffe787' : '#f3ac43'}
            />
            {(red ? i % 3 === 1 : i % 2 === 1) && (
              <g transform={`translate(0 ${i % 2 ? 26 : -26})`}>
                <rect x="-10" y="-5" width="20" height="10" fill="#a8adb5" />
                <rect x="-6" y="-5" width="12" height="10" fill="#28292d" />
              </g>
            )}
          </g>
        ))}
      </g>
    </svg>
  )
}

export function Art({ id }: { id: string }) {
  if (id === 'bh1750') return <BH1750 />
  if (id === 'dht') return <DHT22 />
  if (id === 'feather') return <Feather />
  if (id === 'shim') return <Shim />
  if (id === 'poe') return <PoeFeatherWing />
  if (id === 'relay') return <RelayModule />
  if (id === 'gps') return <MaxM10S />
  if (id === 'sunwave') return <LedStrip />
  if (id === 'yuji-red') return <LedStrip red />
  if (id === 'gdey029t94-ft01' || id === 'stm32-t01' || id === 'despi-f01')
    return <DisplayKitArt id={id} />
  if (id === 'ss-5gl') return <LimitSwitch />
  if (id === 'r5gblkblkhf0') return <Rocker />
  if (id === 'ap19f-10-s-2') return <PushButton />
  if (id === 'b0d4yxsnqj') return <LinearActuator />
  if (id === 'b0757jn66g') return <MiniPir generic />
  if (id === 'b07gjdjv63' || id === 'b0ccf52dvj') return <MiniPir compact />
  if (id === 'b0csd2k25b') return <MiniPir />
  if (id === 'b08lc4wl24') return <DoorSwitch />
  if (id === 'adafruit-5065') return <Solenoid />
  if (id === 'sd-995a-d3q') return <Strike />
  if (id === '17hs19-2004s1') return <Stepper />
  if (id === 'dimmer') return <Dimmer />
  return (
    <div className="placeholder">
      <Icon name="chip" />
    </div>
  )
}
