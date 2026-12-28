import { useState } from 'react'
import { api } from '../api.js'
import { useLoad } from '../useLoad.js'
import { channelName } from '../format.js'

export default function Funnel() {
  const { status, data: campaigns, error, reload } = useLoad('/campaigns/funnel')

  return (
    <section>
      <h1>Campaign funnel</h1>
      <p className="muted">How far each campaign got: messages sent, replies, and meetings.</p>

      <NewCampaignForm onSaved={reload} />

      {status === 'loading' && <p className="status">Loading campaigns…</p>}
      {status === 'error' && <p className="status error">Could not load campaigns. {error}</p>}
      {status === 'ready' && campaigns.length === 0 && <p className="status">No campaigns yet. Start one above.</p>}

      {status === 'ready' &&
        campaigns.map((campaign) => (
          <article className="card" key={campaign.id}>
            <div className="card-head">
              <h2>{campaign.name}</h2>
              <span className="tag">{channelName(campaign.channel)}</span>
            </div>
            <FunnelBar label="Sent" value={campaign.sent} max={campaign.sent} />
            <FunnelBar label="Replied" value={campaign.replied} max={campaign.sent} />
            <FunnelBar label="Meetings" value={campaign.meetings} max={campaign.sent} />
            <p className="muted">
              {campaign.sent === 0
                ? 'No messages sent yet.'
                : `Reply rate ${Math.round((campaign.replied / campaign.sent) * 100)}%`}
            </p>
          </article>
        ))}
    </section>
  )
}

function FunnelBar({ label, value, max }) {
  const width = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar">
        <div style={{ width: `${width}%` }} />
      </div>
      <strong>{value}</strong>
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
