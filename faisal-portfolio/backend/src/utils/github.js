import { config } from '../config.js';
import { HttpError } from '../middleware/index.js';

const API = 'https://api.github.com';

async function gh(path) {
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'faisal-portfolio-cms' };
  // The token is read from the environment on the server only and never sent to the browser.
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  const res = await fetch(`${API}${path}`, { headers, signal: AbortSignal.timeout(15000) });
  if (res.status === 404) throw new HttpError(404, 'GitHub user or repository not found');
  if (res.status === 403 || res.status === 429) {
    throw new HttpError(429, 'GitHub API rate limit reached. Add a GITHUB_TOKEN (no scopes needed) or try again later.');
  }
  if (!res.ok) throw new HttpError(502, `GitHub API error (${res.status})`);
  return res.json();
}

export async function fetchUser(username) {
  const u = await gh(`/users/${encodeURIComponent(username)}`);
  return { login: u.login, avatarUrl: u.avatar_url, profileUrl: u.html_url, publicRepos: u.public_repos };
}

/** Public repositories only (the /users/:name/repos endpoint never returns private ones). */
export async function fetchPublicRepos(username) {
  const repos = [];
  for (let page = 1; page <= 5; page += 1) {
    // eslint-disable-next-line no-await-in-loop
    const batch = await gh(`/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner&sort=updated&page=${page}`);
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  return repos
    .filter((r) => !r.private)
    .map((r) => ({
      id: r.id,
      name: r.name,
      fullName: r.full_name,
      description: r.description || '',
      url: r.html_url,
      homepage: /^https?:\/\//i.test(r.homepage || '') ? r.homepage : '',
      language: r.language || '',
      languages: r.language ? [r.language] : [],
      stars: r.stargazers_count,
      forks: r.forks_count,
      topics: r.topics || [],
      updatedAt: r.updated_at,
      pushedAt: r.pushed_at,
      isFork: r.fork,
      archived: r.archived,
      // GitHub's own social-preview image for the repository
      previewImage: `https://opengraph.githubassets.com/1/${r.full_name}`,
    }));
}

/** Look up ONE public repository from a pasted github.com URL (used by the project form). */
export async function fetchRepoByUrl(url) {
  const m = String(url || '').trim().match(/^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?(?:[#?].*)?$/i);
  if (!m) throw new HttpError(400, 'Paste a repository URL like https://github.com/user/repo');
  const r = await gh(`/repos/${m[1]}/${m[2]}`);
  if (r.private) throw new HttpError(400, 'Private repositories cannot be used');
  const languages = await fetchLanguages(r.full_name);
  return {
    title: r.name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    summary: r.description || '',
    githubUrl: r.html_url,
    liveUrl: /^https?:\/\//i.test(r.homepage || '') ? r.homepage : '',
    technologies: [...new Set([...languages, ...(r.topics || [])])].slice(0, 12),
    year: r.pushed_at ? String(new Date(r.pushed_at).getFullYear()) : '',
    stars: r.stargazers_count, forks: r.forks_count,
  };
}

export async function fetchLanguages(fullName) {
  try {
    const langs = await gh(`/repos/${fullName}/languages`);
    return Object.keys(langs);
  } catch {
    return [];
  }
}
