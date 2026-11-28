// Project feed for /projects/, pulled automatically from the GitHub API.
// Renders into the page's <div id="log-entries"> element.

// ---------------------------------------------------------------
// GitHub username the feed pulls repos from.
// ---------------------------------------------------------------
const GITHUB_USERNAME = "dustinransom";

// ---------------------------------------------------------------
// Repos to hide from the feed (the site itself, profile readme, etc).
// Add more repo names here (lowercase, exact match) if you want to
// exclude something else from ever showing up.
// ---------------------------------------------------------------
const HIDDEN_REPOS = new Set([
  `${GITHUB_USERNAME.toLowerCase()}.github.io`,
  GITHUB_USERNAME.toLowerCase()
]);

// ---------------------------------------------------------------
// OPTIONAL "what I learned" notes.
// To add one, create a file named exactly NOTE.txt in the root of
// that project's repo, with your note as plain text inside it.
// The site fetches it automatically -- no editing here required.
// If a repo has no NOTE.txt, that part of the entry is just skipped.
// ---------------------------------------------------------------
const NOTE_FILENAME = "NOTE.txt";

// ---------------------------------------------------------------
// OPTIONAL display names. By default a repo's title is built from
// its name ("my-cool-app" -> "My Cool App"). Add an entry here
// (repo name in lowercase -> title) to override that.
// ---------------------------------------------------------------
const DISPLAY_NAMES = {
  "silenceofthedrams": "Silence of the Drams"
};

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function formatMonthYear(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function titleCaseFromRepoName(name) {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

async function fetchNote(repo) {
  const branch = repo.default_branch || "main";
  const url = "https://raw.githubusercontent.com/" + GITHUB_USERNAME + "/" + repo.name + "/" + branch + "/" + NOTE_FILENAME;
  try {
    const res = await fetch(url);
    if (!res.ok) return null; // no NOTE.txt in this repo -- that's fine
    const text = await res.text();
    return text.trim() || null;
  } catch {
    return null;
  }
}

function renderEntry(repo, note) {
  const title = DISPLAY_NAMES[repo.name.toLowerCase()] || titleCaseFromRepoName(repo.name);
  const date = formatMonthYear(repo.created_at);
  const description = repo.description
    ? escapeHtml(repo.description)
    : "No description yet -- add one in the repo's GitHub settings.";

  return `
    <div class="entry">
      <span class="entry-date">${date}</span>
      <h3>${escapeHtml(title)}</h3>
      <p>${description}</p>
      ${note ? `<div class="learned"><strong>What I learned:</strong> ${escapeHtml(note)}</div>` : ""}
      <a class="repo-link" href="${repo.html_url}" target="_blank" rel="noopener">View on GitHub &rarr;</a>
    </div>
  `;
}

async function loadLog() {
  const container = document.getElementById("log-entries");
  if (!container) return;

  try {
    const res = await fetch(
      "https://api.github.com/users/" + GITHUB_USERNAME + "/repos?sort=created&direction=desc&per_page=100"
    );
    if (!res.ok) throw new Error("GitHub API returned " + res.status);
    const repos = await res.json();

    const visible = repos.filter(r => !HIDDEN_REPOS.has(r.name.toLowerCase()));

    if (visible.length === 0) {
      container.innerHTML = '<p class="log-status">Nothing here yet -- check back soon.</p>';
      return;
    }

    // Fetch each repo's optional NOTE.txt in parallel, then render once all are back.
    const entries = await Promise.all(
      visible.map(async repo => renderEntry(repo, await fetchNote(repo)))
    );

    container.innerHTML = entries.join("");
  } catch (err) {
    container.innerHTML = '<p class="log-status">Could not load projects right now -- check back later.</p>';
    console.error(err);
  }
}

loadLog();
