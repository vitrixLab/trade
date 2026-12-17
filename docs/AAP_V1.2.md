# Annotation Architecture Process (AAP) V1.2

**Document ID:** AAP-GEN-001  
**Revision:** V1.2  
**Revision type:** Consolidated corrective revision  
**Scope:** General-purpose  
**Status:** Proposed operational specification  
**Baseline:** AAP V1.1 (historical: V1.0)  
**Review input:** Review records referenced in §16.4 (attribution verification pending)

V1.2 preserves V1.1's five-layer architecture and general-purpose scope. It corrects the eight implementation-level inconsistencies accepted from the V1.1 review and incorporates three additional corrections: `criterion_ref` for decision traceability, conformance evidence references at L3, and mandatory negative-test coverage. This specification is self-contained and does not depend on any repository, platform, language, or AI provider.

## 1. Purpose

The Annotation Architecture Process (AAP) defines a reusable architecture and process for identifying, describing, referencing, connecting, verifying, and maintaining information across documents, systems, projects, and workflows. AAP makes information understandable, navigable, traceable, verifiable, and maintainable by humans and automated systems.

AAP is not merely a labeling or hyperlinking convention. It establishes relationships between an information artifact, its meaning, authoritative source, revision, supporting evidence, accountable actors, and associated decisions.

## 2. Scope and Applicability

AAP applies to information artifacts including requirements, specifications, standards, tasks, work packages, project records, documents, datasets, research outputs, findings, defects, audit observations, source code, implementations, releases, tests, verification results, evidence, decisions, approvals, exceptions, actors, organizations, reviewers, and responsible roles.

AAP can be adopted in repositories, document-management systems, knowledge bases, research environments, quality-management processes, compliance workflows, and multi-agent systems. Organizations may extend its schema and conventions without removing the mandatory core requirements.

**Logical components.** The specification is organized into four components that may be published separately in the technical package: AAP Core (§§1–6), AAP Record Model (§§7–8), AAP Validation Engine (§§9–10), and AAP Conformance Framework (§§11–12). This document remains the normative source until a component is separately published and supersedes it.

## 3. Normative Language

- **MUST:** Mandatory for conformance with the applicable requirement.
- **MUST NOT:** Prohibited.
- **SHOULD:** Recommended unless a documented exception exists.
- **SHOULD NOT:** Discouraged unless a documented justification exists.
- **MAY:** Optional.

A requirement is applicable only within the declared scope and conformance level of the implementation.

## 4. Core Principles

1. **Identity:** Important artifacts MUST have stable identifiers within a declared namespace.
2. **Semantic clarity:** Identifiers MUST have human-readable descriptions.
3. **Source authority:** References MUST identify the source appropriate to the meaning and authority of the information.
4. **Traceability:** Relevant relationships among requirements, work, evidence, and decisions MUST be explicit.
5. **Evidence integrity:** Claims MUST be distinguishable from plans, assumptions, opinions, and unverified statements.
6. **Accountability:** Artifact ownership and decision authority MUST be separately identifiable where applicable.
7. **Revision awareness:** Revision-sensitive references and evidence MUST identify the applicable version or revision.
8. **Consistency:** Annotation structures and status vocabularies MUST follow declared conventions.
9. **Auditability:** Material changes, verification outcomes, and decisions MUST preserve sufficient history.
10. **Human oversight:** Automated annotation MUST NOT imply human approval, authorization, or independent verification.

## 5. Architecture

### 5.1 Identity Layer

Stable identifiers are established for requirements and controls; tasks and work packages; documents and specifications; findings and defects; tests and evidence records; actors, organizations and roles; decisions and approvals; and data objects.

Identifiers MUST be unique within their declared namespace and MUST NOT rely on mutable titles, display names, or storage locations. An identifier SHOULD remain stable when its artifact is renamed or moved. If an identifier must change, the original MUST be retained as an alias or linked to its successor.

### 5.2 Semantic Annotation Layer

