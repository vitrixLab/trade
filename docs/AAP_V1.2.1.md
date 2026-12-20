# Annotation Architecture Process (AAP)

**Document ID:** AAP-GEN-001  
**Revision:** V1.2.1  
**Revision type:** Consistency and conformance corrections  
**Scope:** General-purpose  
**Status:** Proposed operational specification  
**Baseline:** AAP V1.2 (historical: V1.1, V1.0)  
**Review input:** Review records in §16.5 (attribution verification pending)

V1.2.1 preserves V1.2's architecture and incorporates consistency corrections: `schema_version` in the record model; explicit approver conditions; normative reference-object structures for validation and conformance records; aligned negative-test mappings; split TC-16N cases; mandatory-field mapping by conformance level; recorded review inputs; and defined supersession authority. This specification is self-contained and technology-neutral.

## 1. Purpose

The Annotation Architecture Process (AAP) defines a reusable architecture and process for identifying, describing, referencing, connecting, verifying, and maintaining information across documents, systems, projects, and workflows. It makes information understandable, navigable, traceable, verifiable, and maintainable by humans and automated systems. AAP connects each information artifact to its meaning, authoritative source, revision, evidence, accountable actors, and associated decisions.

## 2. Scope and applicability

AAP applies to requirements, specifications, standards, tasks, work packages, project records, documents, datasets, research outputs, findings, defects, audit observations, source code, implementations, releases, tests, verification results, evidence, decisions, approvals, exceptions, actors, organizations, reviewers, and responsible roles.

It may be adopted in repositories, document-management systems, knowledge bases, research environments, quality-management processes, compliance workflows, and multi-agent systems. Organizations may extend the schema and conventions without removing mandatory core requirements.

The specification has four logical components: **AAP Core** (§§1–6), **AAP Record Model** (§§7–8), **AAP Validation Engine** (§§9–10), and **AAP Conformance Framework** (§§11–12). This document remains normative until a component is separately published and validly supersedes the corresponding sections under §7.2.

## 3. Normative language

- **MUST / MUST NOT:** mandatory / prohibited for applicable conformance.
- **SHOULD / SHOULD NOT:** recommended / discouraged unless a documented exception or justification exists.
- **MAY:** optional.

A requirement applies only within the implementation's declared scope and conformance level.

## 4. Core principles

1. **Identity:** Important artifacts MUST have stable identifiers within a declared namespace.
2. **Semantic clarity:** Identifiers MUST have human-readable descriptions.
3. **Source authority:** References MUST identify sources appropriate to the information's meaning and authority.
4. **Traceability:** Relevant relationships among requirements, work, evidence, and decisions MUST be explicit.
5. **Evidence integrity:** Claims MUST be distinguishable from plans, assumptions, opinions, and unverified statements.
6. **Accountability:** Artifact ownership and decision authority MUST be separately identifiable where applicable.
7. **Revision awareness:** Revision-sensitive references and evidence MUST identify the applicable revision.
8. **Consistency:** Annotation structures and status vocabularies MUST follow declared conventions.
9. **Auditability:** Material changes, verification outcomes, and decisions MUST preserve sufficient history.
10. **Human oversight:** Automated annotation MUST NOT imply human approval, authorization, or independent verification.

## 5. Architecture

### 5.1 Identity layer

Stable identifiers SHOULD be established for requirements and controls; tasks and work packages; documents and specifications; findings and defects; tests and evidence records; actors, organizations, and roles; decisions and approvals; and data objects.

Identifiers MUST be unique within their namespace and MUST NOT depend on mutable titles, display names, or storage locations. They SHOULD remain stable when artifacts are renamed or moved. If an identifier changes, the original MUST remain as an alias or link to its successor.

### 5.2 Semantic annotation layer

Each important identifier MUST have a concise description. Annotations SHOULD include name, description, artifact type, purpose, scope, responsible owner or role, lifecycle status, relationships, applicable revision, and claim classification when making factual or evaluative assertions.

Machine-readable identifiers MUST be preserved in source records, code, logs, and metadata. Human-readable explanations SHOULD accompany them in user-facing documentation.

### 5.3 Reference and source mapping layer

Every annotated artifact MUST identify its authoritative source when one exists. Preferred sources are:

