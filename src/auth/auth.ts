// src/auth/auth.ts
import { betterAuth } from 'better-auth';
import { twoFactor } from 'better-auth/plugins/two-factor';
import { passkey } from 'better-auth/plugins/passkey';
import { admin as adminPlugin } from 'better-auth/plugins/admin';
import { organization } from 'better-auth/plugins/organization';
import { MongoClient, Db } from 'mongodb';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';

import { emailTemplates } from '../lib/email/templates';
import { sendEmail } from '../lib/email/send-email';

/**
 * Create a Better Auth instance AFTER Mongo is connected.
 * Call this in bootstrap (e.g., index.ts) – do not import and execute at module top-level.
 */
export function createBetterAuth(db: Db, client: MongoClient) {
  return betterAuth({
    appName: 'AuthKit Hono',

    // ✅ Use MongoDB adapter with runtime-injected db/client
    database: mongodbAdapter(db, { client }),

    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailVerification: async ({ user, url, newEmail }) => {
          const t = emailTemplates.verifyEmail(user.name ?? 'user', url);
          await sendEmail({ to: newEmail, subject: t.subject, html: t.html, text: t.text });
        },
      },
      deleteUser: {
        enabled: true,
        sendDeleteAccountVerification: async ({ user, url }) => {
          const t = emailTemplates.deleteAccount(user.name ?? 'user', url);
          await sendEmail({ to: user.email, subject: t.subject, html: t.html, text: t.text });
        },
      },
      additionalFields: {
        favoriteNumber: { type: 'number', required: true },
      },
    },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      sendResetPassword: async ({ user, url }) => {
        const t = emailTemplates.resetPassword(user.name ?? 'user', url);
        await sendEmail({ to: user.email, subject: t.subject, html: t.html, text: t.text });
      },
    },

    emailVerification: {
      autoSignInAfterVerification: true,
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => {
        const t = emailTemplates.verifyEmail(user.name ?? 'user', url);
        await sendEmail({ to: user.email, subject: t.subject, html: t.html, text: t.text });
      },
    },

    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID!,
        clientSecret: process.env.GITHUB_CLIENT_SECRET!,
        mapProfileToUser: (p) => ({ favoriteNumber: Number((p as any).public_repos) || 0 }),
      },
      discord: {
        clientId: process.env.DISCORD_CLIENT_ID!,
        clientSecret: process.env.DISCORD_CLIENT_SECRET!,
        mapProfileToUser: () => ({ favoriteNumber: 0 }),
      },
    },

    session: {
      cookieCache: { enabled: true, maxAge: 60 },
    },

    plugins: [
      twoFactor(),
      passkey(),
      adminPlugin(), // you can pass your AC map later
      organization(),
      // stripe() optional later
    ],
  });
}