Each important identifier MUST have a concise description. Annotations SHOULD include name and description, artifact type, purpose and scope, responsible owner or role, applicable lifecycle status, relevant relationships, applicable revision, and claim classification when the annotation makes a factual or evaluative assertion.

Machine-readable identifiers MUST be preserved in source records, code, logs, and metadata. Human-readable explanations SHOULD accompany them in user-facing documentation.

### 5.3 Reference and Source Mapping Layer

Every annotated artifact MUST identify its authoritative source when one exists.

| Information | Preferred authoritative source |
|---|---|
| Requirements | Approved requirements specification |
| Tasks | Authorized work register or project tracker |
| Findings | Original audit or defect record |
| Implementation | Revision-pinned source code or implementation record |
| Decisions | Accountable decision record |
| Verification | Exact test, review, or evidence record |
| Bibliographic claims | Identifiable publication or bibliographic record |

References MUST be sufficiently precise to identify the relevant section, record, file, comment, revision, or other target.

#### 5.3.1 Source precedence and conflict resolution

Each adopting organization MUST define its own authority rules. When sources conflict:

1. Identify the conflicting claims and their revisions.
2. Determine each source's declared authority, scope, owner, and effective date.
3. Apply the organization's approved source-precedence policy.
4. Preserve both references and document the conflict.
5. Escalate unresolved conflicts to the designated authority.
6. Mark the affected annotation UNRESOLVED until an authorized disposition is recorded.

A newer timestamp alone MUST NOT automatically override a formally authoritative source. No automated agent or annotation tool may silently resolve a material authority conflict.

#### 5.3.2 Reference persistence

Persistence classification is a property of each reference, not of the annotation record. Every reference object (including source, each evidence item, and each validation reference) MUST carry a persistence class.

| Class | Description | Examples |
|---|---|---|
| P1 — Persistent identifier | Designed for durable resolution | DOI, ISBN, registered persistent identifier |
| P2 — Revision-pinned reference | Identifies a specific immutable revision | Full commit SHA, versioned artifact identifier |
| P3 — Stable record reference | Durable record within a managed system | Permanent issue or comment ID |
| P4 — Mutable location | Location that may change | Branch URL, latest-document URL, mutable webpage |
| P5 — Unverified reference | Destination or persistence not established | Unchecked link, unresolved external reference |

P1 and P2 SHOULD be preferred. P3 MAY be used when its identifier is stable and the hosting system provides suitable retention. P4 MUST be supplemented by revision, retrieval date, archived evidence, or another suitable means of identifying intended content when material claims depend on it. P5 MUST NOT be presented as verified evidence.

A URL's existence does not establish the authenticity, authority, or correctness of its content.

#### 5.3.3 Bibliographic references

Bibliographic references MAY use recognized citation conventions, including DOI and ISBN identifiers and applicable citation standards such as ISO 690. AAP does not prescribe a universal citation style; the adopting organization MUST declare any required bibliographic profile separately.

### 5.4 Evidence and Provenance Layer

Claims and reported outcomes MUST be connected to supporting evidence where verification is required. Evidence records SHOULD identify evidence identifier, source and origin, applicable artifact and revision, collection or execution date, verification method, responsible operator and reviewer, data classification, integrity information where available, limitations and exclusions, and verification status.

The following distinctions MUST be preserved:

- Synthetic versus historical data.
- Historical versus live observations.
- Proposed versus implemented functionality.
- Author-reported versus independently verified results.
- Documentation versus runtime evidence.
- Planned versus completed work.
- Inference versus directly observed fact.

Evidence supporting one revision MUST NOT automatically be attributed to another revision without a documented applicability assessment.

### 5.5 Governance and Decision Layer

Artifact ownership and decision authority MUST be distinguished. Ownership requirements scale with conformance level:

- At L3, the artifact owner MUST be identified.
- At L2, the artifact owner SHOULD be identified.
- At L1, the artifact owner MAY be identified.

Where applicable, records SHOULD identify the execution or verification actor, decision owner, approver or authorized authority, decision date, decision rationale, and applicable evidence and revision.

