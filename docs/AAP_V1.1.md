# Annotation Architecture Process (AAP) V1.1

**Document ID:** AAP-GEN-001\
**Revision:** V1.1\
**Revision type:** Substantive revision\
**Scope:** General-purpose\
**Status:** Proposed operational specification\
**Baseline:** AAP V1.0\
**Review input:** Independent DeepSeek review dated 2026-12-16

V1.1 preserves V1.0's five-layer architecture and general-purpose scope while making its principles more operational. It incorporates the accepted review findings: claim classification, decision authority, lifecycle states, reference persistence, source conflict resolution, machine-readable records, measurable validation, conformance levels, and supersession.

The specification below is self-contained. It does not depend on any particular repository, project-management platform, programming language, or AI provider.

# Annotation Architecture Process (AAP)

## General-Purpose Architecture and Operational Specification

| Document metadata | Value |
| ----------------- | ----- |
| Document ID | AAP-GEN-001 |
| Version | 1.1 |
| Revision type | Substantive revision |
| Status | Proposed operational specification |
| Classification | General-purpose |
| Baseline | AAP V1.0 |
| Review input | Independent review dated 2026-12-16 |
| Intended domains | Engineering, research, documentation, QA, governance, compliance, and AI-assisted workflows |

## 1. Purpose

The Annotation Architecture Process (AAP) defines a reusable architecture and process for identifying, describing, referencing, connecting, verifying, and maintaining information across documents, systems, projects, and workflows.

AAP makes information understandable, navigable, traceable, verifiable, and maintainable by humans and automated systems.

AAP is not merely a labeling or hyperlinking convention. It establishes relationships between an information artifact, its meaning, authoritative source, revision, supporting evidence, accountable actors, and associated decisions.

Its intended outcome is a consistent information-traceability and governance architecture that can be adopted independently of any particular technology or organization.

## 2. Scope and Applicability

AAP applies to information artifacts including:

- Requirements, specifications, and standards.
- Tasks, work packages, and project records.
- Documents, datasets, and research outputs.
- Findings, defects, and audit observations.
- Source code, implementations, and releases.
- Tests, verification results, and evidence.
- Decisions, approvals, and exceptions.
- Actors, organizations, reviewers, and responsible roles.

AAP can be adopted in repositories, document-management systems, knowledge bases, research environments, quality-management processes, compliance workflows, and multi-agent systems.

Organizations may extend its schema and conventions without removing the mandatory core requirements.

## 3. Normative Language

The terms below express requirement strength:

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

AAP consists of five interconnected layers.

### 5.1 Identity Layer

Establishes stable identifiers for:

- Requirements and controls.
- Tasks and work packages.
- Documents and specifications.
- Findings and defects.
- Tests and evidence records.
- Actors, organizations, and roles.
- Decisions and approvals.
- Data objects and other relevant artifacts.

Identifiers MUST be unique within their declared namespace and MUST NOT rely on mutable titles, display names, or storage locations.

An identifier SHOULD remain stable when its artifact is renamed or moved. If an identifier must change, the original MUST be retained as an alias or linked to its successor.

### 5.2 Semantic Annotation Layer

Each important identifier MUST have a concise description.

Annotations SHOULD include:

- Name and description.
- Artifact type.
- Purpose and scope.
- Responsible owner or role.
- Applicable lifecycle status.
- Relevant relationships.
- Applicable revision.
- Claim classification, when the annotation makes a factual or evaluative assertion.

Machine-readable identifiers MUST be preserved in source records, code, logs, and metadata. Human-readable explanations SHOULD accompany them in user-facing documentation.

### 5.3 Reference and Source Mapping Layer

Every annotated artifact MUST identify its authoritative source when one exists.

Reference selection SHOULD follow the meaning of the information:

