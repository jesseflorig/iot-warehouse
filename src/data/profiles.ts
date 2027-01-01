import { attachment, type Product } from '../shared/model.ts'
import type { Spec, Key } from '../shared/technical.ts'

const reviewed = '2026-12-31'
export function populate(p: Product, legacyV3 = false) {
  if (p.technical !== undefined || !p.versions.includes('1')) return p
  const specs: Spec[] = []
  let notes = ''
  let source = p.attachments.find((a) => !a.scope || a.scope === '1')
  function use(url: string, title: string) {
    source = p.attachments.find((a) => a.url === url && (!a.scope || a.scope === '1'))
    if (!source) {
      source = attachment('', url, title)
      p.attachments.push(source)
    }
  }
  function add(location: string, key: Key, value: string | number, extra: Partial<Spec> = {}) {
    specs.push({ key, value, source: source?.id, location, ...extra })
  }
  function verified(location: string, key: Key, value: string | number, extra: Partial<Spec> = {}) {
    add(location, key, value, { reviewed, ...extra })
  }
  switch (p.id) {
    case 'b0d4yxsnqj':
      source = p.attachments.find((a) => a.url.includes('u-buy.com.au'))
      add('Product title', 'Supply voltage', 12)
      add('Product title', 'Capability', 'Linear actuation')
      add('Product title', 'Custom number', 900, { label: 'Nominal stroke', unit: 'mm' })
      add('Product title', 'Custom number', 2000, { label: 'Advertised force', unit: 'N' })
      add('Product title', 'Custom number', 0.3, { label: 'Advertised speed', unit: 'in/s' })
      add('Product title', 'Protection rating', 'IP65')
      notes =
        'The reseller lists both 36 inches and 900 mm for the stroke. Confirm actual travel and mounting dimensions before designing around it. KM Lineartech appears in the reseller URL only. Current draw, stall current and duty cycle are unconfirmed.'
      break
    case 'b0757jn66g':
      add('User identification · listing unverified', 'Sensing', 'Passive infrared motion')
      notes =
        'ASIN B0757JN66G. Generic illustration. Confirm the board model, supply range, output level and pin order before wiring.'
      break
    case 'b07gjdjv63':
      source = p.attachments.find((a) => a.url.includes('tiendamia.cr'))
      add('Especificaciones', 'Sensing', 'Retriggerable passive infrared motion')
      add('Especificaciones', 'Supply voltage', 2.7, { upper: 12 })
      add('Especificaciones', 'Custom number', 2, { label: 'Trigger delay', unit: 's' })
      add('Especificaciones', 'Custom number', 2, { label: 'Blocking time', unit: 's' })
      add('Especificaciones', 'Custom number', 3, {
        label: 'Approximate detection range',
        upper: 5,
        unit: 'm',
      })
      add('Especificaciones', 'Custom number', 100, { label: 'Maximum cone angle', unit: '°' })
      add('Especificaciones', 'Length', 10)
      add('Especificaciones', 'Width', 8)
      notes =
        'Dimensions refer to the PCB. Specifications are from reseller listings for ASIN B07GJDJV63. Confirm pin order and output voltage on the actual board.'
      break
    case 'ss-5gl':
      verified('Product Attributes', 'Connector', 'Solder lugs')
      verified('Product Attributes', 'Protection rating', 'IP40')
      verified('Product Attributes', 'Operating temperature', -25, { upper: 85 })
      verified('Product Attributes', 'Custom text', '5 A at 125 V AC', {
        label: 'AC contact rating',
      })
      source = p.attachments.find((a) => a.url.endsWith('B032-E1.pdf'))
      verified('p. 2 · Hinge lever', 'Switching', 'Momentary SPDT')
      verified('p. 3 · Terminals', 'Pin mapping', 'Changeover contacts', {
        pins: ['COM', 'NO', 'NC'],
      })
      verified('p. 5 · Hinge lever', 'Mounting pitch', 9.5)
      verified('p. 5 · Hinge lever', 'Length', 19.8)
      verified('p. 5 · Hinge lever', 'Custom number', 0.49, {
        label: 'Maximum operating force',
        unit: 'N',
      })
      verified('p. 5 · Hinge lever', 'Custom number', 0.06, {
        label: 'Minimum release force',
        unit: 'N',
      })
      notes =
        'The AC rating describes the contacts. Check the minimum applicable load in the SS series datasheet before using this switch with a low-current GPIO input.'
      break
    case 'r5gblkblkhf0':
      verified('Product Attributes', 'Connector', '6.3 mm quick-connect tabs')
      verified('Product Attributes', 'Custom text', '15 A at 125 V AC', {
        label: 'AC contact rating',
      })
      verified('Product Attributes', 'Custom number', 30, {
        label: 'Panel cutout length',
        unit: 'mm',
      })
      verified('Product Attributes', 'Custom number', 22.2, {
        label: 'Panel cutout width',
        unit: 'mm',
      })
      verified('Product Attributes', 'Operating temperature', -20, { upper: 55 })
      verified('Product Attributes', 'Custom number', 30000, {
        label: 'Mechanical life',
        unit: 'cycles',
      })
      verified('Product Attributes', 'Custom number', 10000, {
        label: 'Electrical life',
        unit: 'cycles',
      })
      source = p.attachments.find((a) => a.url.endsWith('/R5.pdf'))
      verified('p. 2 · DPDT circuit G', 'Switching', 'DPDT · (ON)–OFF–(ON)')
      notes =
        'Both directions are momentary. The listed AC rating does not establish a DC load rating.'
      break
    case 'ap19f-10-s-2':
      verified('Product description', 'Switching', 'Momentary SPST · normally open')
      verified('Product variants', 'Connector', 'Two binding posts')
      verified('Hole Size', 'Custom number', 19, { label: 'Panel cutout diameter', unit: 'mm' })
      verified('Hole Size', 'Custom number', 1, { upper: 10, label: 'Panel thickness', unit: 'mm' })
      verified('Durability', 'Protection rating', 'IP65')
      verified('Durability', 'Operating temperature', -20, { upper: 55 })
      verified('Durability', 'Custom number', 1000000, { label: 'Mechanical life', unit: 'cycles' })
      verified('Durability', 'Custom number', 200000, { label: 'Electrical life', unit: 'cycles' })
      verified('Product title', 'Custom text', '5 A / 250 V', { label: 'Listed contact rating' })
      notes =
        'Flat-head binding-post variant, sold in pairs. The contact rating is not a supply requirement. The listing does not specify a separate DC load rating.'
      break
    case 'b08lc4wl24':
      source = p.attachments.find((a) => a.url.includes('ubuy.co.in'))
      add('Product details', 'Custom text', 'Jiuxuerim', { label: 'Listed brand' })
      add('Product description', 'Sensing', 'Door position via mechanical plunger')
      add('Product description', 'Switching', 'Push to break (seller description)')
      add('Terminal', 'Connector', 'Screw terminals')
      add('Product title', 'Custom text', '1 A at 250 V (unverified)', {
        label: 'Listed contact rating',
      })
      notes =
        'Amazon ASIN B08LC4WL24. Manufacturer and part number unknown. The reseller lists normally open contacts but describes push-to-break operation. Check continuity with the switch disconnected, first released and then pressed. No manufacturer datasheet found. Do not use the listing as a mains or DC load rating.'
      break
    case 'adafruit-5065':
      verified('Product title', 'Connector', '2-pin JST')
      verified('Description', 'Switching', 'Normally locked · power to release')
      verified('Description', 'Required', 'Solenoid driver with flyback protection')
      source = p.attachments.find((a) => a.url.endsWith('5065_C16212.pdf'))
      verified('p. 1 §4-1', 'Supply voltage', 12)
      verified('p. 1 §4-3', 'Power', 5)
      verified('p. 1 §4-4', 'Custom number', 28, {
        label: 'Coil resistance at 20 °C (±10%)',
        unit: 'Ω',
      })
      verified('p. 1 §4-5', 'Custom number', 25, { label: 'Duty cycle', unit: '%' })
      verified('p. 1 §4-6', 'Custom number', 25, { label: 'Maximum continuous on-time', unit: 's' })
      verified('p. 1 §5-8', 'Operating temperature', -5, { upper: 55 })
      add('p. 1 §4-2', 'Custom number', 430, {
        label: 'Rated current at 12 V DC, 20 °C',
        unit: 'mA',
      })
      notes =
        'Adafruit lists approximately 350 mA at 12 V. The linked datasheet specifies 430 mA at 12 V and 20 °C. Confirm current on the actual lock before sizing the driver. Observe both the 25% duty cycle and the 25-second limit per activation.'
      break
    case 'sd-995a-d3q':
      verified('Specifications', 'Supply voltage', 12, { upper: 24 })
      verified('Specifications', 'Voltage options', 'AC or DC')
      verified('Specifications', 'Custom number', 500, { label: 'Current at 12 V DC', unit: 'mA' })
      verified('Specifications', 'Custom number', 1000, { label: 'Current at 24 V DC', unit: 'mA' })
      verified('Specifications', 'Protection rating', 'IP42')
      verified('Specifications', 'Operating temperature', -10, { upper: 45 })
      verified('Specifications', 'Switching', 'Fail-secure · power to release')
      verified('Specifications', 'Custom text', '89 × 35 × 3 mm', { label: 'Faceplate' })
      verified('Specifications', 'Custom number', 15, { label: 'Strike depth', unit: 'mm' })
      verified('Specifications', 'Custom number', 41, { label: 'Keeper width', unit: 'mm' })
      source = p.attachments.find((a) => a.url.includes('MI_SD-995A-D3Q'))
      verified('Installation, step 7', 'Pin mapping', 'Two leads · non-polarized')
      verified(
        'Installation note',
        'Custom text',
        'Intermittent only · less than 20 seconds per activation',
        { label: 'Duty cycle' },
      )
      notes =
        'Keep each activation under 20 seconds. The published current values apply to DC operation.'
      break
    case '17hs19-2004s1':
      verified('Electrical Specification', 'Rated phase current', 2000)
      verified('Electrical Specification', 'Phase resistance', 1.6)
      verified('Electrical Specification', 'Phase inductance', 3)
      verified('Electrical Specification', 'Step angle', 1.8)
      verified('Electrical Specification', 'Holding torque', 59)
      verified('Physical Specification', 'Length', 48)
      verified('Physical Specification', 'Width', 42)
      verified('Physical Specification', 'Height', 42)
      verified('Physical Specification', 'Shaft diameter', 5)
      verified('Physical Specification', 'Shaft length', 24)
      verified('Physical Specification', 'Cable length', 1000)
      verified('Physical Specification', 'Mass', 390)
      verified('Product description', 'Connector', '4-pin Harwin female · 2.54 mm pitch')
      verified('Connection', 'Pin mapping', 'Bipolar windings', {
        pins: ['A+ black', 'A− green', 'B+ red', 'B− blue'],
      })
      add('Electrical Specification', 'Required', 'Current-regulated bipolar stepper driver')
      notes =
        'Inductance tolerance is ±20% at 1 kHz. The shaft flat is 15 mm long. The similar 17HE19-2004S uses a different wiring sequence.'
      break
    case 'feather':
      verified('Power pins', 'Regulator output', 3.3)
      verified('Power pins', 'Peak output current', 500)
      verified('Microcontroller and Flash', 'Processing', 'RP2040')
      verified('Power pins', 'Capability', 'USB LiPo charging')
      verified('Power pins', 'Connector', '2-pin JST PH')
      verified('Pinouts', 'SPI', 'SPI0', {
        pins: ['SCK GP18', 'MOSI GP19', 'MISO GP20'],
        shared: true,
      })
      verified('Pinouts', 'I²C', 'I²C1 · STEMMA QT', { pins: ['SDA GP2', 'SCL GP3'], shared: true })
      if (legacyV3) break
      verified('Digital pins', 'Pin mapping', 'Feather digital header', {
        pins: [
          'D4 GP6',
          'D5 GP7',
          'D6 GP8',
          'D9 GP9',
          'D10 GP10',
          'D11 GP11',
          'D12 GP12',
          'D13 GP13',
          'D24 GP24',
          'D25 GP25',
        ],
      })
      verified('Analog pins', 'Pin mapping', 'Analog header', {
        pins: ['A0 GP26', 'A1 GP27', 'A2 GP28', 'A3 GP29'],
      })
      verified('Pinouts', 'UART', 'UART0', { pins: ['TX GP0', 'RX GP1'] })
      verified('Power pins', 'Pin mapping', 'USB rail, regulated output and ground', {
        pins: ['USB', '3V', 'GND'],
      })
      notes =
        'Vanlab Feather RP2040 uses SPI0 with D10 (GP10) as W5500 chip select and polls for Ethernet events. The regulator rating is a peak limit. Available current depends on board and peripheral loads.'
      break
    case 'shim':
      verified('Features', 'Processing', 'Dual-core RP2040')
      verified('Features', 'Flash', 4)
      verified('Arduino example', 'Pin mapping', 'PoE Ethernet chip select', { pins: ['D10'] })
      use(
        'https://github.com/earlephilhower/arduino-pico/blob/master/variants/silicognition_rp2040_shim/pins_arduino.h',
        'Arduino-Pico pin definitions',
      )
      verified('SPI0', 'SPI', 'SPI1 peripheral', {
        pins: ['SCK GP10', 'MOSI GP11', 'MISO GP12', 'SS GP21'],
        shared: true,
      })
      verified('Wire', 'I²C', 'I²C0', { pins: ['SDA GP16', 'SCL GP17'], shared: true })
      verified('Serial', 'UART', 'Serial1', { pins: ['TX GP0', 'RX GP1'] })
      verified('Board aliases', 'Pin mapping', 'Analog inputs', {
        pins: ['A0 GP29', 'A1 GP28', 'A2 GP27', 'A3 GP26'],
      })
      if (!legacyV3)
        verified('Board aliases · D4–D25', 'Pin mapping', 'Feather digital header', {
          reviewed: '2027-01-01',
          pins: [
            'D4 GP6',
            'D5 GP18',
            'D6 GP19',
            'D9 GP20',
            'D10 GP21',
            'D11 GP15',
            'D12 GP14',
            'D13 GP22',
            'D24 GP24',
            'D25 GP25',
          ],
        })
      notes = 'Feather labels and raw GPIO numbers differ. D10 maps to GP21.'
      break
    case 'poe':
      use('https://silicognition.com/Products/poe-featherwing/', 'Silicognition product details')
      verified('Features', 'Output power', 4)
      verified('Features', 'Networking', 'Isolated Power over Ethernet')
      if (legacyV3) {
        verified('Pinout', 'SPI', 'W5500 Ethernet', {
          pins: ['SCK', 'MOSI', 'MISO', 'D10 (CS)'],
          shared: true,
        })
        verified('SJIRQ', 'GPIO', 'Interrupt jumper', { pins: ['D12'], optional: true })
        add('Feather compatibility', 'Required', 'Feather-compatible host')
        break
      }
      verified('Pinout', 'SPI', 'W5500 Ethernet', {
        pins: ['SCK', 'MOSI', 'MISO'],
        shared: true,
      })
      verified('SJCS', 'GPIO', 'W5500 chip select · SJCS closed by default', {
        pins: ['D10'],
        shared: false,
      })
      verified('SJIRQ', 'GPIO', 'W5500 interrupt · SJIRQ open by default', {
        pins: ['D12'],
        optional: true,
        shared: false,
      })
      verified('Pinout', 'I²C', '24AA02E48 MAC EEPROM', {
        pins: ['SDA', 'SCL'],
        shared: true,
      })
      verified('Pinout · USB', 'Custom number', 5, {
        label: 'Nominal PoE output to USB pin',
        unit: 'V',
      })
      verified('Pinout · 3V', 'Supply voltage', 3.3)
      verified('Pinout', 'Pin mapping', 'Power to host, logic supply from host and ground', {
        pins: ['USB 5 V out', '3V 3.3 V in', 'GND'],
      })
      verified('Pinout', 'Required', 'Feather-compatible host with a 3.3 V regulator')
      use(
        'https://github.com/xorbit/PoE-FeatherWing-demos/blob/master/Arduino-WebClientRepeating/Arduino-WebClientRepeating.ino',
        'Silicognition Arduino Ethernet example',
      )
      verified('I2C_ADDRESS', 'I²C address', '0x50')
      notes =
        'The MAC EEPROM occupies 0x50 even when firmware does not read it. With factory jumpers, reserve D10 for chip select and poll without using D12. The 4 W output includes the host load. Wing current draw and remaining capacity are unknown.'
      break
    case 'bh1750':
      add('p. 1', 'Sensing', 'Ambient illuminance in lux')
      add('p. 3', 'I²C', 'Ambient light readings', { pins: ['SDA', 'SCL'], shared: true })
      add('p. 3', 'I²C address', '0x23 or 0x5C via ADDR')
      notes =
        'The linked guide covers a Handson module. Confirm the HiLetgo board regulator and pull-ups before assigning voltage limits.'
      break
    case 'dht':
      verified('p. 2', 'Supply voltage', 3.3, { upper: 6 })
      verified('p. 2', 'Temperature range', -40, { upper: 80 })
      verified('p. 2', 'Humidity range', 0, { upper: 100 })
      verified('p. 2', 'Digital bus', 'DHT single-wire protocol', { pins: ['DATA'] })
      break
    case 'relay':
      add('p. 4', 'Voltage options', '3 / 3.3 V')
      add('p. 4', 'GPIO', 'Active high', { pins: ['IN'] })
      add('p. 4', 'Connector', 'COM, NO, NC')
      add('p. 2', 'Switching', 'Single-channel relay switching')
      break
    case 'gps':
      verified('p. 4', 'Positioning', 'Concurrent GPS, GLONASS, Galileo and BeiDou')
      verified('p. 9', 'UART', 'Serial data', { pins: ['2 TXD', '3 RXD'] })
      verified('p. 9', 'I²C', 'Host interface', { pins: ['16 SDA', '17 SCL'], shared: true })
      verified('p. 9', 'Pin mapping', 'Antenna input', { pins: ['11 RF_IN'] })
      add('p. 9', 'Required', 'GNSS antenna')
      break
    case 'dimmer':
      add('Specifications', 'Supply voltage', 5, { upper: 30 })
      add('Specifications', 'Length', 33)
      add('Specifications', 'Width', 16)
      add('Specifications', 'Height', 10)
      add('Pin configuration', 'PWM', 'Up to 20 kHz', { pins: ['PWM/CTRL'] })
      add('Description', 'Switching', 'DC load switching and dimming')
      notes =
        'Ratings come from a third-party module reference. Confirm the exact board before sizing a load.'
      break
    case 'sunwave':
      verified('Parameters', 'Color temperature', 2700, { upper: 6500 })
      verified('Parameters', 'Lighting', 'Tunable white · typical CRI 98')
      source = p.attachments.find((a) => a.url.includes('F3230011'))
      if (source) {
        verified('p. 1', 'Supply voltage', 24)
        verified('p. 1', 'LED density', 120)
        verified('p. 1', 'Length', 5000)
        verified('p. 1', 'Width', 10)
        verified('p. 11', 'Power per meter', 14.4)
        notes = 'Cut every four LEDs.'
      }
      break
    case 'yuji-red':
      verified('Parameters', 'Supply voltage', 24)
      verified('Parameters', 'Power per meter', 14)
      verified('Parameters', 'Length', 5000)
      verified('Parameters', 'Width', 10)
      verified('Parameters', 'Peak wavelength', 630)
      verified('Parameters', 'LED density', 120)
      notes = 'Cut every 100 mm (12 LEDs).'
      break
    case 'gdey029t94-ft01':
      verified('Parameters', 'Length', 79)
      verified('Parameters', 'Width', 36.7)
      verified('Parameters', 'Height', 2.15)
      verified('Parameters', 'Touch current', 4.32)
      verified('Parameters', 'Touch standby current', 0.055)
      verified('Parameters', 'Front light current limit', 60)
      verified('Parameters', 'Resolution', '296 × 128')
      verified('Parameters', 'Full refresh', 2000)
      verified('Parameters', 'Partial refresh', 300)
      verified('Parameters', 'Operating temperature', 0, { upper: 50 })
      verified('Parameters', 'Touch supply', 2.8, { upper: 3.6 })
      verified('Parameters', 'Front light supply', 2.8, { upper: 3.3 })
      verified('Parameters', 'SPI', 'SSD1680Z8 display')
      verified(
        'Parameters',
        'Connector',
        '24-pin display FPC, separate 6-pin touch and light cables',
      )
      verified('Parameters', 'Touch', 'FT6336U capacitive touch')
      add('Display interface', 'Required', 'Display adapter or equivalent boost circuit', {
        target: 'stm32-t01',
      })
      add('Front light', 'Optional', 'Front-light driver', { target: 'despi-f01' })
      notes =
        'The 60 mA limit applies to the front light only. Board links are kit pairings, not verified wiring.'
      break
    case 'stm32-t01':
      verified('Basic parameters', 'Supply voltage', 3.3)
      verified('Basic parameters', 'Length', 53)
      verified('Basic parameters', 'Width', 51)
      verified('Basic parameters', 'Operating temperature', -20, { upper: 70 })
      verified('Basic parameters', 'SPI', 'Display interface')
      verified('Basic parameters', 'Connector', '24-pin and 6-pin FPC · 0.5 mm pitch')
      verified('Basic function', 'Capability', 'Display boost circuit')
      verified('Product title', 'Lifecycle', 'End of life')
      break
    case 'despi-f01':
      verified('Parameters', 'Voltage options', '3.3 / 9 / 12 / 21 V')
      verified('Parameters', 'Length', 39)
      verified('Parameters', 'Width', 20)
      verified('Parameters', 'Operating temperature', -20, { upper: 70 })
      verified('Introduction', 'Connector', '6-pin FPC')
      verified('Parameters', 'Lighting', 'E-paper front lighting')
      break
    default:
      return p
  }
  p.technical = [{ version: '1', notes, specs }]
  return p
}
