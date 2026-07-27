"use client";

import {
  BracketsCurly,
  CheckCircle,
  Database,
  DownloadSimple,
  FileArrowUp,
  FileText,
  FloppyDisk,
  GitBranch,
  ListChecks,
  LockKey,
  Play,
  Quotes,
  ShieldCheck,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createProjectRepository,
  downloadProjectZip,
  readNotesFile,
  type ProjectRepository,
  type ProjectSummary,
} from "@/adapters";
import {
  generateProject,
  renameEntity,
  renderNavigationMermaid,
  updateFormFieldDraft,
  updateIssueDraft,
  updatePageDraft,
  type Evidence,
  type Project,
} from "@/domain";

import { MarkdownPreview } from "./MarkdownPreview";
import { MermaidDiagram } from "./MermaidDiagram";

export interface WorkbenchExample {
  id: string;
  label: string;
  notes: string;
}

interface WorkbenchProps {
  examples: WorkbenchExample[];
  initialProject: Project;
  readOnlyDemo: boolean;
}

type ArtifactTab = "prototype" | "schema" | "tickets" | "evidence";

const artifactTabs: Array<{
  id: ArtifactTab;
  label: string;
  icon: typeof FileText;
}> = [
  { id: "prototype", label: "Prototype", icon: FileText },
  { id: "schema", label: "Schema", icon: BracketsCurly },
  { id: "tickets", label: "Tickets", icon: ListChecks },
  { id: "evidence", label: "Evidence", icon: Quotes },
];

function DraftField({
  label,
  value,
  onCommit,
  multiline = false,
  testId,
}: {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  multiline?: boolean;
  testId?: string;
}) {
  const [error, setError] = useState("");

  const commit = (draft: string, reset: () => void) => {
    if (!draft.trim()) {
      reset();
      setError(`${label} cannot be empty.`);
      return;
    }
    try {
      onCommit(draft.trim());
      setError("");
    } catch (reason) {
      reset();
      setError(reason instanceof Error ? reason.message : `${label} could not be updated.`);
    }
  };

  return (
    <label className="draft-field">
      <span>{label}</span>
      {multiline ? (
        <textarea
          key={value}
          defaultValue={value}
          rows={3}
          onBlur={(event) =>
            commit(event.currentTarget.value, () => {
              event.currentTarget.value = value;
            })
          }
          data-testid={testId}
        />
      ) : (
        <input
          key={value}
          defaultValue={value}
          onBlur={(event) =>
            commit(event.currentTarget.value, () => {
              event.currentTarget.value = value;
            })
          }
          data-testid={testId}
        />
      )}
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  );
}

function EvidenceTags({ evidence, inferred }: { evidence: Evidence[]; inferred: boolean }) {
  return (
    <div className="evidence-tags" aria-label={inferred ? "Inference" : "Source evidence"}>
      {inferred ? <span className="inference-tag">Inference</span> : null}
      {evidence.map((item) => (
        <span className="source-tag" key={item.sentenceId}>
          L{item.line}
        </span>
      ))}
    </div>
  );
}