| Information | Preferred authoritative source |
| -------------------- | ---------------------------------------------------- |
| Requirements | Approved requirements specification |
| Tasks | Authorized work register or project tracker |
| Findings | Original audit or defect record |
| Implementation | Revision-pinned source code or implementation record |
| Decisions | Accountable decision record |
| Verification | Exact test, review, or evidence record |
| Bibliographic claims | Identifiable publication or bibliographic record |

References MUST be sufficiently precise to identify the relevant section, record, file, comment, revision, or other target.

#### 5.3.1 Source precedence and conflict resolution

AAP does not assume that every project has a universal source hierarchy. Each adopting organization MUST define its own authority rules.

When sources conflict:

1. Identify the conflicting claims and their revisions.
2. Determine each source's declared authority, scope, owner, and effective date.
3. Apply the organization's approved source-precedence policy.
4. Preserve both references and document the conflict.
5. Escalate unresolved conflicts to the designated authority.
6. Mark the affected annotation **UNRESOLVED** until an authorized disposition is recorded.

A newer timestamp alone MUST NOT automatically override a formally authoritative source.

No automated agent or annotation tool may silently resolve a material authority conflict.

#### 5.3.2 Reference persistence

References MUST declare or permit determination of their persistence class.

| Class | Description | Examples |
| ------------------------------ | --------------------------------------------------- | ------------------------------------------------ |
| P1 — Persistent identifier | Identifier designed for durable resolution | DOI, ISBN, registered persistent identifier |
| P2 — Revision-pinned reference | Identifies a specific immutable revision | Full commit SHA, versioned artifact identifier |
| P3 — Stable record reference | Identifies a durable record within a managed system | Permanent issue or comment ID |
| P4 — Mutable location | Points to a location that may change | Branch URL, latest-document URL, mutable webpage |
| P5 — Unverified reference | Destination or persistence has not been established | Unchecked link or unresolved external reference |

P1 and P2 SHOULD be preferred where applicable. P3 MAY be used when its identifier is stable and the hosting system provides suitable retention. P4 MUST be supplemented by revision, retrieval date, archived evidence, or another suitable means of identifying the intended content when material claims depend on it. P5 MUST NOT be presented as verified evidence.

A URL's existence does not establish the authenticity, authority, or correctness of its content.

#### 5.3.3 Bibliographic references

Bibliographic references MAY use recognized citation conventions, including DOI and ISBN identifiers and applicable citation standards such as ISO 690.

AAP does not prescribe a universal citation style. The adopting organization MUST declare any required bibliographic profile separately.

### 5.4 Evidence and Provenance Layer

Claims and reported outcomes MUST be connected to supporting evidence where verification is required.

Evidence records SHOULD identify:

- Evidence identifier.
- Source and origin.
- Applicable artifact and revision.
- Collection or execution date.
- Verification method.
- Responsible operator and reviewer.
- Data classification.
- Integrity information, where available.
- Limitations and exclusions.
- Verification status.

The following distinctions MUST be preserved:

- Synthetic data versus historical data.
- Historical observations versus live observations.
- Proposed functionality versus implemented functionality.
- Author-reported results versus independently verified results.
- Documentation evidence versus runtime evidence.
- Planned work versus completed work.
- Inference versus directly observed fact.

Evidence supporting one revision MUST NOT automatically be attributed to another revision without a documented applicability assessment.

### 5.5 Governance and Decision Layer

AAP MUST distinguish artifact ownership from decision authority.

Where applicable, records SHOULD identify:

- Artifact owner.
- Execution or verification actor.
- Decision owner.
- Approver or authorized authority.
- Decision date.
- Decision rationale.
- Applicable evidence and revision.

Automated systems MAY prepare annotations, evidence summaries, and recommendations. They MUST NOT claim human approval, independent review, or authorization without corresponding evidence.

## 6. Claim and Lifecycle Classification

### 6.1 Claim classification

Every material claim SHOULD be classified using the following vocabulary:

