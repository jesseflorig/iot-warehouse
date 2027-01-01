import type { Assembly } from '../shared/assemblies.ts'

export const lighting: Assembly = {
  id: 'tunable-white-red',
  name: 'Lighting · Tunable White + Red',
  stamp: 1,
  revision: 1,
  members: [
    ...['Warm', 'Cool', 'Red'].map((role) => ({
      id: 'dimmer',
      version: '1',
      role,
      externalSupply: true,
    })),
    { id: 'sunwave', version: '1', role: 'Tunable white', externalSupply: true },
    { id: 'yuji-red', version: '1', role: 'Red strip', externalSupply: true },
  ],
}