Automated systems MAY prepare annotations, evidence summaries, and recommendations; they MUST NOT claim human approval, independent review, or authorization without corresponding evidence.

## 6. Claim and Lifecycle Classification

### 6.1 Claim classification

| Classification | Meaning |
|---|---|
| VERIFIED | Supported by identified evidence and an applicable verification process |
| UNVERIFIED | Asserted but not yet sufficiently verified |
| ASSUMED | Accepted provisionally as an assumption |
| PLANNED | Describes intended future work or behavior |
| INFERRED | Derived from available information rather than directly observed |
| DISPUTED | Materially challenged or contradicted by identified evidence |

VERIFIED MUST identify its evidence and verification basis. It does not independently establish that evidence is authentic, complete, or sufficient for every possible use.

### 6.2 Artifact lifecycle states

| Lifecycle state | Meaning |
|---|---|
| DRAFT | Under preparation |
| ACTIVE | Current and maintained |
| ON_HOLD | A prerequisite prevents the required work from proceeding |
| UNRESOLVED | A material definition, reference, ownership, or authority issue remains open |
| DEPRECATED | Retained for history; no longer recommended for current use |
| SUPERSEDED | Replaced by an identified successor |
| ARCHIVED | Retained for historical reference without active maintenance |

ON_HOLD replaces the V1.1 lifecycle state BLOCKED. BLOCKED is reserved exclusively as a verification or decision outcome (§6.3) and MUST NOT be used as a lifecycle state.

An artifact MUST NOT be marked SUPERSEDED unless its successor is identified. DEPRECATED and ARCHIVED do not mean deleted.

### 6.3 Verification and decision outcomes

| Outcome | Meaning |
|---|---|
| PASS | Applicable acceptance criteria are satisfied by sufficient evidence |
| FAIL | Applicable acceptance criteria are not satisfied |
| BLOCKED | Verification cannot proceed because a prerequisite is missing |
| SKIP | Intentionally not executed; never equivalent to PASS |
| NOT_APPLICABLE | The criterion demonstrably does not apply |
| DEFERRED | An accountable decision owner explicitly postpones a decision or action |

Every outcome MUST have a defined scope and applicable criterion; PASS and FAIL decisions MUST reference the criterion via `criterion_ref` (§7.1). SKIP MUST include a reason. NOT_APPLICABLE MUST include a justification. DEFERRED MUST identify the decision owner and, where practical, a review condition or target date.

UNRESOLVED is an artifact or issue lifecycle condition, not a successful verification outcome.

**Vocabulary separation:** SKIP and DEFERRED are decision-level outcomes. They are not validation-gate results (§9.1). A validation check that cannot be completed is BLOCKED; a criterion that does not apply is NOT_APPLICABLE with a recorded justification.

## 7. Canonical Annotation Record

### 7.1 Logical field table (normative)

| Field | Requirement | Description |
|---|---|---|
| `id` | Required | Stable identifier |
| `namespace` | Required | Identifier namespace |
| `title` | Required | Human-readable name |
| `description` | Required | Meaning and purpose |
| `type` | Required | Artifact classification |
| `lifecycle_status` | Required | Artifact lifecycle state (§6.2) |
| `source` | Required | Reference object; includes `persistence_class` |
| `claim_status` | Conditional | Classification of material claims (§6.1) |
| `revision` | Conditional | Applicable revision |
| `owner` | MUST at L3; SHOULD at L2 | Responsible artifact owner |
| `relationships` | Required at L2 | Linked or dependent artifacts (§8) |
| `evidence` | Required at L2 | Evidence reference objects; each includes `persistence_class` |
| `decision_owner` | Required where a decision exists | Accountable decision authority |
| `approver` | Conditional | Authorized approving actor; required for any approval claim |
| `decision` | Conditional | Verification or decision outcome (§6.3) |
| `criterion_ref` | Required where decision ∈ {PASS, FAIL} | Reference to the acceptance criterion evaluated |
| `decision_date` | Conditional | Date of recorded decision |
| `validation_refs` | Required at L3 | References to validation records (VAL output) |
| `conformance_assessment_ref` | Required at L3 | Reference to the formal conformance assessment record |
| `supersedes` | Conditional | Previous artifact or record |
| `superseded_by` | Conditional | Successor artifact or record |
| `conformance_level` | Required | L1, L2, or L3 |
| `updated_at` | Required | Last update timestamp |