| Classification | Meaning |
| -------------- | ----------------------------------------------------------------------- |
| VERIFIED | Supported by identified evidence and an applicable verification process |
| UNVERIFIED | Asserted but not yet sufficiently verified |
| ASSUMED | Accepted provisionally as an assumption |
| PLANNED | Describes intended future work or behavior |
| INFERRED | Derived from available information rather than directly observed |
| DISPUTED | Materially challenged or contradicted by identified evidence |

VERIFIED MUST identify its evidence and verification basis. It does not independently establish that the evidence is authentic, complete, or sufficient for every possible use.

### 6.2 Artifact lifecycle states

The artifact lifecycle and verification outcome are separate fields.

| Lifecycle state | Meaning |
| --------------- | -------------------------------------------------------------------------- |
| DRAFT | Under preparation |
| ACTIVE | Current and maintained |
| UNRESOLVED | Material definition, reference, ownership, or authority issue remains open |
| BLOCKED | A prerequisite prevents the required work or verification |
| DEPRECATED | Retained for history but no longer recommended for current use |
| SUPERSEDED | Replaced by an identified successor |
| ARCHIVED | Retained for historical reference without active maintenance |

An artifact MUST NOT be marked SUPERSEDED unless its successor is identified. DEPRECATED and ARCHIVED do not mean deleted.

### 6.3 Verification and decision outcomes

The following outcomes apply to verification or decision records, not as substitutes for artifact lifecycle states:

| Outcome | Meaning |
| -------------- | ----------------------------------------------------------------------- |
| PASS | Applicable acceptance criteria are satisfied by sufficient evidence |
| FAIL | Applicable acceptance criteria are not satisfied |
| BLOCKED | Verification cannot proceed because a prerequisite is missing |
| SKIP | Intentionally not executed; never equivalent to PASS |
| NOT_APPLICABLE | The criterion demonstrably does not apply |
| DEFERRED | An accountable decision owner explicitly postpones a decision or action |

Every outcome MUST have a defined scope and applicable criterion.

SKIP MUST include a reason. NOT_APPLICABLE MUST include a justification. DEFERRED MUST identify the decision owner and, where practical, a review condition or target date.

UNRESOLVED is an artifact or issue lifecycle condition, not a successful verification outcome.

## 7. Canonical Annotation Record

The machine-readable schema is the authoritative definition of the annotation record. Human-readable tables and forms MUST be derived from or kept consistent with it.

### 7.1 Required logical fields

| Field | Requirement | Description |
| ----------------- | -------------------------------- | -------------------------------------- |
| id | Required | Stable identifier |
| namespace | Required | Identifier namespace |
| title | Required | Human-readable name |
| description | Required | Meaning and purpose |
| type | Required | Artifact classification |
| lifecycle_status | Required | Artifact lifecycle state |
| source | Required | Authoritative or originating reference |
| claim_status | Conditional | Classification of material claims |
| revision | Conditional | Applicable revision |
| owner | Required at L3 | Responsible artifact owner |
| relationships | Required at L2 | Linked or dependent artifacts |
| evidence | Required at L2 | Supporting evidence references |
| decision_owner | Required where a decision exists | Accountable decision authority |
| approver | Conditional | Authorized approving actor |
| decision | Conditional | Decision or verification outcome |
| decision_date | Conditional | Date of recorded decision |
| supersedes | Conditional | Previous artifact or record |
| superseded_by | Conditional | Successor artifact or record |
| persistence_class | Required for references | P1–P5 classification |
| conformance_level | Required | L1, L2, or L3 |
| updated_at | Required | Last update timestamp |

Conditional fields MUST be present when their corresponding conditions apply. An absent decision MUST NOT be represented as an implicit approval.

### 7.2 Illustrative JSON record

The following is an illustrative L3 record. Values are examples, not actual verified project data.

