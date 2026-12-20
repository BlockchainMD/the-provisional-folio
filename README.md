# The Provisional Folio

[Read the publication](https://provisionalfolio.web.app/) · [Research archive](https://provisionalfolio.web.app/archive/) · [Editorial standards](https://provisionalfolio.web.app/standards/) · [Exchange](https://provisionalfolio.web.app/exchange/)

Independent discoveries. Open to scrutiny.

An ad-free, static research journal. The permanent record is the Git history plus individually addressable version directories. The hosted site serves pre-rendered HTML and supporting files. Reading requires no login. The private editor runs locally under the Google project owner's account. No generative service is connected to the reading site.

## Publishing with Codex

Read [AGENTS.md](AGENTS.md) for the reusable prompt, review rubric and editorial gates. See the [launch review](editorial/launch-review.md) for the design decisions, tests and limits. A person must accept responsibility for the work and authorize the release. Keep the private working folder off shared and public storage.

Requirements are Node 24 or newer, npm, Python 3.10+, stable Google Chrome, Git and curl. The owner uses the Google Cloud CLI and GitHub CLI. The normal build needs no cloud credentials.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run check
node tests/layout.mjs
python3 scripts/check.py --external
```

### Private editorial desk

From the owner's Mac run `npm run admin`. A verified Google Cloud project owner opens a one-hour session in a browser on a random loopback port. Sign in with `gcloud auth login` if the existing Google session has expired. The application checks the active account against direct owner bindings. Session access stays in memory. Reloading requires a fresh launch. Close the terminal to end the server. Never expose this service through a tunnel or a public port.

Create or reopen a draft, use the structured fields or advanced JSON and edit Markdown, review the preview and save. The Letters button opens the private moderation queue. It is deliberately separate from the public website. Files are kept under .private with restrictive permissions. Keep the machine and backups encrypted. The local editor is designed for a trusted single-user machine. The first preview of a new manuscript is for composition. The production build is authoritative for final typesetting.

### CLI equivalents

```sh
npm run folio -- backup
npm run folio -- new short-slug
# Edit .private/drafts/short-slug/article.json and body.md. Add media there.
npm run folio -- validate short-slug
npm run folio -- publish short-slug
npm run folio -- revise short-slug
```

For a timed release set the article date to the desired UTC date and use `npm run folio -- schedule short-slug 2027-06-20T12:00:00Z` with the actual timestamp. Run `npm run folio -- watch` in a private session on the signed-in machine. The scheduler checks once per minute, refuses altered drafts and catches up on its next run. It depends on this machine staying available. Move a queue file out of .private/queue to cancel. Public GitHub schedules would expose future manuscripts.

### Data model

- site.json holds the identity, hostname, supported subjects, status terms and publication types. The archive lists populated subjects. Source is in articles/slug/vN. Public assets are copied from public. Private administrative UI files live in editorial, alongside policy copy. Scripts render HTML, PDFs, RSS, Atom, Schema.org metadata, contributor and subject indexes, citations and a sitemap. Scripts and templates are public. The inbox, local sessions and draft data are private.
- See [article schema](templates/article.schema.json), [review form](templates/review.json), [article template](templates/body.md) and [private review rubric](templates/review-report.md). A reviewer's role label is a critical perspective only. Authors are distinguished from initiators. The two inaugural studies use title-led citations with Jonathan S. Rouwhorst credited as project initiator, consistent with the source records.
- Use headings, tables, fenced language blocks, inline dollar math, double-dollar display math and local media paths. HTML and arbitrary executable embeds are disabled. Use `:::audio clip.mp3 Accessible description` and `:::video film.mp4 Accessible description` on separate lines. Supply descriptions, transcripts and captions where applicable. Use `![Meaningful description](media/figure.png)`. Supplements may include CSV, TSV, PDF, JSON, ZIP, ABC, MusicXML, MIDI or code. The per-file limit is 25 MB. Review contents before adding. Put a cover and its alt in article.json or omit both.
- Fenced `abc` music is rendered locally by abcjs. A fenced `chart` block accepts JSON with a caption and rows of label and nonnegative value pairs. Native charts, tables and images provide static alternatives. Custom simulations require reviewed changes to scripts/content.mjs and public/app.js. Never accept arbitrary JavaScript from a submission. Shared concept strings drive the Frontier graph and related articles. Set `related` to an array of article slugs for an explicit connection.
- Journal URLs are /research/slug/ and /research/slug/vN/. Each version has article.json, body.md, paper.pdf, cite.bib, cite.ris and the original supplements. Tags use slug-vN. The source snapshot is immutable. HTML and PDFs can receive layout and safety changes, and history warnings follow the latest status. Critical changes to the findings need a new version.

## Infrastructure

Firebase Hosting serves the user site provisionalfolio in the dedicated unbilled Google project identified in site.json. The immutable internal project ID retains the original working title. The display name and public site use the Folio title. Deployment uses GitHub Actions on main, short-lived OIDC credentials and a hosting-only service account. The provider restricts trust to the owner ID, numeric repository ID, main branch, release workflow and allowed events. There is no repository service key. See [release workflow](.github/workflows/release.yml), [hosting headers](hosting.json) and [deployment script](scripts/deploy.py). Install no secret in the website.

Firestore stores submitted text only. [Rules](firestore.rules) allow one schema-constrained create per 20-second server bucket. No public list, read, update or delete. Google IAM allows the owner to moderate. Deploy rule changes separately from the owner console and retest with `python3 tests/inbox.py`. This live test creates and then removes its own marked entry. Do not run during heavy traffic. `node tests/owner.mjs` checks Google owner access, anonymous denial and the draft editor. Never run owner-only tests on hosted CI.

## Recovery

1. Run `npm run folio -- backup`. It writes a verified Git bundle and private draft and queue copies in a new .private/backup-* directory. Copy that directory to encrypted offline storage. Git captures commits, branches and tags, excluding uncommitted edits. A backup is private even when the repository is public. Letters remain separate in Firestore. Do not export them into source history.
2. Use `npm run folio -- restore .private/backup-NUMBER /new/location` from a checkout with dependencies. An existing destination is refused. A standalone bundle also works with `git clone history.bundle /new/location`. Restore private subfolders only on a trusted machine. Check queued releases before starting the watcher.
3. Run `git fsck`, `npm ci --ignore-scripts`, the build and the tests. Check remotes and history before pushing. To recover a hosting outage select a known good release in Firebase Hosting or run the release workflow on verified main. Owner emergency deployment uses `python3 scripts/deploy.py` after local build and checks. Prefer a corrective release for scholarly errors. A rollback can temporarily hide later versions.
4. For migration deploy dist unchanged to a host supporting directory index files, HTTPS and equivalent security headers. Change the origin in site.json, update print URL handling and redeploy. Keep permanent paths and redirect prior hosts where possible. Configure DNS only when authorized. Keep the Firestore contract or replace both form and owner adapter together. A change of GitHub repository requires new OIDC trust settings.

## Archival policy

Do not auto-deposit the inaugural work. See the [Zenodo AI policy](https://support.zenodo.org/help/en-gb/13-policies/227-what-is-your-usage-policy-for-generative-ai-for-depositors). For eligible future work the optional `deposit` CLI subcommand exports a private metadata draft when the human research basis and archival rights are documented under evidence.humanResearch and evidence.archiveRights. Verify current eligibility, identities, licenses and consent. An actual deposit needs separate approval. Add a DOI only after checking its landing record against the exact version and documenting the evidence. Public release does not guarantee a DOI or search indexing.

## Rights

The project uses no blanket open license. The Chopin adaptation and its research materials follow CC BY-NC-SA 4.0. The Beethoven edition distinguishes OpenScore CC0 material and ABC-derived CC BY-NC-SA material. See each edition and its original package for attribution. AI-generated editorial illustrations are distinct from the evidence. Bundled fonts, KaTeX and abcjs carry their license files. Other rights are reserved by their respective owners.
