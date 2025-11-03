import { z, ZodError } from 'zod';

export const ENVS = {
  LOCAL: 'local',
  DEVELOPMENT: 'development',
  PRODUCTION: 'production',
} as const;
export const zEnvEnum = z.enum([ENVS.LOCAL, ENVS.DEVELOPMENT, ENVS.PRODUCTION]);

export type EnvEnumType = z.infer<typeof zEnvEnum>;
const envVariables = z.object({
  // SERVER
  NODE_ENV: zEnvEnum,
  PORT: z.string(),

  MONGO_URI: z.string().url(), // Validate it's a valid Mongo URI
  BETTER_AUTH_SECRET: z.string(),
  GITHUB_CLIENT_ID: z.string(),
  GITHUB_CLIENT_SECRET: z.string(),
  ORIGINS: z.string(),
});

declare global {
  namespace NodeJS {
    interface ProcessEnv extends z.infer<typeof envVariables> {}
  }
}

export const parsedEnv = () => {
  try {
    envVariables.parse(process.env);
    console.log(process.env);
  } catch (e) {
    const errors = (e as ZodError).errors.map((issue: any) => ({
      field: issue.path.join('.'),
      errorMessage: issue.message,
    }));
    console.log({
      message: 'Invalid environment variables',
      errors,
    });
    process.exit(1);
  }
};