| Information | Preferred authoritative source |
|---|---|
| Requirements | Approved requirements specification |
| Tasks | Authorized work register or project tracker |
| Findings | Original audit or defect record |
| Implementation | Revision-pinned source code or implementation record |
| Decisions | Accountable decision record |
| Verification | Exact test, review, or evidence record |
| Bibliographic claims | Identifiable publication or bibliographic record |

References MUST identify the relevant section, record, file, comment, revision, or other target precisely enough to resolve the intended material.

#### 5.3.1 Source precedence and conflict resolution

Each adopting organization MUST define authority rules. When sources conflict, implementations MUST identify conflicting claims and revisions; determine each source's declared authority, scope, owner, and effective date; apply the approved precedence policy; preserve both references and document the conflict; escalate unresolved conflicts; and mark affected annotations **UNRESOLVED** until an authorized disposition is recorded.

A newer timestamp alone MUST NOT override a formally authoritative source. Automated agents and annotation tools MUST NOT silently resolve material authority conflicts.

#### 5.3.2 Reference persistence

Persistence is a property of each reference object, not of the annotation record. Every reference—including `source`, each evidence item, each `validation_refs` item, and `conformance_assessment_ref`—MUST carry `persistence_class`.

| Class | Description | Examples |
|---|---|---|
| P1 — Persistent identifier | Designed for durable resolution | DOI, ISBN, registered persistent identifier |
| P2 — Revision-pinned reference | Identifies an immutable revision | Full commit SHA, versioned artifact identifier |
| P3 — Stable record reference | Durable managed-system record | Permanent issue or comment ID |
| P4 — Mutable location | May change | Branch URL, latest-document URL, mutable webpage |
| P5 — Unverified reference | Persistence or destination not established | Unchecked link, unresolved external reference |

P1 and P2 SHOULD be preferred. P3 MAY be used when stable and suitably retained. P4 MUST be supplemented by a revision, retrieval date, archived evidence, or equivalent identification when material claims depend on it. P5 MUST NOT be presented as verified evidence. A URL's existence does not establish authenticity, authority, or correctness.

#### 5.3.3 Bibliographic references

Bibliographic references MAY use recognized conventions, including DOI, ISBN, and applicable standards such as ISO 690. AAP does not prescribe a universal citation style; each adopting organization MUST declare any required bibliographic profile.

### 5.4 Evidence and provenance layer

Claims and reported outcomes MUST be connected to supporting evidence where verification is required. Evidence records SHOULD identify the evidence ID, source and origin, applicable artifact and revision, collection or execution date, verification method, responsible operator and reviewer, data classification, available integrity information, limitations and exclusions, and verification status.

Implementations MUST distinguish: synthetic from historical data; historical from live observations; proposed from implemented functionality; author-reported from independently verified results; documentation from runtime evidence; planned from completed work; and inference from directly observed fact.

Evidence supporting one revision MUST NOT automatically be attributed to another without a documented applicability assessment.

### 5.5 Governance and decision layer

Artifact ownership and decision authority MUST be distinguished. The artifact owner MUST be identified at L3, SHOULD be identified at L2, and MAY be identified at L1.

Where applicable, records SHOULD identify the execution or verification actor, decision owner, approver or authorized authority, decision date and rationale, and applicable evidence and revision. Automated systems MAY prepare annotations, evidence summaries, and recommendations, but MUST NOT claim human approval, independent review, or authorization without corresponding evidence.

## 6. Claim and lifecycle classification

### 6.1 Claim classification

| Classification | Meaning |
|---|---|
| VERIFIED | Supported by identified evidence and an applicable verification process |
| UNVERIFIED | Asserted but not sufficiently verified |
| ASSUMED | Accepted provisionally as an assumption |
| PLANNED | Intended future work or behavior |
| INFERRED | Derived from available information rather than directly observed |
| DISPUTED | Materially challenged or contradicted by identified evidence |

VERIFIED MUST identify its evidence and verification basis. It does not independently establish evidence authenticity, completeness, or universal sufficiency.

### 6.2 Artifact lifecycle states

| State | Meaning |
|---|---|
| DRAFT | Under preparation |
| ACTIVE | Current and maintained |
| ON_HOLD | A prerequisite prevents required work from proceeding |
| UNRESOLVED | A material definition, reference, ownership, or authority issue remains open |
| DEPRECATED | Retained for history; no longer recommended for current use |
| SUPERSEDED | Replaced by an identified successor |
| ARCHIVED | Retained for historical reference without active maintenance |

