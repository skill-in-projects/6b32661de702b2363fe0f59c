import { NavLink } from 'react-router-dom'

const screens = [
  {
    to: '/funnel',
    title: 'Campaign funnel',
    text: 'See how many messages each campaign sent, and how many led to replies and meetings.',
  },
  {
    to: '/leads',
    title: 'Leads',
    text: 'Every lead with the emails and LinkedIn messages sent to them, and what came back.',
  },
  {
    to: '/follow-ups',
    title: 'Follow-ups',
    text: 'Leads that have gone quiet for 3 days or more and are worth chasing again.',
  },
]

export default function Home() {
  return (
    <section>
      <div className="hero">
        <h1>Outreach Pulse</h1>
        <p>
          See which campaigns and messages lead to replies and meetings, and which leads are worth chasing next.
        </p>
      </div>

      <div className="screens">
        {screens.map((screen) => (
          <NavLink key={screen.to} to={screen.to} className="card screen-link">
            <h2>{screen.title}</h2>
            <p className="muted">{screen.text}</p>
          </NavLink>
        ))}
      </div>
    </section>
  )
}
