import { useState } from 'react'
import { api } from '../api.js'
import { useLoad } from '../useLoad.js'
import { channelName, formatDate } from '../format.js'

const outcomeLabels = { sent: 'No reply yet', replied: 'Replied', meeting: 'Meeting booked', bounced: 'Bounced' }

export default function Leads() {
  const leads = useLoad('/leads')
  const campaigns = useLoad('/campaigns/funnel')
  const [notice, setNotice] = useState({ text: '', ok: true })

  // Shared by every form and button on this screen: refresh the lists and show what happened.
  // Returns true when the change was saved.
  async function run(action, successText) {
    setNotice({ text: '', ok: true })
    try {
      await action()
      setNotice({ text: successText, ok: true })
      leads.reload()
      campaigns.reload()
      return true
    } catch (err) {
      setNotice({ text: err.message, ok: false })
      return false
    }
  }

  return (
    <section>
      <h1>Leads</h1>
      <p className="muted">Everyone you have reached out to, and what came back.</p>

      <div className="grid-two">
        <AddLeadForm onAdd={(body) => run(() => api('/leads', { method: 'POST', body }), 'Lead added.')} />
        <LogTouchForm
          leads={leads.data ?? []}
          campaigns={campaigns.data ?? []}
          onLog={(body) => run(() => api('/touches', { method: 'POST', body }), 'Message logged.')}
        />
      </div>

      {notice.text && <p className={notice.ok ? 'status' : 'status error'}>{notice.text}</p>}

      {leads.status === 'loading' && <p className="status">Loading leads…</p>}
      {leads.status === 'error' && <p className="status error">Could not load leads. {leads.error}</p>}
      {leads.status === 'ready' && leads.data.length === 0 && <p className="status">No leads yet. Add one above.</p>}

      {leads.status === 'ready' &&
        leads.data.map((lead) => (
          <article className="card" key={lead.id}>
            <div className="card-head">
              <div>
                <h2>{lead.fullName}</h2>
                <p className="muted">
                  {[lead.company, lead.email].filter(Boolean).join(' · ') || 'No company or email'}
                </p>
              </div>
              <span className={lead.status === 'closed' || lead.goneCold ? 'tag muted-tag' : 'tag'}>
                {leadStatusLabel(lead)}
              </span>
            </div>

            {lead.touches.length === 0 && <p className="muted">No messages sent yet.</p>}
            {lead.touches.map((touch) => (
              <div className="touch-row" key={touch.id}>
                <span>
                  Step {touch.step} · {touch.campaign} · {channelName(touch.channel)} · {formatDate(touch.sentAt)}
                  {touch.daysSincePrevious !== null && ` · ${touch.daysSincePrevious} days after the one before`}
                </span>
                <select
                  aria-label={`Result of step ${touch.step}`}
                  value={touch.outcome}
                  onChange={(e) =>
                    run(
                      () => api(`/touches/${touch.id}`, { method: 'PUT', body: { outcome: e.target.value } }),
                      'Result saved.',
                    )
                  }
                >
                  {Object.entries(outcomeLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <SilenceBox touches={lead.touches} />
          </article>
        ))}
    </section>
  )
}

function leadStatusLabel(lead) {
  if (lead.status === 'closed') return 'Closed'
  if (lead.goneCold) return 'Gone cold'
  return 'Open'
}

// Lists the days of silence that came before each reply in this lead's history.
function SilenceBox({ touches }) {
  const replies = touches.filter((t) => t.outcome === 'replied' || t.outcome === 'meeting')
  if (replies.length === 0) return null

  return (
    <div className="silence-box">
      <strong>Silence before each reply</strong>
      {replies.map((t) => (
        <p key={t.id}>
          {t.daysSincePrevious === null
            ? `Step ${t.step} (${t.campaign}): replied to the first message.`
            : `Step ${t.step} (${t.campaign}): ${t.daysSincePrevious} days of silence before the reply.`}
        </p>
      ))}
    </div>
  )
}

function AddLeadForm({ onAdd }) {
  const [fullName, setFullName] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const saved = await onAdd({ fullName, company, email })
    if (!saved) return
    setFullName('')
    setCompany('')
    setEmail('')
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Add a lead</h2>
      <label className="field">
        <span>Name</span>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </label>
      <label className="field">
        <span>Company</span>
        <input value={company} onChange={(e) => setCompany(e.target.value)} />
      </label>
      <label className="field">
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button className="btn" type="submit">
        Add lead
      </button>
    </form>
  )
}

function LogTouchForm({ leads, campaigns, onLog }) {
  const [leadId, setLeadId] = useState('')
  const [campaignId, setCampaignId] = useState('')
  const [channel, setChannel] = useState('email')
  const [template, setTemplate] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const saved = await onLog({
      leadId: Number(leadId),
      campaignId: Number(campaignId),
      channel,
      template,
      outcome: 'sent',
    })
    if (saved) setTemplate('')
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Log a message sent</h2>
      <label className="field">
        <span>Lead</span>
        <select value={leadId} onChange={(e) => setLeadId(e.target.value)} required>
          <option value="">Choose a lead</option>
          {leads.map((lead) => (
            <option key={lead.id} value={lead.id}>
              {lead.fullName}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Campaign</span>
        <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)} required>
          <option value="">Choose a campaign</option>
          {campaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Message template</span>
        <input
          value={template}
          onChange={(e) => setTemplate(e.target.value)}
          placeholder="Blank uses the campaign name"
        />
      </label>
      <label className="field">
        <span>Channel</span>
        <select value={channel} onChange={(e) => setChannel(e.target.value)}>
          <option value="email">Email</option>
          <option value="linkedin">LinkedIn</option>
        </select>
      </label>
      <button className="btn" type="submit" disabled={!leadId || !campaignId}>
        Log message
      </button>
    </form>
  )
}