ON_HOLD replaces V1.1's lifecycle state BLOCKED. BLOCKED is reserved for verification or decision outcomes (§6.3) and MUST NOT be used as a lifecycle state. An artifact MUST NOT be SUPERSEDED unless its successor is identified. DEPRECATED and ARCHIVED do not mean deleted.

### 6.3 Verification and decision outcomes

| Outcome | Meaning |
|---|---|
| PASS | Applicable acceptance criteria are satisfied by sufficient evidence |
| FAIL | Applicable acceptance criteria are not satisfied |
| BLOCKED | Verification cannot proceed because a prerequisite is missing |
| SKIP | Intentionally not executed; never equivalent to PASS |
| NOT_APPLICABLE | The criterion demonstrably does not apply |
| DEFERRED | An accountable decision owner explicitly postpones a decision or action |

Every outcome MUST have a defined scope and applicable criterion. PASS and FAIL decisions MUST reference the criterion through `criterion_ref` (§7.1). SKIP MUST include a reason; NOT_APPLICABLE MUST include a justification; DEFERRED MUST identify the decision owner and, where practical, a review condition or target date. UNRESOLVED is a lifecycle condition, not a successful verification outcome.

SKIP and DEFERRED are decision-level outcomes, not validation-gate results (§9.1). An incomplete validation check is BLOCKED; a non-applicable criterion is NOT_APPLICABLE with justification.

## 7. Canonical annotation record

### 7.1 Logical field table (normative)

| Field | Requirement | Description |
|---|---|---|
| schema_version | Required | Record-format version (e.g. `1.2.1`) |
| id | Required | Stable identifier |
| namespace | Required | Identifier namespace |
| title | Required | Human-readable name |
| description | Required | Meaning and purpose |
| type | Required | Artifact classification |
| lifecycle_status | Required | Lifecycle state (§6.2) |
| source | Required | Reference object (§7.1.1), including persistence_class |
| claim_status | Conditional | MUST be present for material factual or evaluative claims (§6.1) |
| revision | Conditional | MUST be present when any claim is revision-sensitive |
| owner | MUST at L3; SHOULD at L2 | Responsible artifact owner |
| relationships | Required at L2 | Linked or dependent artifacts (§8) |
| evidence | Required at L2 | Evidence reference objects, each including persistence_class |
| decision_owner | Required where a decision exists | Accountable decision authority |
| approver | Required where approval is claimed; otherwise MAY be absent or null | Authorized approving actor and approval record reference |
| decision | Conditional | Recorded verification or decision outcome (§6.3) |
| criterion_ref | Required for PASS or FAIL | Acceptance criterion evaluated |
| decision_date | Required where decision is present | Date of recorded decision |
| validation_refs | Required at L3 | Array of validation reference objects (§7.1.1) |
| conformance_assessment_ref | Required at L3 | Reference object for formal conformance assessment (§7.1.1) |
| supersedes | Conditional | Previous artifact or record |
| superseded_by | Conditional | Successor artifact or record |
| conformance_level | Required | L1, L2, or L3 |
| updated_at | Required | Last update timestamp |

`persistence_class` is not a top-level field; it is required within every reference object: `source`, each evidence item, each `validation_refs` item, and `conformance_assessment_ref`.

Conditional fields MUST be present when their conditions apply. An absent decision MUST NOT imply approval. A record MUST NOT declare L3 without `validation_refs` and `conformance_assessment_ref`.

### 7.1.1 Reference object structure (normative)

Every reference object MUST contain at least `reference` and `persistence_class`. Additional required members are:

| Reference type | Required members beyond persistence_class |
|---|---|
| source | `reference`; `revision` when revision-sensitive; `retrieved_at` when persistence is P4 or P5 |
| Each evidence item | `evidence_id`, `reference`, `verification_status` |
| Each validation_refs item | `validation_id`, `reference`, `result` (PASS/FAIL/BLOCKED/NOT_APPLICABLE), `executed_at` |
| conformance_assessment_ref | `assessment_id`, `reference`, `assessed_at`, `assessed_level` |

A reference object MUST NOT omit `persistence_class`. A scalar string is not a valid substitute for any reference object defined above.

### 7.2 Interim authority and supersession

Until a formal JSON Schema is published, §§7.1 and 7.1.1 are the normative record definition. A subsequently published schema supersedes these tables; the tables then become their human-readable rendering and MUST remain consistent with it. Any inconsistency is a specification defect.

