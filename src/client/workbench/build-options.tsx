import type { Profile } from '../../shared/connections.ts'

export function buildOptions(profile: Profile) {
  return {
    addressable: !profile.host && profile.buses.some((b) => b.bus === 'I²C'),
    gpio:
      !profile.lighting.channels.length &&
      !profile.host &&
      (!!profile.data || (!profile.fixed.length && !profile.buses.length)),
    externalSupply: !profile.host && !profile.lighting.dimmer && !profile.lighting.channels.length,
    optional: profile.fixed.filter((f) => f.source.optional),
  }
}

export function BuildOptions({ profile }: { profile: Profile }) {
  const { addressable, gpio, externalSupply, optional } = buildOptions(profile)
  const { product, addresses } = profile
  const options: [string, string][] = []
  if (profile.lighting.dimmer)
    options.push(
      ['Load power input (VIN)', 'Select 12V, 24V or PoE. The switched output feeds the strip at the supply voltage.'],
      ['PWM signal input (PWM/CTRL)', 'Choose a PWM-capable development board GPIO to control brightness.'],
    )
  for (const channel of profile.lighting.channels)
    options.push([
      channel + ' input',
      'Choose the dimmer output that feeds this strip input.',
    ])
  if (addressable && addresses.length > 1)
    options.push(['I²C address', 'Choose ' + addresses.join(' or ') + ' to match the module.'])
  if (gpio && !profile.lighting.dimmer)
    options.push(['Exclusive GPIO', 'Assign a free digital pin on the development board.'])
  if (externalSupply)
    options.push([
      'External supply',
      (product.id === 'poe'
        ? 'Leave off if the host powers the Wing’s 3.3 V logic. '
        : 'Enable if a separate source powers this component. ') +
        'Available when the host has a verified regulator output.',
    ])
  for (const { label, source } of optional) {
    options.push([
      'Use ' + label,
      product.id === 'poe' && label === 'D12' && source.location === 'SJIRQ'
        ? 'Reserve D12 for W5500 interrupts when SJIRQ is bridged. The default is polling with SJIRQ open.'
        : String(source.value),
    ])
  }
  return (
    <section className="build-options" aria-label="Build options">
      <h2>Build options</h2>
      {options.length ? (
        <dl>
          {options.map(([name, description], i) => (
            <div key={i}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>No configurable connections for this revision.</p>
      )}
    </section>
  )
}
