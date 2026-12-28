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
                    <td>{replyRate(campaign)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showQuery && <QueryPanel />}

      <RepliesTable />
    </section>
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

// Provisional: replies divided by every lead put into the sequence. The denominator is still to be decided.
function replyRate(campaign) {
  if (campaign.sequenced === 0) return 'No leads yet'
  return `${Math.round((campaign.replied / campaign.sequenced) * 100)}%`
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
