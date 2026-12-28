import { useState } from 'react'
import { api } from '../api.js'
import { useLoad } from '../useLoad.js'
import { channelName, daysAgo } from '../format.js'

export default function FollowUps() {
  const { status, data: leads, error, reload } = useLoad('/follow-ups')
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState({ text: '', ok: true })

  async function act(lead, action, successText) {
    setBusyId(lead.id)
    setNotice({ text: '', ok: true })
    try {
      await action()
      setNotice({ text: successText, ok: true })
      reload()
    } catch (err) {
      setNotice({ text: err.message, ok: false })
    } finally {
      setBusyId(null)
    }
  }

  function logFollowUp(lead) {
    return act(
      lead,
      () =>
        api('/touches', {
          method: 'POST',
          body: { leadId: lead.id, campaignId: lead.lastCampaignId, channel: lead.lastChannel, outcome: 'sent' },
        }),
      `Follow-up logged for ${lead.fullName}.`,
    )
  }

  function closeLead(lead) {
    return act(
      lead,
      () => api(`/leads/${lead.id}/status`, { method: 'PUT', body: { status: 'closed' } }),
      `${lead.fullName} is closed and left the list.`,
    )
  }

  return (
    <section>
      <h1>Follow-ups</h1>
      <p className="muted">
        Leads with no reply yet whose last message went out 3 or more days ago. After 21 days without an answer a lead
        is gone cold and leaves this list.
      </p>

      {notice.text && <p className={notice.ok ? 'status' : 'status error'}>{notice.text}</p>}
      {status === 'loading' && <p className="status">Loading follow-ups…</p>}
      {status === 'error' && <p className="status error">Could not load follow-ups. {error}</p>}
      {status === 'ready' && leads.length === 0 && <p className="status">No one needs a follow-up right now.</p>}

      {status === 'ready' &&
        leads.map((lead) => (
          <article className="card follow-up" key={lead.id}>
            <div>
              <h2>{lead.fullName}</h2>
              <p className="muted">
                {lead.company || 'No company'} · {lead.touches} {lead.touches === 1 ? 'message' : 'messages'} · last
                sent {daysAgo(lead.lastSentAt)} by {channelName(lead.lastChannel)}
              </p>
            </div>
            <div className="actions">
              <button className="btn" type="button" disabled={busyId === lead.id} onClick={() => logFollowUp(lead)}>
                Log follow-up
              </button>
              <button className="btn btn-ghost" type="button" disabled={busyId === lead.id} onClick={() => closeLead(lead)}>
                Close lead
              </button>
            </div>
          </article>
        ))}
    </section>
  )
}
