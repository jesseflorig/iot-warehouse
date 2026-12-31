import { populate } from './profiles.ts'
import { attachment, blank, categories } from '../shared/model.ts'

// Local snapshot of iot-planner/src/data. Both boards also appear in vanlab-iot/devices.
const parts: [string, string, string, number, string, string, string][] = [
  [
    'feather',
    'Feather RP2040',
    'Adafruit',
    0,
    'RP2040',
    'Adafruit’s Feather RP2040 pairs a dual-core Raspberry Pi RP2040 with USB-C and onboard LiPo charging. A STEMMA QT connector lets you plug in compatible I²C sensors without soldering.',
    'https://learn.adafruit.com/adafruit-feather-rp2040-pico/pinouts',
  ],
  [
    'bh1750',
    'Ambient Light Sensor',
    'HiLetgo',
    15,
    'I²C, Lux',
    'The GY-302 measures ambient light in lux using a BH1750 digital sensor. A selectable I²C address lets two modules share the same bus.',
    'https://www.handsontec.com/dataspecs/sensor/BH1750%20Light%20Sensor.pdf',
  ],
  [
    'poe',
    'PoE Ethernet Expansion Board',
    'Silicognition',
    14,
    'PoE, Ethernet, W5500, FeatherWing',
    'The PoE-FeatherWing delivers Ethernet connectivity and isolated power to a Feather board over a single network cable. It includes a W5500 Ethernet controller and a factory-assigned MAC address.',
    'https://www.crowdsupply.com/silicognition/poe-featherwing',
  ],
  [
    'dht',
    'Temperature and Humidity Sensor',
    '',
    16,
    'Temperature, Humidity',
    'The DHT22 combines a capacitive humidity sensor and a temperature sensor in one package. It sends calibrated relative humidity and temperature readings over a single data line.',
    'https://files.seeedstudio.com/wiki/Grove-Temperature-Humidity-Sensor-DHT11/DHT22.pdf',
  ],
  [
    'shim',
    'RP2040 Shim',
    'Silicognition',
    0,
    'RP2040',
    'The RP2040 Shim is a dual-core controller designed to sit on top of a PoE-FeatherWing stack. It includes 4 MB of flash, an upward-facing USB port and CircuitPython with W5500 Ethernet drivers preinstalled.',
    'https://www.silicognition.com/Products/rp2040-shim/',
  ],
  [
    'relay',
    'Relay Module',
    'Teletan',
    17,
    'Relay',
    'This single-channel relay module uses an optocoupler to receive a 3.3 V control signal. Screw terminals provide common, normally open and normally closed contacts.',
    'https://manuals.plus/asin/B07XGZSYJV.pdf',
  ],
  [
    'gps',
    'GNSS Receiver',
    'u-blox',
    18,
    'GNSS',
    'The compact, low-power MAX-M10S receiver tracks GPS, Galileo, GLONASS and BeiDou satellites concurrently. It provides position data over UART or I²C.',
    'https://content.u-blox.com/sites/default/files/MAX-M10S_DataSheet_UBX-20035208.pdf',
  ],
  [
    'dimmer',
    'MOSFET PWM Dimmer',
    'Teletan',
    6,
    'PWM, MOSFET',
    'This MOSFET module switches 5–30 V DC loads using a logic signal. Its PWM input supports variable control of LED brightness or DC motor speed.',
    'https://docs.cirkitdesigner.com/component/2b3ec314-7d5a-4de4-bd3f-5ef7892bf939/mosfet-trigger-switch-pwm-5-30v-15a-30a-max',
  ],
  [
    'sunwave',
    'CRI 98 Tunable White LED Strip',
    'YUJILEDS',
    6,
    'LED strip, tunable white, CCT, 2700K, 6500K, 24V',
    'The 24 V DC SunWave strip blends warm and cool white LEDs to adjust color temperature from 2700 K to 6500 K with a typical CRI of 98. The 10 mm strip has 120 LEDs/m, draws 14.4 W/m and comes on a 5 m reel. Cut every 4 LEDs.',
    'https://store.yujiintl.com/products/sunwave-cri-98-tunable-white-led-flexible-strip-2700k-6500k',
  ],
  [
    'yuji-red',
    'Red LED Flexible Strip',
    'YUJILEDS',
    6,
    'LED strip, red, 630nm, 24V, 2835',
    'This 24 V DC flexible strip uses 2835 LEDs to produce saturated red light with a 630 nm peak and a dominant wavelength of 619–625 nm. It delivers 950 lm/m at 14 W/m. The 10 mm strip comes on a 5 m reel with 120 LEDs/m and cut points every 100 mm (12 LEDs).',
    'https://store.yujiintl.com/products/yujileds-red-led-flexible-strip',
  ],
]
function displayPart(
  model: string,
  name: string,
  category: string,
  tags: string,
  description: string,
  product: number,
  spec: number,
  schematic?: number,
) {
  const document = (number: number, title: string) =>
    attachment('', `https://www.good-display.com/companyfile/${number}.html`, title)
  return {
    ...blank(),
    id: model.toLowerCase(),
    model,
    maker: 'Good Display',
    name,
    category,
    tags: 'e-paper, ' + tags,
    description,
    attachments: [
      attachment('', `https://www.good-display.com/product/${product}.html`, 'Product reference'),
      document(spec, model + ' specification'),
      ...(schematic ? [document(schematic, model + ' schematic')] : []),
    ],
  }
}
const models: Record<string, string> = {
  feather: 'Feather RP2040',
  bh1750: 'GY-302 BH1750',
  poe: 'PoE-FeatherWing',
  dht: 'DHT22',
  shim: 'RP2040 Shim',
  gps: 'MAX-M10S-00B-01',
  sunwave: 'SunWave',
  'yuji-red': 'YJ-SX-RB-2835-24V-01R',
}