```json
{
  "schema_version": "1.1",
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
    "revision": "v1.1",
    "retrieved_at": "2026-12-16T12:00:00Z"
  },
  "revision": "v1.1",
  "owner": {
    "actor_id": "ROLE-DOCUMENT-OWNER",
    "role": "Document owner"
  },
  "relationships": [
    {
      "type": "verified_by",
      "target_id": "TEST-001"
    }
  ],
  "evidence": [
    {
      "evidence_id": "EVD-001",
      "reference": "https://example.org/evidence/001",
      "persistence_class": "P4",
      "verification_status": "VERIFIED"
    }
  ],
  "decision_owner": {
    "actor_id": "ROLE-REQUIREMENTS-OWNER",
    "role": "Requirements owner"
  },
  "approver": null,
  "decision": "PASS",
  "decision_date": "2026-12-16",
  "supersedes": null,
  "superseded_by": null,
  "conformance_level": "L3",
  "updated_at": "2026-12-16T12:00:00Z"
}
```

The example is illustrative and does not establish a complete JSON Schema or prove that the example evidence exists. A production implementation MUST validate records against its published schema and local policy.

## 8. Relationship Model

Relationships connect artifacts without requiring them to share a storage location or platform.

AAP implementations SHOULD support at least the following relationship types:

| Relationship | Meaning |
| ------------- | -------------------------------------- |
| references | Points to another artifact |
| defines | Establishes a definition |
| derives_from | Originates from another artifact |
| implements | Implements a requirement or design |
| verifies | Provides verification for an artifact |
| supports | Supplies supporting evidence |
| contradicts | Conflicts with another claim or record |
| depends_on | Requires another artifact |
| owned_by | Identifies accountable ownership |
| approved_by | Identifies an approving authority |
| supersedes | Replaces an earlier artifact |
| superseded_by | Identifies a successor |

Relationship direction and target identity MUST be explicit. Implementations MAY extend the vocabulary while preserving the meaning of existing relationship types.

## 9. Annotation Workflow

The AAP lifecycle follows eight steps.

1. **Identify:** Determine which artifact, requirement, claim, or decision requires annotation.
2. **Classify:** Assign its type, namespace, and stable identifier.
3. **Describe:** Record its meaning, purpose, and scope.
4. **Reference:** Identify the authoritative source and applicable revision.
5. **Connect:** Establish relationships to relevant work, actors, and evidence.
6. **Validate:** Execute applicable structural, reference, provenance, and governance checks.
7. **Disposition:** Record PASS, FAIL, BLOCKED, SKIP, NOT_APPLICABLE, or DEFERRED as applicable, with accountable ownership.
8. **Maintain:** Revalidate affected annotations when sources, revisions, relationships, or decisions change.

### 9.1 Validation gate

Validation MUST produce an explicit result:

- **PASS:** All mandatory checks for the declared conformance level pass.
- **FAIL:** One or more mandatory checks fail.
- **BLOCKED:** Required inputs or authority are unavailable.
- **NOT_APPLICABLE:** A check is excluded with a recorded justification.

A failed or blocked validation MUST NOT be represented as conformance. Exceptions MUST be documented, scoped, justified, and approved by the designated authority where required.

## 10. Validation and Acceptance Checks

Each check has an identifiable condition and expected evidence.