Authority to publish a component that supersedes corresponding normative sections resides with the adopting organization's designated specification authority. For this general-purpose document, that authority is the AAP document owner, a named role recorded in the adopting organization's profile.

Supersession MUST record the effective date, schema/component version, a P1 or P2 persistent reference to the published component, and the specification version superseded. Until that record exists and is linked from this document, §§7.1 and 7.1.1 remain normative.

### 7.3 Illustrative JSON record

```json
{
  "schema_version": "1.2.1",
  "id": "REQ-001",
  "namespace": "example-project",
  "title": "Evidence traceability",
  "description": "Connect each material claim to its supporting source and revision.",
  "type": "requirement",
  "lifecycle_status": "ACTIVE",
  "claim_status": "VERIFIED",
  "source": {
    "reference": "https://example.org/specification",
    "persistence_class": "P4",
    "revision": "v1.2.1",
    "retrieved_at": "2026-12-16T12:00:00Z"
  },
  "revision": "v1.2.1",
  "owner": {"actor_id": "ROLE-DOCUMENT-OWNER", "role": "Document owner"},
  "relationships": [{"type": "verified_by", "target_id": "TEST-001"}],
  "evidence": [{
    "evidence_id": "EVD-001",
    "reference": "https://example.org/evidence/001",
    "persistence_class": "P4",
    "verification_status": "VERIFIED"
  }],
  "decision_owner": {"actor_id": "ROLE-REQUIREMENTS-OWNER", "role": "Requirements owner"},
  "approver": null,
  "decision": "PASS",
  "criterion_ref": "AC-001",
  "decision_date": "2026-12-16",
  "validation_refs": [{
    "validation_id": "VALRUN-001",
    "reference": "https://example.org/validation/001",
    "persistence_class": "P3",
    "result": "PASS",
    "executed_at": "2026-12-16T11:30:00Z"
  }],
  "conformance_assessment_ref": {
    "assessment_id": "CONF-001",
    "reference": "https://example.org/conformance/001",
    "persistence_class": "P3",
    "assessed_at": "2026-12-16T11:45:00Z",
    "assessed_level": "L3"
  },
  "supersedes": null,
  "superseded_by": null,
  "conformance_level": "L3",
  "updated_at": "2026-12-16T12:00:00Z"
}
```

All values are illustrative, not verified project data. The example is not a complete JSON Schema and does not prove referenced evidence exists. Production records MUST be validated against the published schema and local policy.

## 8. Relationship model

| Relationship | Meaning |
|---|---|
| references | Points to another artifact |
| defines | Establishes a definition |
| derives_from | Originates from another artifact |
| implements | Implements a requirement or design |
| verifies | Provides verification for an artifact |
| validated_by | Links to a validation record or run |
| assessed_by | Links to a conformance assessment |
| supports | Supplies supporting evidence |
| contradicts | Conflicts with another claim or record |
| depends_on | Requires another artifact |
| owned_by | Identifies accountable ownership |
| approved_by | Identifies an approving authority |
| supersedes | Replaces an earlier artifact |
| superseded_by | Identifies a successor |

Relationship direction and target identity MUST be explicit. Implementations MAY extend the vocabulary without changing existing relationship meanings.

## 9. Annotation workflow

1. Identify the artifact, requirement, claim, or decision to annotate.
2. Classify its type, namespace, and stable identifier.
3. Describe its meaning, purpose, and scope.
4. Reference its authoritative source and applicable revision.
5. Connect relevant work, actors, relationships, and evidence.
6. Validate applicable structural, reference, provenance, and governance checks.
7. Disposition the outcome with accountable ownership (§9.2).
8. Maintain the annotation; revalidate it when sources, revisions, relationships, or decisions change.

### 9.1 Validation gate

A validation run produces exactly one gate result:

| Gate result | Meaning |
|---|---|
| PASS | All mandatory checks for the declared level pass |
| FAIL | One or more mandatory checks fail |
| BLOCKED | Required inputs or authority are unavailable |
| NOT_APPLICABLE | A check is excluded with recorded justification |

SKIP and DEFERRED MUST NOT be validation-gate results. An incomplete check is BLOCKED. Failed or blocked validation MUST NOT be represented as conformance. Exceptions MUST be documented, scoped, justified, and approved by the designated authority where required.

### 9.2 Decision disposition

