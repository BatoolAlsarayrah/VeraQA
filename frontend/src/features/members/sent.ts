export function sentTo(emails: string[]) {
  return emails.length === 1
    ? `Invite sent to ${emails[0] ?? ''}`
    : `Invites sent to ${String(emails.length)} people`;
}
