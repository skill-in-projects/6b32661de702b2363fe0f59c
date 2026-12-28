import { useState } from 'react'
import { api } from '../api.js'
import { useLoad } from '../useLoad.js'
import { channelName } from '../format.js'

export default function Funnel() {
  const { status, data: campaigns, error, reload } = useLoad('/campaigns/funnel')
  const [showQuery, setShowQuery] = useState(false)

  return (
    <section>
      <h1>Campaign funnel</h1>
      <p className="muted">How many leads each campaign reached at each stage.</p>

      <NewCampaignForm onSaved={reload} />

      <div className="card">
        <div className="card-head">
          <h2>Stages by campaign</h2>
          <button className="btn btn-ghost" type="button" onClick={() => setShowQuery((open) => !open)}>
            {showQuery ? 'Hide query' : 'Show query'}
          </button>
        </div>

        {status === 'loading' && <p className="status">Loading campaigns…</p>}
        {status === 'error' && <p className="status error">Could not load campaigns. {error}</p>}
        {status === 'ready' && campaigns.length === 0 && <p className="status">No campaigns yet. Start one above.</p>}

        {status === 'ready' && campaigns.length > 0 && (
          <div className="table-wrap">
            <table className="funnel-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Sequenced</th>
                  <th>Delivered</th>
                  <th>Replied</th>
                  <th>Meeting</th>
                  <th>Reply rate</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign.id}>
                    <td>
                      <strong>{campaign.name}</strong>
                      <div className="muted">{channelName(campaign.channel)}</div>
                    </td>
                    <td>{campaign.sequenced}</td>
                    <td>{campaign.delivered}</td>
                    <td>{campaign.replied}</td>
                    <td>{campaign.meeting}</td>
                    <td>
                      {replyRate(campaign)}
                      {campaign.bounced > 0 && <div className="muted">{campaign.bounced} bounced</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showQuery && <QueryPanel />}

      <TrendCard />

      <RepliesTable />
    </section>
  )
}

function TrendCard() {
  const { status, data, error } = useLoad('/campaigns/funnel/trend')

  return (
    <div className="card">
      <h2>Reply rate, last 14 days</h2>
      {status === 'loading' && <p className="status">Loading trend…</p>}
      {status === 'error' && <p className="status error">Could not load the trend. {error}</p>}
      {status === 'ready' && <TrendChart points={data.points} windowDays={data.windowDays} />}
    </div>
  )
}

// Dates arrive as YYYY-MM-DD; reading them as local dates keeps each label on its own day.
function dayLabel(day) {
  return new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

function TrendChart({ points, windowDays }) {
  if (!points.some((p) => p.rate !== null)) {
    return <p className="status">No messages went out in these 14 days yet.</p>
  }

  const width = 640
  const height = 220
  const left = 44
  const right = 16
  const top = 16
  const bottom = 36
  const plotW = width - left - right
  const plotH = height - top - bottom
  const maxRate = Math.max(...points.map((p) => p.rate ?? 0))
  const yMax = Math.max(10, Math.ceil(maxRate / 10) * 10)
  const last = points.length - 1
  const x = (i) => left + (i * plotW) / last
  const y = (rate) => top + plotH - (rate / yMax) * plotH

  // One line, broken where a day has no messages.
  let path = ''
  let pen = 'M'
  points.forEach((p, i) => {
    if (p.rate === null) {
      pen = 'M'
      return
    }
    path += `${pen}${x(i)},${y(p.rate)} `
    pen = 'L'
  })

  return (
    <>
      <p className="muted">
        Each point is the reply rate over the {windowDays} days ending on that day. The number above it is how many
        delivered messages it is based on.
      </p>
      <svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Reply rate for the last 14 days">
        {[0, yMax / 2, yMax].map((tick) => (
          <g key={tick}>
            <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} className="grid-line" />
            <text x={left - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle">
              {tick}%
            </text>
          </g>
        ))}
        <path d={path} className="trend-line" />
        {points.map((p, i) =>
          p.rate === null ? null : (
            <circle key={p.day} cx={x(i)} cy={y(p.rate)} r={4} className="trend-dot">
              <title>{`${dayLabel(p.day)}: ${p.rate}% (${p.replied} of ${p.delivered} delivered messages)`}</title>
            </circle>
          ),
        )}
        {points.map((p, i) =>
          p.rate === null ? null : (
            <text key={`count-${p.day}`} x={x(i)} y={y(p.rate) - 10} textAnchor="middle" className="trend-count">
              {p.delivered}
            </text>
          ),
        )}
        {points.map((p, i) =>
          i === last || (i % 3 === 0 && i < last - 1) ? (
            <text key={p.day} x={x(i)} y={height - 12} textAnchor="middle">
              {dayLabel(p.day)}
            </text>
          ) : null,
        )}
      </svg>

      <details>
        <summary className="muted">Show as table</summary>
        <div className="table-wrap">
          <table className="funnel-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Replied</th>
                <th>Delivered</th>
                <th>Reply rate</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.day}>
                  <td>{dayLabel(p.day)}</td>
                  <td>{p.replied}</td>
                  <td>{p.delivered}</td>
                  <td>{p.rate === null ? 'No messages' : `${p.rate}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}

function RepliesTable() {
  const { status, data: rows, error } = useLoad('/replies/by-template')
  const total = rows ? rows.reduce((sum, row) => sum + row.replies, 0) : 0

  return (
    <div className="card">
      <h2>What earned the reply</h2>
      <p className="muted">Each reply is credited to one message: the last one sent before the reply.</p>
      {status === 'loading' && <p className="status">Loading replies…</p>}
      {status === 'error' && <p className="status error">Could not load replies. {error}</p>}
      {status === 'ready' && (
        <div className="table-wrap">
          <table className="funnel-table">
            <thead>
              <tr>
                <th>Message template</th>
                <th>Replies credited</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.template}>
                  <td>{row.template}</td>
                  <td>{row.replies}</td>
                </tr>
              ))}
              <tr>
                <td>
                  <strong>Total</strong>
                </td>
                <td>
                  <strong>{total}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// Replies divided by delivered leads: a bounce says something about the list, not the message.
function replyRate(campaign) {
  if (campaign.delivered === 0) return 'No delivered leads yet'
  return `${Math.round((campaign.replied / campaign.delivered) * 100)}%`
}

function QueryPanel() {
  const { status, data: steps, error } = useLoad('/campaigns/funnel/steps')

  return (
    <div className="card">
      <h2>How these numbers are counted</h2>
      <p className="muted">Each step below is one named part of the query. The last one puts the counts in the table.</p>
      {status === 'loading' && <p className="status">Loading query…</p>}
      {status === 'error' && <p className="status error">Could not load the query. {error}</p>}
      {status === 'ready' &&
        steps.map((step) => (
          <div key={step.name} className="query-step">
            <h3>{step.name}</h3>
            <pre>{step.sql}</pre>
          </div>
        ))}
    </div>
  )
}

function NewCampaignForm({ onSaved }) {
  const [name, setName] = useState('')
  const [channel, setChannel] = useState('email')
  const [notice, setNotice] = useState({ text: '', ok: true })
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setNotice({ text: '', ok: true })
    try {
      await api('/campaigns', { method: 'POST', body: { name, channel } })
      setName('')
      setNotice({ text: 'Campaign saved.', ok: true })
      onSaved()
    } catch (err) {
      setNotice({ text: err.message, ok: false })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Start a campaign</h2>
      <div className="form-row">
        <label className="field">
          <span>Campaign name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Autumn intro email" />
        </label>
        <label className="field">
          <span>Channel</span>
          <select value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="email">Email</option>
            <option value="linkedin">LinkedIn</option>
          </select>
        </label>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Start campaign'}
        </button>
      </div>
      {notice.text && <p className={notice.ok ? 'status' : 'status error'}>{notice.text}</p>}
    </form>
  )
}
