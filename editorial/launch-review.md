# Launch review · 20 December 2026

Scope includes two public adaptations and the platform serving them. These are internal checks conducted with Codex. No external security certification, scientific peer review or independent replication is implied.

## Editorial decisions

The public title is The Provisional Folio. An existing publication uses [Provisional Record](https://provisionalrecord.com/). Searches for the replacement title and its concatenated domain stem did not turn up a competing publication. That is a distinctiveness screen, without legal clearance.

We took three lessons from other approaches. [eLife’s public reviews](https://elifesciences.org/inside-elife/14e77604/elife-s-new-model-introducing-reviewed-preprints) make the assessment legible beside a paper. Here the available assessment is explicitly an internal AI critique, with evidence requirements for any stronger status. [OSF’s moderation policies](https://help.osf.io/article/691-preprint-moderation-policies) show the importance of eligibility and accountability. Our narrow initial remit permits transparent adaptations of publicly available AI-assisted material with a human release mandate. [GitHub](https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content?featured_on=talkpython) supplies inspectable history and source archives, while the hosted article supplies context, human-readable caveats and a private route for objections. A Git tag is insufficient evidence of independent archival acceptance.

The first two original records credit Jonathan S. Rouwhorst as project initiator. We have kept that role in the byline, contribution statements and title-led citations. We did not infer a human author from a project credit. This may limit recognition by [Google Scholar](https://scholar.google.com/intl/en-US/scholar/inclusion.html). For manuscripts with genuine named authors the export includes citation_author tags, author fields in BibTeX and RIS, and structured author data. Only add that role on evidence.

## Challenges and outcomes

| Challenge | Test or disposition |
| --- | --- |
| Would a reader infer broad Chopin replication? | The extension’s 51.6% and the failed three-way correction are explicit. Git-verified source inputs regenerated the main, bar and audit tables. No claim of independent replication or a perception experiment. |
| Would a count of starts imply melody or intent? | Beethoven’s two complete constructions are distinguished from their finales. The meter restriction and failed shorthand interpretation remain visible. Reran the reduced data and assertion suite. A full fresh transcription remains open. |
| Could an unsupported status be promoted? | Missing authority, a hold, an unsupported peer-review label and a premature release fail tests. Human factual review is still necessary. The schema cannot verify the truth of a statement. |
| Are unpublished drafts exposed? | Public release scope is dist only. The live service returned 404 for private, repository and editor paths. Drafts live outside the release tree. The owner desk rejects absent credentials and cross-origin requests. |
| Is correspondence private? | The live form delivered a marked test entry. Public list, read, overwrite and delete attempts were denied. The owner read the test and deleted only that entry. An initial inbox ordering query needed an index. Default pagination passed on retest. |
| Could scripts run through submitted prose? | Raw HTML is disabled. Images must be local, executable supplements are excluded from inline embeds, and scripts are restricted to the same origin. Media and third-party code still need human inspection before release. |
| Are revisions recoverable? | A temporary clean repository exercised draft creation, two local releases, scheduling without early publication, backup and restoration to a fresh directory. Existing restore destinations were refused. CI checks the source history for changes to existing editions. |
| Are links and reading modes functional? | The launch check covered 24 HTML documents including the error page, 812 internal references, 13 external destinations and 136 distinct network checks. Chromium tests covered 320, 390, 768 and 1,380 pixel widths, theme switching, navigation, search, both figures, audio decoding and both PDFs. Two redirects rejected automation. Direct Cambridge and Crossref destinations passed. |
| Does the publication run without a computer at home? | Static pages, downloads and inbox intake remain available on Google infrastructure while the Mac is off. Administration, moderation and the optional local scheduler require the owner's machine. Official [Firebase Hosting limits](https://firebase.google.com/docs/hosting/usage-quotas-pricing) apply. |

## Boundaries to monitor

The system treats trusted main-branch maintainers as release authorities. Keep access narrow, protect both Google and GitHub sign-in, and review changes to the deployment workflow. The Google principal can publish Hosting content and cannot read letters through its Hosting role. Publication by a compromised maintainer could still replace the public submission form. Review form changes carefully.

The create-only queue limits total intake, which also means two people writing in the same 20-second interval can collide. A determined spammer could cause congestion. If abuse grows, close intake temporarily through Firestore rules, preserve legitimate letters and reconsider abuse controls before reopening. Monitor quota and resolve the queue promptly. No consumption billing is enabled. Archive metadata export stays local because [Zenodo's AI policy](https://support.zenodo.org/help/en-gb/13-policies/227-what-is-your-usage-policy-for-generative-ai-for-depositors) requires a verifiable basis in human-conducted research.

The tests cover current Chromium and automated checks. They do not establish full assistive technology coverage, cross-browser equivalence or protection from all misuse. The original studies remain exploratory.
