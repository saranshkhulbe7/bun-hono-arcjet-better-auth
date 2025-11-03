export const emailTemplates = {
  resetPassword: (name: string, url: string) => ({
    subject: 'Reset your password',
    html: `<h2>Reset Your Password</h2><p>Hello ${name}, click <a href="${url}">here</a> to reset.</p>`,
    text: `Hello ${name}, reset: ${url}`,
  }),
  verifyEmail: (name: string, url: string) => ({
    subject: 'Verify your email',
    html: `<h2>Verify Email</h2><p>Hello ${name}, click <a href="${url}">here</a> to verify.</p>`,
    text: `Hello ${name}, verify: ${url}`,
  }),
  deleteAccount: (name: string, url: string) => ({
    subject: 'Confirm account deletion',
    html: `<h2>Delete Account</h2><p>Hello ${name}, confirm <a href="${url}">here</a>.</p>`,
    text: `Hello ${name}, confirm: ${url}`,
  }),
  welcome: (name: string) => ({
    subject: 'Welcome!',
    html: `<h2>Welcome</h2><p>Hello ${name}, thanks for joining.</p>`,
    text: `Hello ${name}, thanks for joining.`,
  }),
  orgInvite: (org: string, inviter: string, url: string) => ({
    subject: `You're invited to join ${org}`,
    html: `<h2>Invite</h2><p>${inviter} invited you to ${org}. <a href="${url}">Manage</a></p>`,
    text: `${inviter} invited you to ${org}. ${url}`,
  }),
};
