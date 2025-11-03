import { readFile, writeFile, stat, readdir } from 'fs/promises';
import { join, relative } from 'path';

// Specify file or folder paths to combine:
// const filePaths: string[] = ['src/db/models/auth/external-account.ts', 'src/controllers/auth', 'src/services/auth'];

// const filePaths: string[] = [
//   'src/db/decimals',
//   'src/utils/validators/common-schemas.ts',
//   'src/constants/asset.ts',
//   'src/db/models/asset.ts',
//   'src/db/models/auth/external-account.ts',
//   'src/db/models/profile/schema.ts',
//   'src/db/models/country.ts',
//   'src/db/models/state.ts',
//   'src/db/models/city.ts',
//   'src/db/models/poll.ts',
//   'src/db/models/vote.ts',
//   'src/db/models/trial.ts',
//   'src/db/models/trial-cast.ts',
//   'src/services/poll/vector.ts',
// ];

const filePaths: string[] = [
  // models
  'src/db/models/auth/external-account.ts',
  'src/db/models/auth/otp-token.ts',
  'src/routes/external/index.ts',
  'src/routes/public/user.ts',
  'src/routes/external/auth.ts',
  'src/controllers/auth',
  'src/services/auth',
];

// const filePaths: string[] = [
//   // configs
// 'src/constants/gender.ts',
// 'src/constants/geo.ts',
// 'src/constants/asset.ts',
// 'src/db/decimals',
// 'src/utils/validators/common-schemas.ts',

// // models
// 'src/db/models/city.ts',
// 'src/db/models/state.ts',
// 'src/db/models/country.ts',
// 'src/db/models/asset.ts',
// 'src/db/models/auth/internal-account.ts',
// 'src/db/models/auth/external-account.ts',
// 'src/db/models/business.ts',
// 'src/db/models/auth/business-account.ts',
// 'src/db/models/profile',
// 'src/db/models/asset-mapping.ts',
// 'src/db/models/asset-ledger',
// 'src/db/common-definitions.ts',
// 'src/db/models/poll.ts',
// 'src/db/models/trial.ts',
// 'src/db/models/vote.ts',
// 'src/db/models/trial-cast.ts',
// 'src/services/poll/vector.ts',

//   // RCS
// 'src/controllers/auth',
// 'src/services/auth',
// 'src/routes/internal/poll.ts',
// 'src/routes/internal/trial.ts',
// 'src/controllers/poll.controller.ts',
// 'src/controllers/trial.controller.ts',
// 'src/services/profile',
// 'src/services/poll/index.ts',
// 'src/services/trial/index.ts',

// queue
// 'src/queue',
// ];

// const filePaths: string[] = ['src/services/llm'];

const outputFile = 'combined.txt';

/**
 * Recursively collects all file paths under a directory.
 */
async function getFilesRecursive(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await getFilesRecursive(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

async function combineSelectedFiles() {
  try {
    // Expand filePaths into actual file list, skipping missing paths
    const allPaths: string[] = [];
    for (const p of filePaths) {
      try {
        const info = await stat(p);
        if (info.isFile()) {
          allPaths.push(p);
        } else if (info.isDirectory()) {
          const nested = await getFilesRecursive(p);
          allPaths.push(...nested);
        }
      } catch {
        // skip if path does not exist or is inaccessible
      }
    }

    // Read and format contents
    const fileContents = await Promise.all(
      allPaths.map(async (file) => {
        try {
          const content = await readFile(file, 'utf8');
          const relPath = relative(process.cwd(), file);
          return `\n${relPath}\n${'-'.repeat(relPath.length)}\n${content}`;
        } catch {
          return '';
        }
      })
    );

    const finalContent = fileContents.filter(Boolean).join('\n');
    await writeFile(outputFile, finalContent, 'utf8');
    console.log(`Combined content written to ${outputFile}`);
  } catch (error) {
    console.error('Error combining selected files:', error);
  }
}

combineSelectedFiles();