function PanelHeading({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="panel-heading">
      <div className="panel-heading-icon">{icon}</div>
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}

export function Workbench({ examples, initialProject, readOnlyDemo }: WorkbenchProps) {
  const [notes, setNotes] = useState(examples[0]?.notes ?? "");
  const [project, setProject] = useState(initialProject);
  const [activeTab, setActiveTab] = useState<ArtifactTab>("prototype");
  const [selectedPageId, setSelectedPageId] = useState(initialProject.pages[0]?.id ?? "");
  const [selectedExampleId, setSelectedExampleId] = useState(examples[0]?.id ?? "");
  const [status, setStatus] = useState({
    kind: "success" as "success" | "error" | "neutral",
    message: "Synthetic refund example is ready.",
  });
  const [repository, setRepository] = useState<ProjectRepository>();
  const [savedProjects, setSavedProjects] = useState<ProjectSummary[]>([]);

  const activePage = project.pages.find((page) => page.id === selectedPageId) ?? project.pages[0];
  const diagram = useMemo(() => renderNavigationMermaid(project), [project]);
  const generatedItems = useMemo(
    () => [
      ...project.roles,
      ...project.objects,
      ...project.actions,
      ...project.constraints,
      ...project.openQuestions,
      ...project.pages,
      ...project.issues,
    ],
    [project],
  );

  useEffect(() => {
    if (readOnlyDemo) return;
    let disposed = false;
    let openedRepository: ProjectRepository | undefined;

    void createProjectRepository()
      .then(async (nextRepository) => {
        openedRepository = nextRepository;
        if (disposed) {
          nextRepository.close();
          return;
        }
        setRepository(nextRepository);
        setSavedProjects(await nextRepository.list());
      })
      .catch((reason) => {
        if (!disposed) {
          setStatus({
            kind: "error",
            message:
              reason instanceof Error ? reason.message : "Browser storage could not be opened.",
          });
        }
      });

    return () => {
      disposed = true;
      openedRepository?.close();
    };
  }, [readOnlyDemo]);

  const regenerate = (nextNotes: string, message: string) => {
    try {
      const nextProject = generateProject(nextNotes);
      setProject(nextProject);
      setSelectedPageId(nextProject.pages[0]?.id ?? "");
      setActiveTab("prototype");
      setStatus({ kind: "success", message });
    } catch (reason) {
      setStatus({
        kind: "error",
        message: reason instanceof Error ? reason.message : "Notes could not be parsed.",
      });
    }
  };

  const chooseExample = (example: WorkbenchExample) => {
    setSelectedExampleId(example.id);
    setNotes(example.notes);
    const nextProject = generateProject(example.notes, {
      now: () => "2026-07-23T00:00:00.000Z",
    });
    setProject(nextProject);
    setSelectedPageId(nextProject.pages[0]?.id ?? "");
    setActiveTab("prototype");
    setStatus({ kind: "success", message: `${example.label} example loaded.` });
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = await readNotesFile(file);
      setNotes(imported);
      setSelectedExampleId("");
      regenerate(imported, `${file.name} imported and generated.`);
    } catch (reason) {
      setStatus({
        kind: "error",
        message: reason instanceof Error ? reason.message : "File import failed.",
      });
    } finally {
      event.target.value = "";
    }
  };

  const saveProject = async () => {
    if (readOnlyDemo) {
      setStatus({
        kind: "neutral",
        message: "The public demo is session-only. Run locally to use IndexedDB persistence.",
      });
      return;
    }
    if (!repository) {
      setStatus({ kind: "error", message: "Browser storage is still initializing." });
      return;
    }
    try {
      await repository.save(project);
      setSavedProjects(await repository.list());
      setStatus({ kind: "success", message: "Project saved to this browser." });
    } catch (reason) {
      setStatus({
        kind: "error",
        message: reason instanceof Error ? reason.message : "Project could not be saved.",
      });
    }
  };

  const loadProject = async (id: string) => {
    if (!repository) return;
    const loaded = await repository.get(id);
    if (!loaded) {
      setStatus({ kind: "error", message: "The saved project no longer exists." });
      return;
    }
    setProject(loaded);
    setNotes(loaded.source.redactedText);
    setSelectedPageId(loaded.pages[0]?.id ?? "");
    setSelectedExampleId("");
    setStatus({ kind: "success", message: `${loaded.title} loaded from this browser.` });
  };

  const removeProject = async (id: string) => {
    if (!repository) return;
    await repository.remove(id);
    setSavedProjects(await repository.list());
    setStatus({ kind: "neutral", message: "Saved project removed from this browser." });
  };

  const exportProject = () => {
    try {
      downloadProjectZip(project);
      setStatus({ kind: "success", message: "Export ZIP created from the current project." });
    } catch (reason) {
      setStatus({
        kind: "error",
        message: reason instanceof Error ? reason.message : "Export failed.",
      });
    }
  };

  const moveArtifactTab = (event: KeyboardEvent<HTMLButtonElement>, tabIndex: number) => {
    const keyOffsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    let nextIndex = tabIndex;
    if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = artifactTabs.length - 1;
    else if (event.key in keyOffsets) {
      nextIndex = (tabIndex + keyOffsets[event.key]! + artifactTabs.length) % artifactTabs.length;
    } else {
      return;
    }
    event.preventDefault();
    const nextTab = artifactTabs[nextIndex]!;
    setActiveTab(nextTab.id);
    document.getElementById(`tab-${nextTab.id}`)?.focus();
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="#workbench" aria-label="Meeting Mocker home">
          <span className="brand-mark">MM</span>
          <span>
            <strong>Meeting Mocker</strong>
            <small>Notes to product draft</small>
          </span>
        </a>
        <div className="header-trust">
          <ShieldCheck size={18} weight="bold" aria-hidden="true" />
          <span>Local parsing. No AI service.</span>
        </div>
        <div className="header-actions">
          <button
            className="button secondary"
            type="button"
            onClick={saveProject}
            disabled={!readOnlyDemo && !repository}
          >
            <FloppyDisk size={18} aria-hidden="true" />
            Save local
          </button>
          <button
            className="button primary"
            type="button"
            onClick={exportProject}
            data-testid="export-project"
          >
            <DownloadSimple size={18} aria-hidden="true" />
            Export ZIP
          </button>
        </div>
      </header>

      <main id="workbench" className="workbench">
        <section className="source-panel" aria-labelledby="source-heading">
          <div className="source-intro">
            <div>
              <p className="section-label">Source notes</p>
              <h1 id="source-heading">Make the meeting testable.</h1>
              <p>
                Paste notes or start with a synthetic workflow. Explicit rules build the first
                product draft.
              </p>
            </div>
            <div className="privacy-stamp">
              <LockKey size={20} aria-hidden="true" />
              <span>{project.redactions.length} sensitive value(s) redacted</span>
            </div>
          </div>

          <div className="example-picker" aria-label="Synthetic examples">
            {examples.map((example) => (
              <button
                type="button"
                key={example.id}
                className={selectedExampleId === example.id ? "selected" : ""}
                onClick={() => chooseExample(example)}
                aria-pressed={selectedExampleId === example.id}
                data-testid={`example-${example.id}`}
              >
                {example.label}
              </button>
            ))}
          </div>

          <label className="notes-editor">
            <span>Markdown or plain text</span>
            <textarea
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                setSelectedExampleId("");
              }}
              spellCheck="true"
              data-testid="notes-input"
            />
            <small>{notes.length.toLocaleString()} / 100,000 characters</small>
          </label>

          <div className="source-actions">
            <label className="button secondary file-button">
              <FileArrowUp size={18} aria-hidden="true" />
              Import file
              <input
                type="file"
                accept=".md,.markdown,.txt,text/plain,text/markdown"
                onChange={importFile}
              />
            </label>
            <button
              className="button primary generate-button"
              type="button"
              onClick={() => regenerate(notes, "Artifacts regenerated from the current notes.")}
              data-testid="generate-project"
            >
              <Play size={18} weight="fill" aria-hidden="true" />
              Generate artifacts
            </button>
          </div>

          <div className={`status-message ${status.kind}`} role="status" aria-live="polite">
            {status.kind === "error" ? (
              <WarningCircle size={18} weight="fill" aria-hidden="true" />
            ) : (
              <CheckCircle size={18} weight="fill" aria-hidden="true" />
            )}
            {status.message}
          </div>

          <details className="source-preview">
            <summary>Preview parsed Markdown</summary>
            <MarkdownPreview markdown={notes} />
          </details>

          {!readOnlyDemo && savedProjects.length > 0 ? (
            <div className="saved-projects">
              <div className="saved-heading">
                <Database size={19} aria-hidden="true" />
                <h2>Saved in this browser</h2>
              </div>
              <ul>
                {savedProjects.map((saved) => (
                  <li key={saved.id}>
                    <button
                      data-testid="saved-project-item"
                      type="button"
                      onClick={() => void loadProject(saved.id)}
                    >
                      <strong>{saved.title}</strong>
                      <span>
                        {saved.pageCount} pages, {saved.issueCount} tickets
                      </span>
                    </button>
                    <button
                      className="icon-button"
                      type="button"
                      onClick={() => void removeProject(saved.id)}
                      aria-label={`Delete ${saved.title}`}
                    >
                      <Trash size={17} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section className="artifact-panel" aria-label="Generated artifacts">
          <div className="project-heading">
            <div>
              <p className="section-label">Generated project</p>
              <h2 data-testid="project-title">{project.title}</h2>
            </div>
            <div className="project-safety">
              {project.openQuestions.length > 0 ? (
                <span className="question-count">{project.openQuestions.length} unresolved</span>
              ) : (
                <span className="resolved-count">No unresolved questions</span>
              )}
            </div>
          </div>

          <dl className="project-stats">
            <div>
              <dt>Roles</dt>
              <dd>{project.roles.length}</dd>
            </div>
            <div>
              <dt>Objects</dt>
              <dd>{project.objects.length}</dd>
            </div>
            <div>
              <dt>Actions</dt>
              <dd>{project.actions.length}</dd>
            </div>
            <div>
              <dt>Pages</dt>
              <dd>{project.pages.length}</dd>
            </div>
            <div>
              <dt>Tickets</dt>
              <dd>{project.issues.length}</dd>
            </div>
          </dl>

          <div className="artifact-tabs" role="tablist" aria-label="Artifact views">
            {artifactTabs.map((tab, tabIndex) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={activeTab === tab.id ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => moveArtifactTab(event, tabIndex)}
                  data-testid={`tab-${tab.id}`}
                >
                  <Icon size={18} aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            className="artifact-content"
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
          >
            {activeTab === "prototype" && activePage ? (
              <div className="prototype-view">
                <PanelHeading
                  title="Low-fidelity prototype"
                  description="The rendered mock uses the same model as schemas and tickets."
                  icon={<FileText size={22} aria-hidden="true" />}
                />
                <div className="prototype-layout">
                  <div className="prototype-stage">
                    <nav className="mock-navigation" aria-label="Generated prototype pages">
                      {project.pages.map((page) => (
                        <button
                          type="button"
                          key={page.id}
                          className={activePage.id === page.id ? "active" : ""}
                          onClick={() => setSelectedPageId(page.id)}
                          data-testid={`prototype-page-${page.route.slice(1)}`}
                        >
                          {page.navigationLabel}
                        </button>
                      ))}
                    </nav>
                    <div className="mock-window" data-testid="prototype-window">
                      <div className="mock-window-header">
                        <span>Product draft</span>
                        <code>{activePage.route}</code>
                      </div>
                      <div className="mock-page">
                        <h3>{activePage.title}</h3>
                        <p>{activePage.description}</p>
                        {activePage.form ? (
                          <form onSubmit={(event) => event.preventDefault()}>
                            {activePage.form.fields.map((field) => (
                              <label key={field.id}>
                                <span>
                                  {field.label}
                                  {field.required ? <sup>Required</sup> : null}
                                </span>
                                {field.inputType === "textarea" ? (
                                  <textarea readOnly value="" aria-label={field.label} />
                                ) : (
                                  <input
                                    type={field.inputType}
                                    readOnly={field.inputType !== "file"}
                                    disabled={field.inputType === "file"}
                                    value={field.inputType === "file" ? undefined : ""}
                                    aria-label={field.label}
                                  />
                                )}
                              </label>
                            ))}
                            <button type="button" disabled>
                              {activePage.form.submitLabel}
                            </button>
                          </form>
                        ) : (
                          <div className="mock-empty">
                            <GitBranch size={26} aria-hidden="true" />
                            <span>This review page is driven by the extracted workflow.</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <aside className="draft-editor">
                    <h3>Edit this page</h3>
                    <DraftField
                      label="Page title"
                      value={activePage.title}
                      onCommit={(value) =>
                        setProject((current) =>
                          updatePageDraft(current, activePage.id, { title: value }),
                        )
                      }
                      testId="edit-page-title"
                    />
                    <DraftField
                      label="Navigation label"
                      value={activePage.navigationLabel}
                      onCommit={(value) =>
                        setProject((current) =>
                          updatePageDraft(current, activePage.id, {
                            navigationLabel: value,
                          }),
                        )
                      }
                    />
                    <DraftField
                      label="Page purpose"
                      value={activePage.description}
                      multiline
                      onCommit={(value) =>
                        setProject((current) =>
                          updatePageDraft(current, activePage.id, { description: value }),
                        )
                      }
                    />
                    <EvidenceTags evidence={activePage.evidence} inferred={activePage.inferred} />
                  </aside>
                </div>
              </div>
            ) : null}

            {activeTab === "schema" ? (
              <div className="schema-view">
                <PanelHeading
                  title="Editable product schema"
                  description="Change a source-backed object and dependent mock and ticket text updates."
                  icon={<BracketsCurly size={22} aria-hidden="true" />}
                />
                <section className="diagram-section">
                  <h3>Navigation</h3>
                  <MermaidDiagram chart={diagram} />
                </section>
                <div className="schema-columns">
                  <section>
                    <h3>Roles</h3>
                    {project.roles.map((role) => (
                      <div className="schema-row" key={role.id}>
                        <DraftField
                          label="Role"
                          value={role.label}
                          onCommit={(value) =>
                            setProject((current) => renameEntity(current, role.id, value))
                          }
                        />
                        <EvidenceTags evidence={role.evidence} inferred={role.inferred} />
                      </div>
                    ))}
                  </section>
                  <section>
                    <h3>Objects</h3>
                    {project.objects.map((object, objectIndex) => (
                      <div className="schema-row" key={object.id}>
                        <DraftField
                          label="Object"
                          value={object.label}
                          onCommit={(value) =>
                            setProject((current) => renameEntity(current, object.id, value))
                          }
                          testId={objectIndex === 0 ? "edit-primary-object" : undefined}
                        />
                        <EvidenceTags evidence={object.evidence} inferred={object.inferred} />
                      </div>
                    ))}
                  </section>
                </div>
                <section className="form-schema">
                  <h3>Page and form fields</h3>
                  {project.pages
                    .filter((page) => page.form)
                    .map((page) => (
                      <div className="form-schema-group" key={page.id}>
                        <div>
                          <strong>{page.title}</strong>
                          <code>{page.route}</code>
                        </div>
                        <div className="field-grid">
                          {page.form?.fields.map((field) => (
                            <div className="schema-row" key={field.id}>
                              <DraftField
                                label={field.inputType}
                                value={field.label}
                                onCommit={(value) =>
                                  setProject((current) =>
                                    updateFormFieldDraft(current, page.id, field.id, value),
                                  )
                                }
                              />
                              <EvidenceTags evidence={field.evidence} inferred={field.inferred} />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </section>
                <section className="open-questions">
                  <h3>Unresolved questions</h3>
                  {project.openQuestions.map((question) => (
                    <div className="question-row" key={question.id}>
                      <WarningCircle size={20} weight="fill" aria-hidden="true" />
                      <DraftField
                        label="Open question"
                        value={question.label}
                        multiline
                        onCommit={(value) =>
                          setProject((current) => renameEntity(current, question.id, value))
                        }
                      />
                      <span>Not confirmed</span>
                    </div>
                  ))}
                </section>
              </div>
            ) : null}

            {activeTab === "tickets" ? (
              <div className="tickets-view">
                <PanelHeading
                  title="Ticket and acceptance drafts"
                  description="Each statement remains editable and linked to its source sentences."
                  icon={<ListChecks size={22} aria-hidden="true" />}
                />
                <div className="ticket-list">
                  {project.issues.map((issue, issueIndex) => (
                    <article className="ticket" key={issue.id}>
                      <div className="ticket-header">
                        <span className={`priority ${issue.priority}`}>{issue.priority}</span>
                        <EvidenceTags evidence={issue.evidence} inferred={issue.inferred} />
                      </div>
                      <DraftField
                        label="Ticket title"
                        value={issue.title}
                        onCommit={(value) =>
                          setProject((current) =>
                            updateIssueDraft(current, issue.id, { title: value }),
                          )
                        }
                        testId={issueIndex === 0 ? "edit-first-ticket-title" : undefined}
                      />
                      <DraftField
                        label="Description"
                        value={issue.description}
                        multiline
                        onCommit={(value) =>
                          setProject((current) =>
                            updateIssueDraft(current, issue.id, { description: value }),
                          )
                        }
                      />
                      <div className="acceptance-grid">
                        {(["given", "when", "then"] as const).map((part) => (
                          <DraftField
                            key={part}
                            label={part.charAt(0).toUpperCase() + part.slice(1)}
                            value={issue.acceptance[part]}
                            multiline
                            onCommit={(value) =>
                              setProject((current) =>
                                updateIssueDraft(current, issue.id, { [part]: value }),
                              )
                            }
                            testId={
                              issueIndex === 0 && part === "then"
                                ? "edit-first-ticket-then"
                                : undefined
                            }
                          />
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            {activeTab === "evidence" ? (
              <div className="evidence-view">
                <PanelHeading
                  title="Evidence ledger"
                  description="Source text is immutable. Edits affect drafts, not the record of what was said."
                  icon={<Quotes size={22} aria-hidden="true" />}
                />
                <div className="evidence-layout">
                  <section>
                    <h3>Source sentences</h3>
                    <ol className="sentence-list">
                      {project.source.sentences.map((sentence) => (
                        <li key={sentence.id}>
                          <span>L{sentence.line}</span>
                          <p>{sentence.text}</p>
                        </li>
                      ))}
                    </ol>
                  </section>
                  <section>
                    <h3>Generated items</h3>
                    <ul className="generated-list">
                      {generatedItems.map((item) => (
                        <li key={item.id}>
                          <div>
                            <span>{item.kind}</span>
                            <strong>{item.label}</strong>
                          </div>
                          <EvidenceTags evidence={item.evidence} inferred={item.inferred} />
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="app-footer">
        <span>MIT licensed. Local-first by design.</span>
        <span>Rules are inspectable. Drafts require human review.</span>
      </footer>
    </div>
  );
}