| ID | Check | Pass condition | Required evidence |
| ------ | -------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------- |
| VAL-01 | Identifier uniqueness | No duplicate ID exists within the declared namespace | Namespace registry or uniqueness-check output |
| VAL-02 | Semantic completeness | Required title, description, and type are populated | Annotation record |
| VAL-03 | Source identification | Required authoritative source is identified | Source reference and authority declaration |
| VAL-04 | Reference resolution | Target resolves to the intended artifact or is explicitly marked unresolved | Link check or manual verification record |
| VAL-05 | Persistence classification | Every required reference has a P1–P5 classification | Reference metadata |
| VAL-06 | Revision consistency | Revision-sensitive claims identify the applicable revision | Revision-pinned source |
| VAL-07 | Claim integrity | Material claims have an appropriate claim classification | Claim record and supporting evidence |
| VAL-08 | Evidence traceability | L2/L3 records link evidence to the applicable artifact and revision | Evidence records |
| VAL-09 | Provenance completeness | Required origin, date, method, and actor fields are recorded | Provenance metadata |
| VAL-10 | Status validity | Lifecycle and decision outcomes use declared vocabularies | Validated status fields |
| VAL-11 | Decision accountability | Required decisions identify an authorized decision owner | Decision record |
| VAL-12 | Conflict handling | Material source conflicts are resolved or marked UNRESOLVED | Conflict and disposition record |
| VAL-13 | Relationship integrity | Relationship targets exist or are explicitly unresolved | Relationship validation output |
| VAL-14 | Supersession integrity | SUPERSEDED artifacts identify successors; successors preserve predecessor references | Lifecycle records |
| VAL-15 | History preservation | Material changes and decisions remain traceable | Revision history or audit log |
| VAL-16 | Conformance consistency | Required fields and checks for the declared level are satisfied | Conformance assessment |
| VAL-17 | Human authorization | Approval claims identify an authorized approving actor and decision record | Approval evidence |

A check passes only when its stated condition is demonstrated. Missing evidence is not a pass. Where a check cannot be completed because a prerequisite is unavailable, it MUST be marked BLOCKED rather than assumed successful.

Validation output SHOULD record check ID, result, evaluator, execution date, scope, evidence, and limitations.

## 11. Conformance Levels

AAP defines three cumulative conformance levels.

### L1 — Identifiable

Minimum requirements:

- Stable identifier and namespace.
- Title, description, and artifact type.
- Lifecycle status.
- Authoritative or originating source.
- Reference persistence classification.
- Applicable core vocabulary.

L1 establishes basic identification and navigability.

### L2 — Traceable

Includes all L1 requirements, plus:

- Applicable revision information.
- Claim classification for material claims.
- Explicit artifact relationships.
- Evidence references and provenance.
- Reference-resolution validation.
- Status and relationship consistency checks.

L2 establishes traceability between artifacts, claims, sources, and evidence.

### L3 — Governed

Includes all L2 requirements, plus:

- Explicit artifact ownership.
- Decision owner and approver distinctions.
- Decision and verification records.
- Conflict-resolution procedures.
- Supersession and deprecation management.
- Validation history.
- Formal conformance assessment.
- Human authorization evidence where approval is claimed.

L3 establishes governed, auditable annotation and decision management.

An implementation MUST declare its conformance level. It MUST NOT claim a higher level unless all mandatory requirements for that level are met.

Conformance to AAP does not establish legal, regulatory, security, or organizational certification.

## 12. Deprecation, Supersession, and Change Management

AAP records MUST preserve historical identity and material change history.

When an artifact becomes obsolete:

1. Retain its identifier and historical record.
2. Set its lifecycle state to DEPRECATED, SUPERSEDED, or ARCHIVED as appropriate.
3. Record the reason and effective date.
4. Identify the successor when one exists.
5. Preserve the relationship to the prior revision.
6. Review dependent annotations and references.
7. Revalidate affected claims and evidence for applicability.

A superseding artifact MUST NOT silently inherit approvals, evidence, or verification results from its predecessor.

Changes to the AAP specification itself MUST be versioned and MUST preserve the V1.0 baseline and revision history.

## 13. Implementation and Adoption

AAP MAY be implemented in:

- Markdown and structured documentation.
- Issue and project tracking platforms.
- Source-code repositories.
- Research and experimentation systems.
- Quality-assurance and audit systems.
- Compliance and governance environments.
- Knowledge graphs and metadata registries.
- AI-agent and multi-agent orchestration systems.

Adoption SHOULD proceed incrementally:

1. Define namespaces and authoritative sources.
2. Select an initial artifact set.
3. Implement L1 records and validation.
4. Introduce L2 evidence and relationship tracing.
5. Introduce L3 governance and decision controls.
6. Automate repeatable checks.
7. Evaluate cross-domain applicability.
8. Review and evolve local profiles without weakening core requirements.