`persistence_class` is not a top-level record field. It is a required member of every reference object (source, each evidence item, and each `validation_refs` item).

Conditional fields MUST be present when their corresponding conditions apply. An absent decision MUST NOT be represented as an implicit approval. A record MUST NOT declare `conformance_level: L3` without `validation_refs` and `conformance_assessment_ref`.

### 7.2 Interim authority

Until a formal JSON Schema is published, this logical field table is the normative definition of the annotation record. When the schema is published, the schema supersedes the table; the table is thereafter maintained as its human-readable rendering and MUST be kept consistent with it. Inconsistency between the schema and this table is a specification defect.

### 7.3 Illustrative JSON record

```json
{
  "schema_version": "1.2",
  "id": "REQ-001",
  "namespace": "example-project",
  "title": "Evidence traceability",
  "description": "Connect each material claim to its supporting source and revision.",
  "type": "requirement",
  "lifecycle_status": "ACTIVE",
  "claim_status": "VERIFIED",
  "source": {
    "uri": "https://example.org/specification",
    "persistence_class": "P4",
    "revision": "v1.2",
    "retrieved_at": "2026-12-16T12:00:00Z"
  },
  "revision": "v1.2",
  "owner": { "actor_id": "ROLE-DOCUMENT-OWNER", "role": "Document owner" },
  "relationships": [{ "type": "verified_by", "target_id": "TEST-001" }],
  "evidence": [{
    "evidence_id": "EVD-001",
    "reference": "https://example.org/evidence/001",
    "persistence_class": "P4",
    "verification_status": "VERIFIED"
  }],
  "decision_owner": { "actor_id": "ROLE-REQUIREMENTS-OWNER", "role": "Requirements owner" },
  "approver": null,
  "decision": "PASS",
  "criterion_ref": "AC-001",
  "decision_date": "2026-12-16",
  "validation_refs": [{
    "validation_id": "VALRUN-001",
    "reference": "https://example.org/validation/001",
    "persistence_class": "P3"
  }],
  "conformance_assessment_ref": "CONF-001",
  "supersedes": null,
  "superseded_by": null,
  "conformance_level": "L3",
  "updated_at": "2026-12-16T12:00:00Z"
}
```

Values are illustrative, not actual verified project data. The example does not establish a complete JSON Schema or prove that referenced evidence exists. A production implementation MUST validate records against its published schema and local policy.

## 8. Relationship Model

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

Relationship direction and target identity MUST be explicit. Implementations MAY extend the vocabulary while preserving the meaning of existing relationship types.

## 9. Annotation Workflow

1. Identify which artifact, requirement, claim, or decision requires annotation.
2. Classify its type, namespace, and stable identifier.
3. Describe its meaning, purpose, and scope.
4. Reference the authoritative source and applicable revision.
5. Connect relationships to relevant work, actors, and evidence.
6. Validate applicable structural, reference, provenance, and governance checks.
7. Disposition the outcome with accountable ownership (§9.2).
8. Maintain — revalidate affected annotations when sources, revisions, relationships, or decisions change.

### 9.1 Validation gate

A validation run produces exactly one gate result:

| Gate result | Meaning |
|---|---|
| PASS | All mandatory checks for the declared conformance level pass |
| FAIL | One or more mandatory checks fail |
| BLOCKED | Required inputs or authority are unavailable |
| NOT_APPLICABLE | A check is excluded with a recorded justification |

SKIP and DEFERRED MUST NOT be recorded as validation-gate results. A check that cannot be completed is BLOCKED. A failed or blocked validation MUST NOT be represented as conformance. Exceptions MUST be documented, scoped, justified, and approved by the designated authority where required.