export function seed() {
  const catalog = parts.map(([id, name, maker, index, tags, description, url], i) => ({
    ...blank(),
    id,
    name,
    maker,
    model: models[id] ?? '',
    category: categories[index],
    tags,
    description,
    stamp: parts.length - i,
    attachments: [
      attachment('', url, url.endsWith('.pdf') ? 'Reference PDF' : 'Product reference'),
      ...(id === 'yuji-red'
        ? [
            attachment(
              '',
              'https://cdn.shopifycdn.net/s/files/1/0344/6401/files/F320003.00-2.0_YJ-SX-RB-2835-24V.pdf?v=1656050114',
              '24 V spec sheet',
            ),
          ]
        : []),
      ...(id === 'sunwave'
        ? [
            attachment(
              '',
              'https://cdn.shopify.com/s/files/1/0344/6401/files/F3230011.00-2.1_SunWave_Dynamic_Tunable_White_120_LEDs_Flexible_Strip.pdf?v=1761805596',
              '24 V spec sheet',
            ),
          ]
        : []),
    ],
  }))
  return [
    ...catalog,
    {
      ...blank(),
      id: 'b0d4yxsnqj',
      name: 'Long-Stroke Electric Linear Actuator',
      category: 'Actuator component',
      tags: 'linear actuator, motor, 12V, IP65, 900mm, 2000N, B0D4YXSNQJ',
      description:
        'An electric linear actuator that extends and retracts a rod to move a load in a straight line. The listing includes mounting brackets.',
      attachments: [
        attachment('', 'https://www.amazon.com/dp/B0D4YXSNQJ', 'Amazon · B0D4YXSNQJ'),
        attachment(
          '',
          'https://www.u-buy.com.au/product/M176IZGHW-km-lineartech-36-900mm-440lbs-12v-electric-linear-actuator-2000n-speed-0-3-sec-long-stroke-36-inch-waterproof-ip65-with-mounting-brackets',
          'Ubuy · matching ASIN and advertised specifications',
        ),
      ],
    },
    {
      ...blank(),
      id: 'b0757jn66g',
      name: 'PIR Motion Sensor Module',
      category: 'Sensor module',
      tags: 'PIR, passive infrared, motion detection, B0757JN66G',
      description:
        'A passive infrared motion sensor module that detects changes in infrared radiation as a warm object moves through its field of view.',
      attachments: [attachment('', 'https://www.amazon.com/dp/B0757JN66G', 'Amazon · B0757JN66G')],
    },
    {
      ...blank(),
      id: 'b07gjdjv63',
      name: 'Mini PIR Motion Sensor',
      maker: 'Onyehn',
      model: '8741774811',
      category: 'Sensor module',
      tags: 'PIR, IR, passive infrared, motion detection, pyroelectric, B07GJDJV63',
      description:
        'This compact passive infrared sensor detects movement through a small dome lens. Its retriggerable output stays active when further movement is detected during the delay period.',
      attachments: [
        attachment('', 'https://www.amazon.com/dp/B07GJDJV63', 'Amazon · B07GJDJV63'),
        attachment('', 'https://device.report/onyehn/n', 'Onyehn supplier specifications'),
        attachment(
          '',
          'https://www.tiendamia.cr/p/amz/b07gjdjv63/onyehn-modulos-de-sensor-de-movimiento-pir-mini-detector-de',
          'Tiendamia · sensor specifications',
        ),
      ],
    },
    {
      ...blank(),
      id: 'ss-5gl',
      name: 'Hinge Lever Limit Switch',
      maker: 'Aratas (formerly Omron Components)',
      model: 'SS-5GL',
      category: 'Inputs',
      tags: 'contact switch, microswitch, snap action, limit switch, straight lever, momentary, SPDT, Omron, SW986-ND',
      description:
        'This subminiature snap-action switch uses a straight stainless steel lever to detect mechanical movement. Pressing the lever transfers the common contact from normally closed to normally open. Releasing it restores the original connection.',
      attachments: [
        attachment(
          '',
          'https://www.digikey.com/en/products/detail/aratas-formerly-omron-components/SS-5GL/272367',
          'DigiKey · SW986-ND',
        ),
        attachment(
          '',
          'https://www.aratas.com/eu-en/system/files/datasheet_pdf/B032-E1.pdf',
          'Aratas SS series datasheet and dimensional drawings',
        ),
      ],
    },
    {
      ...blank(),
      id: 'r5gblkblkhf0',
      name: 'DPDT Momentary Rocker Switch',
      maker: 'E-Switch',
      model: 'R5GBLKBLKHF0',
      category: 'Inputs',
      tags: 'rocker switch, DPDT, momentary, center off, snap-in, R5, EG5610-ND',
      description:
        'This black, concave rocker switches two poles together. Press either arrow to close the corresponding contacts and release to return to center off. The housing snaps into a rectangular panel opening.',
      attachments: [
        attachment(
          '',
          'https://www.digikey.com/en/products/detail/e-switch/R5GBLKBLKHF0/1805340',
          'DigiKey · EG5610-ND',
        ),
        attachment(
          '',
          'https://configured-product-images.s3.amazonaws.com/Datasheets/R5.pdf',
          'E-Switch R5 series datasheet',
        ),
      ],
    },
    {
      ...blank(),
      id: 'ap19f-10-s-2',
      name: '19 mm Momentary Push Button',
      maker: 'APIELE',
      model: 'AP19F-10-S-2',
      category: 'Inputs',
      tags: 'push button, momentary switch, stainless steel, SPST, 1NO, normally open, IP65, panel mount',
      description:
        'This stainless steel push button closes a normally open contact while pressed and opens it again on release. The flat head sits in a round bezel that mounts through a 19 mm panel cutout.',
      attachments: [
        attachment(
          '',
          'https://www.apiele.com/products/19mm-momentary-round-switch-2pins-ip65',
          'APIELE product specifications and drawings',
        ),
      ],
    },
    {
      ...blank(),
      id: 'b08lc4wl24',
      name: 'Cupboard Door Plunger Switch',
      category: 'Sensor component',
      tags: 'Jiuxuerim, B08LC4WL24, door sensor, cabinet, wardrobe, push to break, mechanical switch',
      description:
        'A surface-mounted mechanical switch for cabinet and wardrobe lighting. The door presses the plunger as it closes. The listing describes the light turning off when pressed and on when released.',
      attachments: [
        attachment(
          '',
          'https://www.amazon.com.au/Cupboard-Switch-Control-Cabinet-Wardrobe/dp/B08LC4WL24',
          'Amazon Australia · B08LC4WL24',
        ),
        attachment(
          '',
          'https://www.ubuy.co.in/productuk/406KPILNA-2-pack-1a-250v-cupboard-door',
          'Ubuy · matching ASIN and seller specifications',
        ),
      ],
    },
    {
      ...blank(),
      id: 'adafruit-5065',
      maker: 'Adafruit',
      model: 'HD2728L-12-28A',
      name: 'Small Lock-Style Solenoid',
      category: 'Actuator component',
      tags: 'solenoid lock, cabinet, access control, fail-secure, 12V DC, JST, 5065',
      description:
        'This compact cabinet lock holds its beveled bolt extended without power. Energizing the coil retracts the bolt to release the latch. The bolt has a fixed orientation and the bracket provides mounting points.',
      attachments: [
        attachment('', 'https://www.adafruit.com/product/5065', 'Adafruit 5065 product reference'),
        attachment(
          '',
          'https://cdn-shop.adafruit.com/product-files/5065/5065_C16212.pdf',
          'HD2728L-12-28A datasheet',
        ),
        attachment(
          '',
          'https://cdn-blog.adafruit.com/uploads/2012/08/solenoid_driver.jpg',
          'Adafruit solenoid driver diagram',
        ),
      ],
    },
    {
      ...blank(),
      id: 'sd-995a-d3q',
      maker: 'SECO-LARM',
      model: 'SD-995A-D3Q',
      name: 'Weatherproof Door/Gate Strike',
      category: 'Actuator component',
      tags: 'ENFORCER, electric strike, door, gate, access control, fail-secure, IP42, AC, DC',
      description:
        'This reversible electric strike fits left- and right-handed doors and gates. Its fail-secure mechanism stays locked when power is lost. The zinc alloy body and corrosion-resistant moving parts are rated for 250,000 test cycles.',
      attachments: [
        attachment(
          '',
          'https://www.seco-larm.com/product/sd-995a-d3q/',
          'SECO-LARM product specifications',
        ),
        attachment(
          '',
          'https://www.seco-larm.com/wp-content/uploads/2020/12/MI_SD-995A-D3Q_240808.pdf',
          'SD-995A-D3Q installation manual',
        ),
      ],
    },
    {
      ...blank(),
      id: '17hs19-2004s1',
      maker: 'STEPPERONLINE',
      model: '17HS19-2004S1',
      name: 'NEMA 17 Stepper Motor',
      category: 'Actuator component',
      tags: 'NEMA 17, bipolar, stepper motor, 2 A, D-shaft',
      description:
        'This four-wire bipolar stepper motor delivers 59 N·cm of holding torque at 2 A per phase. Its 1.8° step angle gives 200 full steps per revolution. The 42 mm square frame houses a 5 mm D-shaft and comes with a 1 m cable.',
      attachments: [
        attachment(
          '',
          'https://www.omc-stepperonline.com/nema-17-bipolar-59ncm-84oz-in-2a-42x48mm-4-wires-w-1m-cable-connector-17hs19-2004s1',
          'STEPPERONLINE product specifications',
        ),
        attachment(
          '',
          'https://www.omc-stepperonline.com/download/17HS19-2004S1.pdf',
          '17HS19-2004S1 datasheet',
        ),
      ],
    },
    displayPart(
      'GDEY029T94-FT01',
      'Touch E-Paper Display',
      'Displays',
      'SPI, I²C, SSD1680Z8, FT6336U, capacitive touch, front light',
      'This 296 × 128 monochrome panel combines an SPI display, capacitive touch and a four-LED front light. The display uses a 24-pin flex cable. Touch and lighting each use a separate 6-pin cable. The front light operates at 2.8–3.3 V and draws up to 60 mA.',
      616,
      1677,
    ),
    displayPart(
      'STM32-T01',
      'Touch Display Adapter',
      'Expansion board',
      'SPI, 3.3V, touch, FPC, STM32',
      'This 3.3 V adapter provides the boost circuit for SPI e-paper panels and connects a 24-pin display cable and a 6-pin touch cable. Both connectors have a 0.5 mm pitch. Good Display lists this model as end of life.',
      525,
      1373,
      1043,
    ),
    displayPart(
      'DESPI-F01',
      'Front-Light Driver',
      'Expansion board',
      'front light, LED driver, 6-pin FPC',
      'This 20 × 39 mm driver connects to a 6-pin e-paper front light. It supports panels rated for 3.3 V, 9 V, 12 V or 21 V. The GDEY029T94-FT01 uses the 3.3 V setting.',
      477,
      1049,
      1042,
    ),
  ].map((p) => populate(p))
}