An organization MAY publish domain-specific profiles, schemas, relationship vocabularies, and validation extensions.

## 14. Expected Outcomes

A properly implemented AAP should improve:

- Information discovery and navigation.
- Consistency across documents and systems.
- Requirements-to-implementation-to-evidence traceability.
- Revision and provenance management.
- Source authority and conflict visibility.
- Ownership and decision accountability.
- Audit readiness and historical continuity.
- Collaboration between humans and automated systems.
- Maintainability of interconnected information.

These are intended benefits, not guaranteed outcomes.

## 15. Limitations and Non-Guarantees

AAP is an information architecture, annotation process, and conformance framework.

AAP does not independently guarantee:

- Correctness of source material.
- Authenticity or completeness of evidence.
- Quality or correctness of implementation.
- Independence or competence of reviewers.
- Security or access-control enforcement.
- Legal or regulatory compliance.
- Accuracy of automated classification.
- Approval, deployment, operational readiness, or production authorization.

Such outcomes require separate technical controls, independent assessment where appropriate, competent authorities, and applicable organizational procedures.

## 16. Revision Record and Review Traceability

### 16.1 Baseline

AAP V1.0 established the initial five-layer conceptual architecture and its general-purpose principles.

### 16.2 V1.1 revision basis

V1.1 incorporates the following accepted findings from the independent V1.0 review:

| Review finding | V1.1 disposition |
| ----------------------------------- | ------------------------------------------------------ |
| Claim status absent from record | Added claim classification and record field |
| Decision authority under-specified | Separated artifact owner, decision owner, and approver |
| UNRESOLVED state undefined | Added artifact lifecycle state |
| Reference persistence absent | Added P1–P5 persistence classes |
| Source conflicts unaddressed | Added precedence policy and escalation |
| Validation rules not testable | Added VAL-01 through VAL-17 |
| No conformance levels | Added cumulative L1–L3 |
| Deprecation and supersession absent | Added lifecycle and change-management rules |
| Actor terminology too narrow | Generalized to actors, organizations, and roles |
| Record definition duplicated | Declared the machine-readable schema authoritative |
| Bibliographic profile absent | Added optional bibliographic-reference profile |

### 16.3 Revision preservation

V1.0 remains the historical baseline. V1.1 is a substantive revision, not a claim that V1.0 was technically implemented or formally certified.

The independent review is review input, not organizational approval or independent certification of V1.1.

## 17. Document Metadata

| Metadata | Value |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| Document ID | AAP-GEN-001 |
| Standard name | Annotation Architecture Process |
| Version | 1.1 |
| Scope | General-purpose |
| Document type | Architecture and operational process specification |
| Revision relationship | Substantive revision of V1.0 |
| Review basis | Independent review and accepted findings |
| Schema status | Illustrative JSON record included; formal JSON Schema publication remains a separate implementation deliverable |
| Validation status | Normative validation requirements defined; automated validator not supplied by this document |
| Conformance model | L1 — Identifiable; L2 — Traceable; L3 — Governed |
| Implementation status | Technology-neutral; implementation not prescribed |
| Approval | Subject to adopting organization |
| Authorization | No implied certification, approval, deployment, or operational authorization |
| Revision policy | Versioned changes with preserved history |

**End of Document — AAP V1.1**

### V1.1 revision outcome

The document now addresses all ten review findings and introduces a more operational framework.

**Important maturity distinction:** V1.1 defines the canonical record structure and validation requirements, but the JSON example is illustrative—not a formally published JSON Schema, and no automated validator has been implemented or tested.

The next deliverable should therefore be **AAP V1.1 Technical Package**, containing:

1. Formal JSON Schema.
2. YAML representation and examples.
3. Relationship-type registry.
4. Automated validation test cases.
5. L1–L3 conformance assessment checklist.

This preserves a clean distinction between the approved architecture specification, its technical implementation, and demonstrated conformance.

*V1.0 remains the historical baseline; V1.1 is a substantive proposed revision.*