### 9.2 Decision disposition

The accountable decision owner records a decision outcome (§6.3) referencing the gate result. Where the decision is PASS or FAIL, `criterion_ref` MUST identify the criterion evaluated. Where the decision is DEFERRED, the decision owner and review condition MUST be recorded. A gate result of BLOCKED may be dispositioned as DEFERRED, but the artifact MUST NOT be marked conformant.

## 10. Validation and Acceptance Checks

| ID | Check | Pass condition | Required evidence |
|---|---|---|---|
| VAL-01 | Identifier uniqueness | No duplicate ID exists within the declared namespace | Namespace registry or uniqueness-check output |
| VAL-02 | Semantic completeness | Required title, description, and type are populated | Annotation record |
| VAL-03 | Source identification | Required authoritative source is identified | Source reference and authority declaration |
| VAL-04 | Reference resolution | Target resolves to the intended artifact or is explicitly marked unresolved | Link check or manual verification record |
| VAL-05 | Persistence classification | Every required reference object has a P1–P5 classification | Reference metadata |
| VAL-06 | Revision consistency | Revision-sensitive claims identify the applicable revision | Revision-pinned source |
| VAL-07 | Claim integrity | Material claims have an appropriate claim classification | Claim record and supporting evidence |
| VAL-08 | Evidence traceability | L2/L3 records link evidence to the applicable artifact and revision | Evidence records |
| VAL-09 | Provenance completeness | Required origin, date, method, and actor fields are recorded | Provenance metadata |
| VAL-10 | Status validity | Lifecycle and outcome tokens use declared vocabularies; BLOCKED is not used as a lifecycle state | Validated status fields |
| VAL-11 | Decision accountability | Required decisions identify an authorized decision owner | Decision record |
| VAL-12 | Conflict handling | Material source conflicts are resolved or marked UNRESOLVED | Conflict and disposition record |
| VAL-13 | Relationship integrity | Relationship targets exist or are explicitly unresolved | Relationship validation output |
| VAL-14 | Supersession integrity | SUPERSEDED artifacts identify successors; successors preserve predecessor references | Lifecycle records |
| VAL-15 | History preservation | Material changes and decisions remain traceable | Revision history or audit log |
| VAL-16 | Conformance consistency | Required fields and checks for the declared level are satisfied; L3 records carry validation_refs and conformance_assessment_ref | Conformance assessment |
| VAL-17 | Human authorization | Approval claims identify an authorized approving actor and decision record | Approval evidence |

A check passes only when its stated condition is demonstrated. Missing evidence is not a pass. Where a check cannot be completed because a prerequisite is unavailable, it MUST be marked BLOCKED rather than assumed successful. Validation output SHOULD record check ID, result, evaluator, execution date, scope, evidence, and limitations.

### 10.1 Negative-test requirements (normative)

A conforming validator MUST include negative test cases demonstrating that it rejects at least the following:

- **VAL-01:** Duplicate identifier within a namespace.
- **VAL-02:** Missing title, description, or type.
- **VAL-04:** Unresolved mandatory reference presented as resolved.
- **VAL-05:** Any required reference object missing `persistence_class`.
- **VAL-06:** Revision-sensitive claim without revision.
- **VAL-07:** Material claim without `claim_status`.
- **VAL-08:** L2/L3 record without evidence.
- **VAL-09:** Missing required provenance fields.
- **VAL-10:** Unrecognized lifecycle or outcome token, or BLOCKED used as a lifecycle state.
- **VAL-11:** Decision without `decision_owner`.
- **VAL-12:** Unresolved material conflict not marked UNRESOLVED.
- **VAL-13:** Relationship target absent and not marked unresolved.
- **VAL-14:** SUPERSEDED artifact without `superseded_by`.
- **VAL-16:** Declared level not satisfied by record fields; L3 without `validation_refs` or `conformance_assessment_ref`; malformed reference objects; SKIP recorded as PASS or as a validation-gate result.
- **VAL-17:** Approval claim without approver record.