The accountable decision owner records an outcome (§6.3) referencing the gate result. For PASS or FAIL, `criterion_ref` MUST identify the evaluated criterion. For DEFERRED, the decision owner and review condition MUST be recorded. A BLOCKED gate may be dispositioned as DEFERRED, but the artifact MUST NOT be marked conformant.

## 10. Validation and acceptance checks

| ID | Check | Pass condition | Required evidence |
|---|---|---|---|
| VAL-01 | Identifier uniqueness | No duplicate ID in namespace | Namespace registry or uniqueness output |
| VAL-02 | Semantic completeness | Title, description, and type populated | Annotation record |
| VAL-03 | Source identification | Authoritative source is a reference object with persistence_class | Source reference and authority declaration |
| VAL-04 | Reference resolution | Target resolves correctly or is explicitly unresolved | Link check or manual verification |
| VAL-05 | Persistence classification | Every required reference has P1–P5 | Reference metadata |
| VAL-06 | Revision consistency | Revision-sensitive claims identify revision | Revision-pinned source |
| VAL-07 | Claim integrity | Material claims are classified | Claim record and evidence |
| VAL-08 | Evidence traceability | L2/L3 records link evidence to artifact and revision | Evidence records |
| VAL-09 | Provenance completeness | Required origin, date, method, and actor recorded | Provenance metadata |
| VAL-10 | Status validity | Declared vocabularies used; BLOCKED not lifecycle state | Validated status fields |
| VAL-11 | Decision accountability | Required decisions identify authorized decision owner | Decision record |
| VAL-12 | Conflict handling | Material conflicts resolved or marked UNRESOLVED | Conflict and disposition record |
| VAL-13 | Relationship integrity | Targets exist or are explicitly unresolved | Relationship validation output |
| VAL-14 | Supersession integrity | SUPERSEDED artifacts identify successors; successor preserves predecessor reference | Lifecycle records |
| VAL-15 | History preservation | Material changes and decisions remain traceable | Revision history or audit log |
| VAL-16 | Conformance consistency | Declared-level fields/checks met; L3 references are well-formed | Conformance assessment |
| VAL-17 | Human authorization | Approval claims identify authorized approver and decision record | Approval evidence |

A check passes only when its condition is demonstrated. Missing evidence is not a pass. If a prerequisite prevents completion, the check MUST be BLOCKED. Validation output SHOULD record check ID, result, evaluator, execution date, scope, evidence, and limitations.

### 10.1 Negative-test requirements (normative)

A conforming validator MUST include negative tests proving rejection of at least:

- **VAL-01:** duplicate identifier within a namespace.
- **VAL-02:** missing title, description, or type.
- **VAL-03:** missing source, or source not represented as a reference object with persistence_class.
- **VAL-04:** unresolved mandatory reference presented as resolved.
- **VAL-05:** any required reference object missing persistence_class.
- **VAL-06:** revision-sensitive claim without revision.
- **VAL-07:** material claim without claim_status.
- **VAL-08:** L2/L3 record without evidence.
- **VAL-09:** missing required provenance fields.
- **VAL-10:** unrecognized lifecycle/outcome token, or BLOCKED used as lifecycle state.
- **VAL-11:** decision without decision_owner.
- **VAL-12:** unresolved material conflict not marked UNRESOLVED.
- **VAL-13:** absent relationship target not marked unresolved.
- **VAL-14:** SUPERSEDED artifact without superseded_by.
- **VAL-15:** missing or unrecoverable history for a material change or decision.
- **VAL-16:** declared level not satisfied; L3 without validation_refs or conformance_assessment_ref; malformed reference objects; SKIP recorded as PASS or as a gate result.
- **VAL-17:** approval claim without approver record.

### 10.2 Normative test-case mapping

Each validation rule MUST map to at least one positive and one negative test-case specification. This mapping is normative; executable implementation is a Validation Engine deliverable.

