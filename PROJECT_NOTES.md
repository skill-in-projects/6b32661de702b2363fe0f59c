# Outreach Pulse: project notes

## What the app is for
A tool for a small team that runs sequenced email and LinkedIn outreach. It shows which campaigns and messages
lead to replies and meetings, and which leads are worth chasing.

## Main screens
- **Home** (`/`): intro and links to the three screens.
- **Funnel** (`#/funnel`): start a campaign; per campaign, messages sent, replies, meetings and reply rate.
- **Leads** (`#/leads`): add a lead; log a message sent to a lead as part of a campaign; each lead's messages with
  a result you can set (no reply yet, replied, meeting booked).
- **Follow-ups** (`#/follow-ups`): open leads with no reply or meeting whose last message went out 3 or more days
  ago. Buttons: log a follow-up, close the lead.

## API endpoints (backend, prefix /api/outreach)
- GET `campaigns/funnel`, POST `campaigns`
- GET `leads`, POST `leads`, PUT `leads/{id}/status`
- POST `touches`, PUT `touches/{id}`
- GET `follow-ups`

## Data
Tables `outreach_campaigns`, `outreach_leads`, `outreach_touches` are created on the first request. Sample
campaigns, leads and messages are added once when the campaign table is empty.

## Decisions
- Follow-up rule: open lead, no reply or meeting on any message, last message 3 or more days ago.
- Touch results are one of: sent, replied, meeting, bounced.
- Funnel stages per campaign (counted per lead): sequenced (any message), delivered (not bounced), replied, meeting.
  The query is written as named steps (CTEs) in the backend and shown on the Funnel screen under "Show query".
- Reply rate: provisionally replies divided by sequenced leads. Still to be decided by the user (or delivered leads).
- Each message has a template (blank = campaign name). "What earned the reply" credits each lead's first reply to
  one touch: provisionally the last touch sent before the reply (or the reply touch if none). Still to be decided
  by the user (first or last touch).

## Later
Skill steps (CTEs, ROW_NUMBER, LAG, window frames) come one at a time, each designed with the Mentor first.

## Step 3 (LAG)
- Lead timelines show the days since the previous touch; a silence box lists the silence before each reply.
- Gone cold: open lead, no reply or meeting, last message 14 or more days ago (provisional, still to be decided by
  the user). Gone-cold leads leave the follow-up list and show "Gone cold" on the Leads page.
- The practice data adds "daysAgo" when logging a message, so older practice messages can be dated.