### 10.2 Normative test-case mapping

Each validation rule MUST map to at least one positive and one negative test case specification. The mapping is normative; executable implementation is a Validation Engine (technical package) deliverable.

| Rule | Positive test | Negative test(s) |
|---|---|---|
| VAL-01 | TC-01P unique ID accepted | TC-01N duplicate ID rejected |
| VAL-02 | TC-02P complete record accepted | TC-02N missing required semantic field rejected |
| VAL-03 | TC-03P valid source reference accepted | TC-03N missing source, or scalar source without persistence_class, rejected |
| VAL-04 | TC-04P resolved target accepted | TC-04N unresolved target treated as resolved rejected |
| VAL-05 | TC-05P classified references accepted | TC-05N missing persistence_class in any reference object rejected |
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
| VAL-16 | TC-16P conformant level accepted | TC-16N1 L3 without validation_refs or conformance_assessment_ref rejected; TC-16N2 SKIP recorded as PASS or as a validation-gate result rejected |
| VAL-17 | TC-17P authorized approval accepted | TC-17N approval without approver record rejected |

## 11. Conformance Levels

### L1 — Identifiable

Stable identifier and namespace; title, description, and artifact type; lifecycle status; authoritative or originating source; reference persistence classification; applicable core vocabulary (lifecycle §6.2, claim §6.1, outcome §6.3, relationships §8).

### L2 — Traceable

All L1 requirements, plus: applicable revision; claim classification for material claims; explicit relationships; evidence references and provenance; reference-resolution validation; status and relationship consistency checks; artifact owner SHOULD be identified.

### L3 — Governed

All L2 requirements, plus: artifact owner MUST be identified; decision owner and approver distinctions; decision and verification records including `criterion_ref` for PASS/FAIL; conflict-resolution procedures; supersession and deprecation management; `validation_refs` and `conformance_assessment_ref` pointing to actual validation and assessment records; human authorization evidence where approval is claimed.

An implementation MUST declare its conformance level and MUST NOT claim a higher level unless all mandatory requirements are met. Declaring L3 without linked validation and conformance records is a VAL-16 failure.

Conformance to AAP does not establish legal, regulatory, security, or organizational certification.

## 12. Deprecation, Supersession, and Change Management

When an artifact becomes obsolete:

- Retain its identifier and historical record.
- Set lifecycle state to DEPRECATED, SUPERSEDED, or ARCHIVED.
- Record reason and effective date.
- Identify the successor when one exists.
- Preserve the relationship to the prior revision.
- Review dependent annotations and references.
- Revalidate affected claims and evidence for applicability.

A superseding artifact MUST NOT silently inherit approvals, evidence, or verification results from its predecessor. Changes to the AAP specification itself MUST be versioned and MUST preserve the V1.0 and V1.1 baselines and revision history.

## 13. Implementation and Adoption

AAP MAY be implemented in Markdown and structured documentation; issue and project tracking platforms; source-code repositories; research and experimentation systems; quality-assurance and audit systems; compliance and governance environments; knowledge graphs and metadata registries; and AI-agent orchestration systems.

Adoption SHOULD proceed incrementally: define namespaces and authoritative sources; select an initial artifact set; implement L1 records and validation; introduce L2 evidence and relationship tracing; introduce L3 governance and decision controls; automate repeatable checks including negative tests; evaluate cross-domain applicability; and review and evolve local profiles without weakening core requirements.

## 14. Expected Outcomes

A properly implemented AAP should improve information discovery and navigation; consistency across documents and systems; requirements-to-implementation-to-evidence traceability; revision and provenance management; source authority and conflict visibility; ownership and decision accountability; audit readiness and historical continuity; collaboration between humans and automated systems; and maintainability of interconnected information.

These are intended benefits, not guaranteed outcomes.

## 15. Limitations and Non-Guarantees

AAP does not independently guarantee correctness of source material; authenticity or completeness of evidence; quality or correctness of implementation; independence or competence of reviewers; security or access-control enforcement; legal or regulatory compliance; accuracy of automated classification; or approval, deployment, operational readiness, or production authorization.