| Rule | Positive test | Negative test(s) |
|---|---|---|
| VAL-01 | TC-01P unique ID accepted | TC-01N duplicate ID rejected |
| VAL-02 | TC-02P complete record accepted | TC-02N missing semantic field rejected |
| VAL-03 | TC-03P valid source object accepted | TC-03N missing/scalar source without persistence_class rejected |
| VAL-04 | TC-04P resolved target accepted | TC-04N unresolved target treated as resolved rejected |
| VAL-05 | TC-05P classified references accepted | TC-05N missing persistence_class rejected |
| VAL-06 | TC-06P revision-pinned claim accepted | TC-06N revision-sensitive claim without revision rejected |
| VAL-07 | TC-07P classified claim accepted | TC-07N unclassified material claim rejected |
| VAL-08 | TC-08P linked evidence accepted | TC-08N L2/L3 record without evidence rejected |
| VAL-09 | TC-09P complete provenance accepted | TC-09N missing provenance field rejected |
| VAL-10 | TC-10P valid tokens accepted | TC-10N invalid token or lifecycle BLOCKED rejected |
| VAL-11 | TC-11P authorized decision owner accepted | TC-11N decision without owner rejected |
| VAL-12 | TC-12P resolved conflict accepted | TC-12N unresolved conflict not marked rejected |
| VAL-13 | TC-13P existing target accepted | TC-13N absent target not marked unresolved rejected |
| VAL-14 | TC-14P supersession with successor accepted | TC-14N SUPERSEDED without successor rejected |
| VAL-15 | TC-15P history traceable accepted | TC-15N history gap rejected |
| VAL-16 | TC-16P conformant level accepted | TC-16N1 L3 reference requirements missing/malformed rejected; TC-16N2 SKIP misclassified rejected |
| VAL-17 | TC-17P authorized approval accepted | TC-17N approval without approver record rejected |

## 11. Conformance levels

### 11.1 Mandatory field mapping by level

**MUST** applies at the indicated level; **COND** applies when its stated condition is met; **SHOULD** and **MAY** retain their normative meanings; **—** means not required by that level.

| Field | L1 — Identifiable | L2 — Traceable | L3 — Governed |
|---|---|---|---|
| schema_version, id, namespace, title, description, type | MUST | MUST | MUST |
| lifecycle_status | MUST | MUST | MUST |
| source reference with persistence_class | MUST | MUST | MUST |
| conformance_level | MUST | MUST | MUST |
| updated_at | MUST | MUST | MUST |
| revision | COND if revision-sensitive | MUST | MUST |
| claim_status | COND if material claim | MUST if material claim | MUST if material claim |
| relationships | MAY | MUST | MUST |
| evidence | MAY | MUST | MUST |
| owner | MAY | SHOULD | MUST |
| decision_owner | COND if decision exists | COND if decision exists | MUST if decision exists |
| decision / decision_date | COND | COND | COND |
| criterion_ref | COND for PASS/FAIL | COND | COND |
| approver | COND if approval claimed | COND if approval claimed | COND if approval claimed |
| validation_refs | — | — | MUST |
| conformance_assessment_ref | — | — | MUST |
| supersedes / superseded_by | COND when applicable | COND | COND |

### 11.2 Level definitions

- **L1 — Identifiable:** all L1 MUST fields, including authoritative source reference and persistence classification, and applicable core vocabularies (§§6.1–6.3, 8).
- **L2 — Traceable:** L1 plus all L2 MUST fields, reference-resolution validation, and status/relationship consistency checks.
- **L3 — Governed:** L2 plus all L3 MUST fields—including owner, decision_owner where decisions exist, validation_refs, and conformance_assessment_ref linked to actual records—plus conflict-resolution procedures, supersession management, and human authorization evidence where approval is claimed.

An implementation MUST declare its level and MUST NOT claim a higher level unless every mandatory requirement is met. L3 without linked validation and conformance records fails VAL-16. AAP conformance does not establish legal, regulatory, security, or organizational certification.

## 12. Deprecation, supersession, and change management

When an artifact becomes obsolete, retain its identifier and history; set DEPRECATED, SUPERSEDED, or ARCHIVED; record reason and effective date; identify a successor when one exists; preserve prior-revision relationships; review dependent annotations and references; and reassess affected claims and evidence.

A superseding artifact MUST NOT silently inherit approvals, evidence, or verification results from its predecessor. Changes to AAP MUST be versioned under §7.2 and preserve V1.0, V1.1, and V1.2 baselines and revision history.

## 13. Implementation and adoption

AAP MAY be implemented in Markdown and structured documentation; issue and project trackers; source repositories; research and experimentation systems; quality-assurance and audit systems; compliance and governance environments; knowledge graphs and metadata registries; and AI-agent orchestration systems.

