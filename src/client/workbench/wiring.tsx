import type { plan } from '../../shared/connections.ts'

import { pinState } from '../../shared/connections.ts'

export function Wiring({ layout }: { layout: ReturnType<typeof plan> }) {
  const { resources, host, profiles, addresses, checks } = layout
  const { free } = layout
  return (
    <section className="wiring">
      <h2>Connection map</h2>
      {!host ? (
        <p>Choose a development board to resolve module connections.</p>
      ) : (
        <>
          <p>
            <a
              href={'/catalog/' + host.product.id + '?version=' + encodeURIComponent(host.version)}
              target="_blank"
              rel="noreferrer"
            >
              {host.product.name} ↗
            </a>{' '}
            · rev {host.version} · {free.length} digital pins available
          </p>
          {layout.rail && <p>Host regulator · {layout.rail.value} V</p>}
          <div className="pin-map">
            {resources.map((row) => (
              <div
                key={row.gpio}
                data-state={pinState(row)}
                title={row.uses
                  .map((u) => profiles[u.part].product.name + ' · ' + u.role)
                  .join(', ')}
              >
                <strong>
                  {row.labels.join(' / ')} <small>{row.gpio}</small>
                </strong>
                <span>{pinState(row)}</span>
                {!!row.uses.length && (
                  <small>
                    {row.uses
                      .map((u) => '#' + (u.part + 1) + ' ' + (u.bus ?? u.role.split(' · ')[0]))
                      .join(' / ')}
                  </small>
                )}
              </div>
            ))}
          </div>
          {addresses.size > 0 && (
            <div className="addresses">
              <h3>I²C addresses</h3>
              {[...addresses].map(([address, index]) => (
                <p key={address}>
                  <strong>{address}</strong> · {profiles[index].product.name}
                </p>
              ))}
            </div>
          )}
        </>
      )}
      {profiles.some((p) => p.lighting.channels.length) && (
        <p className="lighting-note">Strip voltage checks compare the selected source with each strip channel. Dimmer ratings are checked separately. Current capacity is unknown.</p>
      )}
      <details open>
        <summary>
          Connection checks · {checks.filter((c) => c.result === 'Pass').length} passed ·{' '}
          {checks.filter((c) => c.result === 'Unknown' && !c.unassigned).length} unknown
          {!!layout.unassigned.length && ' · ' + layout.unassigned.length + ' unassigned'}
          {layout.conflict && ' · conflict'}
        </summary>
        {profiles.map(({ product, version, rows, host }, i) => {
          const results = checks.filter((c) => c.part === i)
          if (host && !results.length) return null
          const path = '/catalog/' + product.id + '?version=' + encodeURIComponent(version)
          return (
            <div key={i} className="connection">
              <a href={path} target="_blank" rel="noreferrer">
                {product.name} · #{i + 1} ↗
              </a>
              {results.map(({ result, message, source, unassigned }, j) => {
                const reference = source && product.attachments.find((a) => a.id === source.source)
                return (
                  <div key={j} className="check-line">
                    <span data-result={unassigned ? 'Unassigned' : result}>{unassigned ? 'Unassigned' : result}</span>
                    <div>
                      <span>{message}</span>
                      {reference && (
                        <small title={reference.title}>
                          {reference.url && /^https?:/.test(reference.url) ? (
                            <a href={reference.url} target="_blank" rel="noreferrer">
                              {source.location || reference.title} ↗
                            </a>
                          ) : (
                            source.location || reference.title
                          )}
                        </small>
                      )}
                    </div>
                  </div>
                )
              })}
              {rows
                .filter((r) => r.key === 'Pin mapping' && r.pins?.some((p) => p.includes(' V ')))
                .map((r, j) => (
                  <p key={j}>{r.pins?.join(' · ')}</p>
                ))}
            </div>
          )
        })}
      </details>
      <p>
        Spare current is unknown. Checks cover recorded limits only. Confirm wiring and jumper
        settings on the actual hardware.
      </p>
    </section>
  )
}
