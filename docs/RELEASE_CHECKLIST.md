# Release checklist

- [ ] `npm ci` succeeds in a clean checkout.
- [ ] Lint, format, type checks, coverage, E2E, and production build pass.
- [ ] All three bundled examples generate real reviewable artifacts.
- [ ] Coverage meets configured thresholds.
- [ ] Demo screenshot comes from the current product UI.
- [ ] Release archives unpack and pass the packaged smoke check.
- [ ] `SHA256SUMS.txt` matches every release asset.
- [ ] Secret and unfinished-marker scans pass.
- [ ] Worktree is clean and version values agree.
- [ ] Author, committer, shortlog, GitHub contributors, and trailers contain only KanadeK.
- [ ] GitHub Actions are green.
- [ ] Pages contains synthetic data only.
- [ ] `v0.1.0` and the GitHub Release point to the accepted commit.