## 16. Revision Record and Review Traceability

### 16.1 Baseline

AAP V1.0 established the initial five-layer conceptual architecture. AAP V1.1 converted principles into normative requirements and added the record model, VAL-01–VAL-17, L1–L3 conformance, and supersession rules.

### 16.2 V1.1 revision basis (historical)

| V1.0 review finding | V1.1 disposition |
|---|---|
| Claim status absent | Added claim classification and field |
| Decision authority under-specified | Separated owner, decision owner, approver |
| UNRESOLVED undefined | Added lifecycle state |
| Reference persistence absent | Added P1–P5 |
| Source conflicts unaddressed | Added precedence and escalation |
| Validation rules not testable | Added VAL-01–VAL-17 |
| No conformance levels | Added L1–L3 |
| Deprecation/supersession absent | Added §12 |
| Actor terminology narrow | Generalized |
| Record definition duplicated | Declared schema authoritative |
| Bibliographic profile absent | Added optional profile |

Correction to V1.1's claim: nine of the ten V1.0 findings were fully incorporated; the schema-authority finding was declared only (no schema published). V1.1's closing note overstated the disposition.

### 16.3 V1.2 revision basis

| V1.1 finding | V1.2 disposition |
|---|---|
| 1. Schema declared authoritative but unpublished | Interim authority defined (§7.2) |
| 2. Persistence field placement ambiguous | Per-reference classification (§5.3.2, §7.1) |
| 3. BLOCKED overlaps lifecycle and outcome | Lifecycle renamed ON_HOLD (§6.2, VAL-10) |
| 4. L3 validation fields missing | Added validation_refs, conformance_assessment_ref (§7.1, §11) |
| 5. Owner requirement inconsistent | Owner MUST at L3, SHOULD at L2 (§5.5, §7.1) |
| 6. SKIP/DEFERRED absent from validation gate | Gate results and decision outcomes separated (§6.3, §9.1, §9.2) |
| 7. Review attribution potentially incorrect | Provenance rules added (§16.4) |
| 8. Ten findings claimed fully addressed | Corrected to nine incorporated, schema pending (§16.2) |
| Additional: decision traceability | Added criterion_ref (§7.1, §9.2) |
| Additional: conformance evidence | L3 requires linked validation/assessment records (§11, VAL-16) |
| Additional: negative testing | Added §10.1 negative-test requirements and §10.2 test mapping |

### 16.4 Review provenance rules

Review records are inputs, not approvals. Every review input MUST be recorded by reviewer identity or role, review date, artifact reference (issue/comment/document ID and link), and scope reviewed.

The qualifier "independent" MUST NOT be used unless independence criteria are defined and satisfied by a recorded reviewer. Vendor or tool names MUST NOT be asserted without a verifiable record reference.

V1.2's corrections derive from review records whose attribution is pending verification; they are recorded as review input only and do not constitute independent acceptance of V1.2.

## 17. Document Metadata

| Metadata | Value |
|---|---|
| Document ID | AAP-GEN-001 |
| Standard name | Annotation Architecture Process |
| Version | 1.2 |
| Scope | General-purpose |
| Document type | Architecture and operational process specification |
| Revision relationship | Consolidated corrective revision of V1.1; historical baselines V1.0, V1.1 |
| Review basis | Review records referenced in §16.4 (attribution verification pending) |
| Schema status | Logical field table normative (§7.1); formal JSON Schema not yet published |
| Validation status | VAL-01–VAL-17 normative; test mapping normative (§10.2); executable validator not supplied |
| Conformance model | L1 — Identifiable; L2 — Traceable; L3 — Governed |
| Implementation status | Technology-neutral; implementation not prescribed |
| Approval | Subject to adopting organization |
| Authorization | No implied certification, approval, deployment, or operational authorization |
| Revision policy | Versioned changes with preserved history |

---

**End of Document — AAP V1.2**
