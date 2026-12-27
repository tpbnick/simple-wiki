import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_URL = 'https://github.com/tpbnick/simple-wiki'
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

/** @returns {string} */
function getAppVersion() {
  try {
    const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'))
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0'
  } catch {
    return '0.0.0'
  }
}

/** @param {string} cmd */
function git(cmd) {
  try {
    return execSync(`git ${cmd}`, { cwd: repoRoot, encoding: 'utf8' }).trim()
  } catch {
    return null
  }
}

/** @returns {{ version: string, commitSha: string, shortCommit: string, commitDate: string, commitUrl: string, repositoryUrl: string }} */
export function getBuildInfo() {
  const envCommit = process.env.GIT_COMMIT?.trim()
  const validEnvCommit = envCommit && envCommit !== 'unknown' ? envCommit : null
  const commitSha = validEnvCommit ?? (git('rev-parse HEAD') || 'unknown')

  const envShort = process.env.GIT_SHORT_COMMIT?.trim()
  const validEnvShort = envShort && envShort !== 'unknown' ? envShort : null
  const shortCommit =
    validEnvShort ||
    (validEnvCommit
      ? validEnvCommit.slice(0, 7)
      : (commitSha !== 'unknown' ? git('rev-parse --short HEAD') : null) ||
        (commitSha !== 'unknown' ? commitSha.slice(0, 7) : 'unknown'))

  const commitDate =
    process.env.GIT_COMMIT_DATE?.trim() || git('log -1 --format=%cI') || new Date().toISOString()

  const commitUrl = commitSha !== 'unknown' ? `${REPO_URL}/commit/${commitSha}` : REPO_URL

  return {
    version: getAppVersion(),
    commitSha,
    shortCommit,
    commitDate,
    commitUrl,
    repositoryUrl: REPO_URL
  }
}