Adoption SHOULD proceed incrementally: define namespaces and authoritative sources; select an initial artifact set; implement L1 records and validation; add L2 evidence and relationship tracing; add L3 governance and decision controls; automate repeatable checks, including negative tests; evaluate cross-domain applicability; and evolve local profiles without weakening core requirements.

## 14. Expected outcomes

A properly implemented AAP should improve information discovery and navigation; consistency across documents and systems; requirements-to-implementation-to-evidence traceability; revision and provenance management; source-authority and conflict visibility; ownership and decision accountability; audit readiness and historical continuity; human/automated collaboration; and maintainability of interconnected information. These are intended benefits, not guarantees.

## 15. Limitations and non-guarantees

AAP does not independently guarantee source correctness; evidence authenticity or completeness; implementation quality or correctness; reviewer independence or competence; security or access-control enforcement; legal or regulatory compliance; automated-classification accuracy; or approval, deployment, operational readiness, or production authorization.

## 16. Revision record and review traceability

### 16.1 Baseline

V1.0 established the initial five-layer conceptual architecture. V1.1 converted principles into normative requirements and added the record model, VAL-01–VAL-17, L1–L3 conformance, and supersession rules. V1.2 corrected V1.1's eight implementation-level inconsistencies and added claim/lifecycle separation, persistence classification, criterion_ref, negative-test requirements, and test-case mapping.

### 16.2 V1.1 revision basis (historical)

See V1.1. Retained correction: nine of ten V1.0 findings were fully incorporated in V1.1; the schema-authority finding was declared only.

### 16.3 V1.2 revision basis (historical)

See V1.2 §16.3. Retained disposition: all eight V1.1 findings were dispositioned and three additional corrections incorporated.

### 16.4 V1.2.1 revision basis

| V1.2 review finding | V1.2.1 disposition |
|---|---|
| schema_version absent from §7.1 | Added; example updated |
| approver condition implicit | Explicit condition added (§7.1) |
| conformance_assessment_ref scalar/reference ambiguity | Defined as reference object (§§7.1, 7.1.1) |
| validation_refs structure undefined | Normative structure added (§7.1.1) |
| §10.1 omitted VAL-03 and VAL-15 negative tests | Added and aligned with §10.2 |
| TC-16N conflated failures | Split into TC-16N1 and TC-16N2 |
| L1–L3 field mapping unclear | Added mandatory mapping (§11.1) |
| no actual review-record table | Added (§16.5) |
| supersession authority undefined | Defined in §7.2 |

### 16.5 Review records

Review records are inputs, not approvals. Each review input MUST record reviewer identity or role, review date, artifact reference, and scope. “Independent” MUST NOT be used unless independence criteria are defined and satisfied by a recorded reviewer. Vendor or tool names MUST NOT be asserted without a verifiable record reference.

| Review ID | Reviewer (identity/role) | Date | Scope reviewed | Artifact reference | Attribution status |
|---|---|---|---|---|---|
| REV-001 | Not recorded (external reviewer) | 2026-12-16 | V1.0 review (10 findings) | Not supplied | Unverified |
| REV-002 | Not recorded (external reviewer) | 2026-12-16 | V1.1 review (8 findings) | Not supplied | Unverified |
| REV-003 | Not recorded (external reviewer) | 2026-12-16 | V1.2 consistency review (9 findings) | Not supplied | Unverified |

V1.2.1 corrections derive from these review inputs; they do not constitute independent acceptance. Attribution remains open until a verifiable reference is recorded.

## 17. Document metadata

| Metadata | Value |
|---|---|
| Document ID | AAP-GEN-001 |
| Standard name | Annotation Architecture Process |
| Version | 1.2.1 |
| Scope | General-purpose |
| Document type | Architecture and operational process specification |
| Revision relationship | Consistency and conformance corrections to V1.2; historical baselines V1.0, V1.1, V1.2 |
| Review basis | REV-001–REV-003 (§16.5); attribution unverified |
| Schema status | §§7.1 and 7.1.1 normative; formal JSON Schema not yet published |
| Validation status | VAL-01–VAL-17 and test mapping normative; executable validator not supplied |
| Conformance model | L1 — Identifiable; L2 — Traceable; L3 — Governed |
| Implementation status | Technology-neutral; implementation not prescribed |
| Approval | Subject to adopting organization |
| Authorization | No implied certification, approval, deployment, or operational authorization |
| Revision policy | Versioned changes with preserved history |

**End of Document — AAP V1.2.1**
