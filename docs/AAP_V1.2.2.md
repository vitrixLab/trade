# Annotation Architecture Process (AAP) V1.2.2

**Document ID:** AAP-GEN-001  
**Revision:** V1.2.2  
**Revision type:** Normative consistency corrections  
**Scope:** General-purpose  
**Status:** Proposed operational specification  
**Baseline:** AAP V1.2.1 (historical: V1.2, V1.1, V1.0)  
**Review input:** Review records in §16.6 (attribution unverified; provenance entries incomplete)

**Working revision:** V1.2.2 draft 10 (20 December 2026 UTC). See §16.5 for the change history.

V1.2.2 preserves V1.2.1's architecture and corrects the V1.2.1 consistency findings: `revision` requirements reconciled across §§7.1 and 11.1; `artifact_ref` and `applicable_revision` added to the evidence object; §16.6 records relabeled as incomplete provenance entries; §7.2 supersession extended to §7.1.1; source-authority representation defined; VAL-09 mandatory provenance subset made testable; VAL-16 negative tests expanded to cover malformed reference objects; each negative condition given its own test ID; and the `criterion_ref` condition repeated in all §11.1 columns. This specification is self-contained.

## 1. Purpose

The Annotation Architecture Process (AAP) defines a reusable architecture and process for identifying, describing, referencing, connecting, verifying, and maintaining information across documents, systems, projects, and workflows. AAP makes information understandable, navigable, traceable, verifiable, and maintainable by humans and automated systems. AAP is not merely a labeling or hyperlinking convention; it establishes relationships between an information artifact, its meaning, authoritative source, revision, supporting evidence, accountable actors, and associated decisions.

## 2. Scope and Applicability

AAP applies to information artifacts including requirements, specifications, standards, tasks, work packages, project records, documents, datasets, research outputs, findings, defects, audit observations, source code, implementations, releases, tests, verification results, evidence, decisions, approvals, exceptions, actors, organizations, reviewers, and responsible roles. It can be adopted in repositories, document-management systems, knowledge bases, research environments, quality-management processes, compliance workflows, and multi-agent systems. Organizations may extend its schema and conventions without removing the mandatory core requirements.

**Logical components.** AAP Core (§§1–6), AAP Record Model (§§7–8), AAP Validation Engine (§§9–10), and AAP Conformance Framework (§§11–12). This document remains the normative source until a component is separately published and supersedes it under §7.2.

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
3. **Source authority:** References MUST identify the source appropriate to the meaning and authority of the information, and the source's authority status MUST be representable.
4. **Traceability:** Relevant relationships among requirements, work, evidence, and decisions MUST be explicit.
5. **Evidence integrity:** Claims MUST be distinguishable from plans, assumptions, opinions, and unverified statements.
6. **Accountability:** Artifact ownership and decision authority MUST be separately identifiable where applicable.
7. **Revision awareness:** Revision-sensitive references and evidence MUST identify the applicable version or revision.
8. **Consistency:** Annotation structures and status vocabularies MUST follow declared conventions.
9. **Auditability:** Material changes, verification outcomes, and decisions MUST preserve sufficient history.
10. **Human oversight:** Automated annotation MUST NOT imply human approval, authorization, or independent verification.

## 5. Architecture

### 5.1 Identity Layer

Stable identifiers are established for requirements and controls, tasks and work packages, documents and specifications, findings and defects, tests and evidence records, actors, organizations and roles, decisions and approvals, and data objects.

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
6. Mark the affected annotation **UNRESOLVED** until an authorized disposition is recorded.

A newer timestamp alone MUST NOT automatically override a formally authoritative source. No automated agent or annotation tool may silently resolve a material authority conflict.

#### 5.3.2 Reference persistence

**Persistence classification is a property of each reference, not of the annotation record.** Every reference object (`source`, each `evidence` item, each `validation_refs` item, and `conformance_assessment_ref`) MUST carry a persistence class.

| Class | Description | Examples |
|---|---|---|
| P1 — Persistent identifier | Designed for durable resolution | DOI, ISBN, registered persistent identifier |
| P2 — Revision-pinned reference | Identifies a specific immutable revision | Full commit SHA, versioned artifact identifier |
| P3 — Stable record reference | Durable record within a managed system | Permanent issue or comment ID |
| P4 — Mutable location | Location that may change | Branch URL, latest-document URL, mutable webpage |
| P5 — Unverified reference | Destination or persistence not established | Unchecked link, unresolved external reference |

P1 and P2 SHOULD be preferred. P3 MAY be used when its identifier is stable and the hosting system provides suitable retention. P4 MUST be supplemented by revision, retrieval date, archived evidence, or another suitable means of identifying intended content when material claims depend on it. A P5 reference MUST NOT be marked as verified evidence or used to support a VERIFIED claim at any level. It MAY be recorded as an unverified lead outside the claim’s supporting evidence. A URL's existence does not establish the authenticity, authority, or correctness of its content.

#### 5.3.3 Source authority representation

The `source` reference object MUST carry an `authority` designation using the following vocabulary:

| Authority | Meaning |
|---|---|
| AUTHORITATIVE | The designated authoritative source for the claim under the organization's authority rules |
| ORIGINATING | The origin of the artifact, where no separate authority is designated |
| SECONDARY | A secondary or derivative source |
| UNVERIFIED | Authority has not been established |

The source MUST include an `authority_declaration_ref` reference object whenever the organization records its authority rules separately (all designations) or the source is AUTHORITATIVE. It MUST point to the applicable declaration or source-precedence policy. For AUTHORITATIVE sources the referenced record MUST designate that source as authoritative. UNVERIFIED authority MUST NOT be presented as established authority.

#### 5.3.4 Bibliographic references

Bibliographic references MAY use recognized citation conventions, including DOI and ISBN identifiers and applicable citation standards such as ISO 690. AAP does not prescribe a universal citation style; the adopting organization MUST declare any required bibliographic profile separately.

### 5.4 Evidence and Provenance Layer

Claims and reported outcomes MUST be connected to supporting evidence where verification is required.

The following distinctions MUST be preserved: synthetic versus historical data; historical versus live observations; proposed versus implemented functionality; author-reported versus independently verified results; documentation versus runtime evidence; planned versus completed work; inference versus directly observed fact.

Evidence supporting one revision MUST NOT automatically be attributed to another revision without a documented applicability assessment.

#### 5.4.1 Mandatory provenance fields

For evidence supporting an L2 or L3 annotation, the following evidence-object members MUST be present (the complete object structure is normative in §7.1.1):

| Member | Requirement at L2/L3 | Meaning |
|---|---|---|
| `evidence_id` | MUST | Stable evidence identifier |
| `reference` | MUST | Reference to the evidence source (with `persistence_class`) |
| `persistence_class` | MUST | P1–P5 classification of the reference |
| `artifact_ref` | MUST | The artifact to which this evidence applies |
| `applicable_revision` | MUST | The revision to which the evidence applies, or `"not_applicable"` with `revision_applicability_note` |
| `origin` | MUST | Source or origin of the evidence |
| `collected_at` | MUST | Collection or execution date |
| `method` | MUST | Verification or collection method |
| `actor` | MUST | Responsible operator or reviewer |
| `verification_status` | MUST | Verification status |

`data_classification`, `integrity_information`, `limitations`, and `reviewer` are SHOULD. At L1, a VERIFIED claim requires nonempty evidence (§6.1). Other L1 records MAY omit evidence unless verification is required (§5.4). For each supplied item, `evidence_id`, `reference`, `persistence_class`, `artifact_ref`, `applicable_revision`, and `verification_status` MUST be present.

### 5.5 Governance and Decision Layer

**Artifact ownership and decision authority MUST be distinguished.** Ownership requirements scale with conformance level:

- At **L3**, the artifact owner MUST be identified.
- At **L2**, the artifact owner SHOULD be identified.
- At **L1**, the artifact owner MAY be identified.

Records SHOULD identify the execution or verification actor and applicable evidence and revision. Decision and approval requirements follow §§6.3 and 7.1. Automated systems MAY prepare annotations, evidence summaries, and recommendations. They MUST NOT claim human approval, independent review, or authorization without corresponding evidence.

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

At every level, including L1, each VERIFIED claim MUST have at least one supporting item in `evidence`. The item or its referenced record MUST identify the verification process applied to that claim. The classification does not independently establish that evidence is authentic, complete, or sufficient for every possible use. Every reference used to support a VERIFIED claim MUST meet §5.3.2. Including eligible evidence alongside P5 support does not cure the violation.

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

**`ON_HOLD` replaces the V1.1 lifecycle state `BLOCKED`.** `BLOCKED` is reserved exclusively as a verification or decision outcome (§6.3) and MUST NOT be used as a lifecycle state. An artifact MUST NOT be marked SUPERSEDED unless its successor is identified. DEPRECATED and ARCHIVED do not mean deleted.

### 6.3 Verification and decision outcomes

| Outcome | Meaning |
|---|---|
| PASS | Applicable acceptance criteria are satisfied by sufficient evidence |
| FAIL | Applicable acceptance criteria are not satisfied |
| BLOCKED | Verification cannot proceed because a prerequisite is missing |
| SKIP | Intentionally not executed; never equivalent to PASS |
| NOT_APPLICABLE | The criterion demonstrably does not apply |
| DEFERRED | An accountable decision owner explicitly postpones a decision or action |

Every outcome MUST have a defined scope. Every decision MUST identify its owner, date and gate result via `decision_owner`, `decision_date` and `gate_ref` at all levels. Every decision MUST identify the criterion in scope via `criterion_ref`, including when evaluation is blocked, skipped, deferred or deemed inapplicable. Neither the overall gate nor explanatory text replaces this identifier. SKIP and NOT_APPLICABLE require a nonempty `decision_reason` explaining the omission or justifying exclusion, respectively. DEFERRED requires a nonempty `review_condition` describing when to reconsider. A date alone does not satisfy this requirement. UNRESOLVED is a lifecycle condition.

**Vocabulary separation:** SKIP and DEFERRED are decision-level outcomes. They are **not** validation-gate results (§9.1). A validation check that cannot be completed is BLOCKED; a criterion that does not apply is NOT_APPLICABLE with a recorded justification.

## 7. Canonical Annotation Record

### 7.1 Logical field table (normative)

| Field | Requirement | Description |
|---|---|---|
| schema_version | Required | Version of the record format this record conforms to |
| id | Required | Stable identifier |
| namespace | Required | Identifier namespace |
| title | Required | Human-readable name |
| description | Required | Meaning and purpose |
| type | Required | Artifact classification |
| lifecycle_status | Required | Artifact lifecycle state (§6.2) |
| source | Required | Reference object (§7.1.1); MUST include `persistence_class` and `authority` |
| claim_status | Conditional — MUST be present when the record makes a material factual or evaluative claim | Classification of material claims (§6.1) |
| revision | **MUST at L2 and L3; at L1, MUST when any claim is revision-sensitive** | Applicable revision |
| owner | MUST at L3; SHOULD at L2 | Responsible artifact owner |
| relationships | Required at L2 | Linked or dependent artifacts (§8) |
| evidence | Nonempty at L2 and L3, and at L1 for VERIFIED claims or when verification is otherwise required | Evidence reference objects (§7.1.1); each includes `persistence_class`, `artifact_ref`, and `applicable_revision` |
| decision_owner | Required where a decision exists (see §6.3) | Accountable decision authority |
| approver | Required where an approval claim is made; otherwise MAY be absent (null) | Authorized approving actor and approval record reference |
| decision | Conditional — present where a verification or decision outcome is recorded | Verification or decision outcome (§6.3) |
| criterion_ref | Required whenever `decision` is present at L1–L3 | Nonblank stable identifier of the criterion addressed by the decision, unique within the annotation’s namespace |
| decision_date | Required where `decision` is present | Date of recorded decision |
| gate_ref | Required for every decision at L1–L3 | Reference to the overall validation gate record (§9.1) |
| decision_reason | Required for SKIP and NOT_APPLICABLE | Nonblank reason or justification (§6.3) |
| review_condition | Required for DEFERRED | Nonblank condition for reconsideration (§6.3) |
| validation_refs | Required at L3 | Nonempty array of validation reference objects (§7.1.1) |
| conformance_assessment_ref | Required at L3 | Reference object (§7.1.1) to the formal conformance assessment |
| supersedes | Conditional | Previous artifact or record |
| superseded_by | Conditional | Successor artifact or record |
| conformance_level | Required | L1, L2, or L3 |
| updated_at | Required | Last update timestamp |

**`persistence_class` is not a top-level record field.** It is a required member of every reference object.

Conditional fields MUST be present when their corresponding conditions apply. An absent decision MUST NOT be represented as an implicit approval. A record MUST NOT declare `conformance_level: L3` without `validation_refs` and `conformance_assessment_ref`.

#### 7.1.1 Reference object structure (normative)

Every reference object MUST contain at least `reference` and `persistence_class`. The following required members apply by reference type:

| Reference type | Required members beyond `persistence_class` |
|---|---|
| `source` | `reference`, `authority` (AUTHORITATIVE / ORIGINATING / SECONDARY / UNVERIFIED); `authority_declaration_ref` when authority rules are recorded separately or authority is AUTHORITATIVE (§5.3.3); `revision` when revision-sensitive; `retrieved_at` when `persistence_class` is P4 or P5 |
| each `evidence` item | At every level, each item MUST include `evidence_id`, `reference`, `verification_status`, `artifact_ref`, and `applicable_revision` (or `"not_applicable"` with `revision_applicability_note`). L2 and L3 also require `origin`, `collected_at`, `method`, and `actor` (§5.4.1). |
| `gate_ref` | `reference`, `result` (overall result per §9.1). The reference MUST identify the gate record for the decision scope and the result MUST match that record. |
| each `validation_refs` item | `validation_id`, `reference`, `result` (PASS/FAIL/BLOCKED/NOT_APPLICABLE), `executed_at` |
| `conformance_assessment_ref` | `assessment_id`, `reference`, `assessed_at`, `assessment_result` (PASS, FAIL or BLOCKED), `assessed_level` (L1, L2 or L3), `assessed_namespace`, `assessed_id`, and `assessed_revision` whenever the annotation has a revision (always at L2 and L3) |

`artifact_ref` MUST identify the artifact to which the evidence applies and SHOULD be a reference object or a stable artifact identifier within a declared namespace. `applicable_revision` MUST be a revision string or `"not_applicable"` with a `revision_applicability_note` giving the justification. A reference object MUST NOT omit `persistence_class`. A scalar string is not a valid substitute for a reference object in any field listed above.

For every supplied assessment, `assessed_level`, `assessed_namespace` and `assessed_id` MUST equal the annotation’s `conformance_level`, `namespace` and `id`, respectively. The assessment’s `assessed_revision` MUST match the annotation’s `revision` exactly, including presence or absence. Only an L1 annotation without a revision can omit it. The referenced assessment identified by `assessment_id` MUST itself cover that same level, artifact and revision. Matching values copied into a reference cannot establish coverage on their own.

The reference and the assessment it identifies MUST each state an explicit `assessment_result` for that subject and level. The values MUST agree. Only PASS establishes a positive assessment. FAIL records nonconformance and BLOCKED records an incomplete assessment. Neither a passing validation gate nor a PASS decision substitutes for the assessment outcome.

### 7.2 Interim authority and supersession

**§7.1 and §7.1.1 remain normative until all three conditions hold:** the schema has been published, this document links to a complete supersession record issued by the designated specification authority, and the recorded effective date has arrived. The schema supersedes both sections together at the latest of those three events. A late publication or link has no retroactive effect.

The adopting organization’s designated specification authority is the AAP document owner named in its profile. The supersession record MUST identify the specification version being superseded, the schema version, a persistent reference (P1 or P2) to the published schema, and the effective date with time and UTC offset. After the transition, §§7.1 and 7.1.1 MUST be maintained as the schema’s human-readable rendering. Any discrepancy is a specification defect.

For example, if the schema is published on 1 June and the record takes effect on 10 June at 00:00 UTC, a link added on 5 June transfers authority on 10 June at 00:00 UTC. A link first added on 12 June transfers authority when linked on 12 June. Without the link, §§7.1 and 7.1.1 continue to govern.

### 7.3 Illustrative JSON record

```json
{
  "schema_version": "1.2.2",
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
    "authority": "AUTHORITATIVE",
    "authority_declaration_ref": {
      "reference": "https://example.org/authority-policy",
      "persistence_class": "P3"
    },
    "revision": "v1.2.2",
    "retrieved_at": "2026-12-16T12:00:00Z"
  },
  "revision": "v1.2.2",
  "owner": { "actor_id": "ROLE-DOCUMENT-OWNER", "role": "Document owner" },
  "relationships": [ { "type": "validated_by", "target_id": "VALRUN-001" } ],
  "evidence": [
    {
      "evidence_id": "EVD-001",
      "reference": "https://example.org/evidence/001",
      "persistence_class": "P4",
      "artifact_ref": "REQ-001",
      "applicable_revision": "v1.2.2",
      "origin": "verification-run",
      "collected_at": "2026-12-16T11:30:00Z",
      "method": "automated-validator",
      "actor": "ROLE-VERIFIER",
      "verification_status": "VERIFIED"
    }
  ],
  "decision_owner": { "actor_id": "ROLE-REQUIREMENTS-OWNER", "role": "Requirements owner" },
  "approver": null,
  "decision": "PASS",
  "criterion_ref": "AC-001",
  "decision_date": "2026-12-16",
  "gate_ref": {
    "reference": "https://example.org/gates/001",
    "persistence_class": "P3",
    "result": "PASS"
  },
  "validation_refs": [
    {
      "validation_id": "VALRUN-001",
      "reference": "https://example.org/validation/001",
      "persistence_class": "P3",
      "result": "PASS",
      "executed_at": "2026-12-16T11:30:00Z"
    }
  ],
  "conformance_assessment_ref": {
    "assessment_id": "CONF-001",
    "reference": "https://example.org/conformance/001",
    "persistence_class": "P3",
    "assessed_at": "2026-12-16T11:45:00Z",
    "assessed_level": "L3",
    "assessment_result": "PASS",
    "assessed_namespace": "example-project",
    "assessed_id": "REQ-001",
    "assessed_revision": "v1.2.2"
  },
  "supersedes": null,
  "superseded_by": null,
  "conformance_level": "L3",
  "updated_at": "2026-12-16T12:00:00Z"
}
```

Values are illustrative, not actual verified project data. The example does not establish a complete JSON Schema or prove that referenced evidence exists. A production implementation MUST validate records against the definition in force under §7.2 and applicable local policy.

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

1. **Identify** which artifact, requirement, claim, or decision requires annotation.
2. **Classify** its type, namespace, and stable identifier.
3. **Describe** its meaning, purpose, and scope.
4. **Reference** the authoritative source and applicable revision.
5. **Connect** relationships to relevant work, actors, and evidence.
6. **Validate** applicable structural, reference, provenance, and governance checks.
7. **Disposition** the outcome with accountable ownership (§9.2).
8. **Maintain** — revalidate affected annotations when sources, revisions, relationships, or decisions change.

### 9.1 Validation gate

| Gate result | Meaning |
|---|---|
| PASS | At least one mandatory check applies and every applicable mandatory check passes |
| FAIL | At least one mandatory check fails |
| BLOCKED | The mandatory checklist is empty, or no check fails and at least one mandatory result is blocked, missing or excluded without justification |
| NOT_APPLICABLE | The mandatory checklist is nonempty and every mandatory check is excluded with a recorded justification |

The gate record MUST retain each mandatory check’s ID, result and any exclusion justification. Treat missing results and unjustified exclusions as BLOCKED. An empty mandatory checklist is BLOCKED. For a nonempty checklist, evaluate in order and stop at the first match:

1. Any FAIL gives FAIL, even alongside BLOCKED.
2. Any BLOCKED gives BLOCKED.
3. Any PASS gives PASS.
4. Otherwise the result is NOT_APPLICABLE.

Combine check results independently of input order. Optional checks do not change the gate. A justified exclusion counts neither as a pass nor as a failure.

**SKIP and DEFERRED MUST NOT be recorded as validation-gate results.** A check that cannot be completed is BLOCKED. A failed or blocked validation MUST NOT be represented as conformance. Exceptions MUST be documented, scoped, justified, and approved by the designated authority where required.

### 9.2 Decision disposition

At L1, L2 and L3 the authorized decision owner MUST record the decision and link the overall gate result using `gate_ref` (§7.1.1). This reference is distinct from L3’s individual `validation_refs`. Apply the outcome-specific fields in §6.3. A BLOCKED gate may lead to DEFERRED with a mandatory `review_condition`. The gate remains BLOCKED and the artifact MUST NOT be marked conformant. The reference identifies the gate evaluated before disposition. Validation of the resulting decision record checks that earlier gate without including its own result in it.

At every level, the decision MUST be one of the outcomes allowed for the verified gate result below. A disposition MUST preserve the aggregate and every individual check result, including failures, blocked checks and exclusion justifications.

| Verified gate result | Allowed decisions |
|---|---|
| PASS | PASS, SKIP, DEFERRED |
| FAIL | FAIL, SKIP, DEFERRED |
| BLOCKED | BLOCKED, SKIP, DEFERRED |
| NOT_APPLICABLE | NOT_APPLICABLE, SKIP, DEFERRED |

SKIP and DEFERRED describe a subsequent action that the owner declines or postpones. They cannot reclassify a completed check. A valid disposition records what happened. Only a PASS decision with a PASS gate can support a positive conformance claim for that scope, subject to §11.

## 10. Validation and Acceptance Checks

| ID | Check | Pass condition | Required evidence |
|---|---|---|---|
| VAL-01 | Identifier uniqueness | No duplicate ID exists within the declared namespace | Namespace registry or uniqueness-check output |
| VAL-02 | Semantic completeness | Required title, description, and type are populated | Annotation record |
| VAL-03 | Source identification and authority | The source has `reference`, `persistence_class` and `authority`. Require `authority_declaration_ref` when authority rules are recorded separately or authority is AUTHORITATIVE, and verify the designation per §5.3.3 | Source reference and applicable authority record |
| VAL-04 | Reference resolution | Target resolves to the intended artifact or is explicitly marked unresolved | Link check or manual verification record |
| VAL-05 | Persistence classification. Reject a P5 evidence item with `verification_status` set to VERIFIED. Check use as claim support separately under VAL-07 | Every required reference object has a P1–P5 classification. Reject a P5 evidence item with `verification_status` set to VERIFIED. Check use as claim support separately under VAL-07 | Reference metadata |
| VAL-06 | Revision consistency | Revision-sensitive claims identify the applicable revision | Revision-pinned source |
| VAL-07 | Claim integrity | Material claims have an appropriate claim classification. For every VERIFIED claim, including at L1, verify that at least one evidence item supports the claim and identifies its verification basis directly or by reference (§6.1). Fail if any supporting reference has `persistence_class` P5, regardless of its verification status or other support | Claim record and supporting evidence |
| VAL-08 | Evidence traceability | L2/L3 records and L1 records with VERIFIED claims or other verification requirements have at least one evidence item. All supplied evidence items (including L1) include `artifact_ref` and `applicable_revision` (or a justified `"not_applicable"`) and link to the applicable artifact and revision | Evidence records |
| VAL-09 | Provenance completeness | The mandatory provenance members of §5.4.1 for the evidence type and level are recorded | Provenance metadata |
| VAL-10 | Status validity | Lifecycle and outcome tokens use declared vocabularies; `BLOCKED` is not used as a lifecycle state | Validated status fields |
| VAL-11 | Decision accountability | At each level verify the authorized owner, date, `criterion_ref` identifying the criterion within the decision scope, and outcome-specific fields (§6.3). Require a same-scope `gate_ref` matching the retained checks and aggregate (§9.1). Reject any decision outside the corresponding row of §9.2. | Decision, gate record and individual check results |
| VAL-12 | Conflict handling | Material source conflicts are resolved or marked UNRESOLVED | Conflict and disposition record |
| VAL-13 | Relationship integrity | Relationship targets exist or are explicitly unresolved | Relationship validation output |
| VAL-14 | Supersession integrity | SUPERSEDED artifacts identify successors; successors preserve predecessor references | Lifecycle records |
| VAL-15 | History preservation | Material changes and decisions remain traceable; prior versions recorded | Revision history or audit log |
| VAL-16 | Conformance consistency | Required fields and checks for the declared level are satisfied. L3 requires nonempty, well-formed `validation_refs` and a valid `conformance_assessment_ref`. At L3, check every validation result under §9.1. Any FAIL makes VAL-16 fail. Otherwise any BLOCKED blocks VAL-16, even with a PASS gate, decision and assessment. Justified NOT_APPLICABLE exclusions do not count as passes. Verify every assessment reference and its target against the annotation’s level, namespace, ID and revision (§7.1.1). Require PASS in both the reference and the underlying assessment. Fail VAL-16 for a mismatch, a missing or invalid result in an available record, or an explicit FAIL. Matching BLOCKED assessment results or unavailable assessment evidence block verification. Across all checks, failure takes precedence over blocking. Only a passing VAL-16 permits a conformance claim. | Conformance assessment and annotated artifact |
| VAL-17 | Human authorization | Approval claims identify an authorized approving actor and decision record | Approval evidence |

A check passes only when its stated condition is demonstrated. Missing evidence is not a pass. Where a check cannot be completed because a prerequisite is unavailable, it MUST be marked BLOCKED rather than assumed successful. Validation output SHOULD record check ID, result, evaluator, execution date, scope, evidence, and limitations.

### 10.1 Negative-test requirements (normative)

Each distinct failure mode has an identifiable test case. A conforming validator MUST include negative test cases demonstrating rejection of at least:

- VAL-01: duplicate identifier within a namespace (TC-01N)
- VAL-02: missing title (TC-02N1), missing description (TC-02N2), missing type (TC-02N3)
- VAL-03: missing source (TC-03N1); source not a reference object (TC-03N2); source missing `authority` (TC-03N3); AUTHORITATIVE source without `authority_declaration_ref` (TC-03N4), SECONDARY source missing that reference under separately recorded rules (TC-03N5), cited policy omitting the claimed AUTHORITATIVE designation (TC-03N6)
- VAL-04: unresolved mandatory reference presented as resolved (TC-04N)
- VAL-05: `source` missing `persistence_class` (TC-05N1); evidence item missing `persistence_class` (TC-05N2); validation_refs item missing `persistence_class` (TC-05N3); conformance_assessment_ref missing `persistence_class` (TC-05N4), gate_ref missing `persistence_class` (TC-05N5), P5 evidence marked VERIFIED (TC-05N6)
- VAL-06: revision-sensitive claim without revision (TC-06N)
- VAL-07: material claim without `claim_status` (TC-07N), L1 VERIFIED claim with omitted evidence (TC-07N1), empty evidence array (TC-07N2), unrelated evidence only (TC-07N3), supporting evidence without an identified verification basis (TC-07N4), VERIFIED claim supported solely by P5 evidence (TC-07N5), VERIFIED claim citing both eligible and P5 evidence as support (TC-07N6)
- VAL-08: L2/L3 record without evidence (TC-08N1); evidence item missing `artifact_ref` (TC-08N2); evidence item missing `applicable_revision` (TC-08N3), L1 VERIFIED record with no evidence items (TC-08N4)
- VAL-09: For L2 and L3, omit `origin` (TC-09N1), `collected_at` (TC-09N2), `method` (TC-09N3), or `actor` (TC-09N4) individually. At any level, omit `verification_status` from an evidence item (TC-09N5).
- VAL-10: unrecognized lifecycle token (TC-10N1); unrecognized outcome token (TC-10N2); `BLOCKED` used as a lifecycle state (TC-10N3)
- VAL-11: decision without `decision_owner` (TC-11N), missing `gate_ref` (TC-11N1), SKIP without a reason (TC-11N2), NOT_APPLICABLE without justification (TC-11N3), DEFERRED with only a target date (TC-11N4), wrong overall gate result (TC-11N5), missing decision date (TC-11N6), missing `criterion_ref` for PASS (TC-11N7) or FAIL (TC-11N8), gate for a different scope (TC-11N9), DEFERRED without any review condition or date (TC-11N10). Incompatible decisions with an accurately reported gate include PASS on FAIL (TC-11N11), PASS on BLOCKED (TC-11N12), PASS on NOT_APPLICABLE (TC-11N13), FAIL on PASS (TC-11N14), FAIL on BLOCKED (TC-11N15), FAIL on NOT_APPLICABLE (TC-11N16), BLOCKED on PASS (TC-11N17), BLOCKED on FAIL (TC-11N18), BLOCKED on NOT_APPLICABLE (TC-11N19), NOT_APPLICABLE on PASS (TC-11N20), NOT_APPLICABLE on FAIL (TC-11N21), NOT_APPLICABLE on BLOCKED (TC-11N22). Also reject missing `criterion_ref` for SKIP (TC-11N23), NOT_APPLICABLE (TC-11N24), DEFERRED (TC-11N25) and BLOCKED (TC-11N26), a blank identifier (TC-11N27) or a criterion outside the decision scope (TC-11N28).
- VAL-12: unresolved material conflict not marked UNRESOLVED (TC-12N)
- VAL-13: relationship target absent and not marked unresolved (TC-13N)
- VAL-14: SUPERSEDED artifact without `superseded_by` (TC-14N)
- VAL-15: missing or unrecoverable history for a material change or decision (TC-15N)
- VAL-16: missing L3 `validation_refs` (TC-16N1), missing L3 assessment (TC-16N2), SKIP recorded as PASS (TC-16N3), validation item missing a required member (TC-16N4), assessment missing a required member (TC-16N5), declared level unmet by other fields (TC-16N6), invalid validation `result` (TC-16N7), invalid `assessed_level` token (TC-16N8), L3 with a valid L2 assessment (TC-16N9), SKIP as gate result (TC-16N10), DEFERRED as gate result (TC-16N11), empty L3 validation list (TC-16N12), different assessed namespace (TC-16N13), different assessed artifact ID (TC-16N14), stale assessed revision (TC-16N15), matching reference metadata pointing to an assessment for a different artifact (TC-16N16), matching reference metadata pointing to an assessment for a different revision (TC-16N17), matching FAIL assessment results (TC-16N18), reference stating PASS for a FAIL assessment (TC-16N19), accessible assessment lacking a result (TC-16N20), invalid reference result token (TC-16N21), failed L3 validation (TC-16N22), blocked L3 validation (TC-16N23).
- VAL-17: approval claim without approver record (TC-17N)

For TC-16N22 and TC-16N23 keep the §7.3 gate, decision and assessment at PASS. Supply a well-formed validation reference matching a FAIL or BLOCKED run, respectively. Expect VAL-16 to return FAIL or BLOCKED, respectively, and deny conformance in both cases. Repeat with a separate PASS run in either order. With both FAIL and BLOCKED, expect FAIL in either order.

### 10.2 Normative test-case mapping

Executable implementation is a Validation Engine (technical package) deliverable.

For TC-11P and TC-11N5 test both orders of each pair below at each level. Accept the stated aggregate and reject any other reported result. Preserve both check outcomes. For TC-11P and TC-11N11 through TC-11N22 exercise all 24 gate and decision pairs at L1, L2 and L3. Keep the gate reference accurate, supply all fields required by the chosen decision and verify that the stored checks and aggregate remain unchanged. Include a FAIL gate with both FAIL and BLOCKED inputs.

| Mandatory inputs | Overall result |
|---|---|
| FAIL + BLOCKED | FAIL |
| BLOCKED + PASS | BLOCKED |
| PASS + justified NOT_APPLICABLE | PASS |
| Two justified NOT_APPLICABLE | NOT_APPLICABLE |
| PASS + missing result | BLOCKED |

Run TC-07N5 and TC-07N6 at L1, L2 and L3. Keep the evidence metadata complete and mark the P5 item UNVERIFIED so that VAL-05 passes. Expect VAL-07 to fail in both cases. For TC-05N6 mark the P5 item VERIFIED without making a VERIFIED claim to isolate the item-level failure.

Run the decision cases at all three levels. For TC-16N4 and TC-16N5 remove one required member per run and append its name to the case ID in the execution report. For TC-16P use the L3 subject in §7.3 and supply a matching assessment explicitly reporting PASS. For TC-16N13–N15 change only the indicated reference member. For TC-16N16–N17 leave the reference unchanged and change only the underlying assessment’s subject or revision.

For TC-16N18 through TC-16N21 keep the §7.3 gate and decision at PASS and vary only the assessment results. Expect VAL-16 to fail in each case. TC-16N5.assessment_result covers omission from the reference. Separately verify that matching BLOCKED results and an inaccessible assessment each produce BLOCKED and prevent acceptance.

| Rule | Positive test | Negative test(s) |
|---|---|---|
| VAL-01 | TC-01P unique ID accepted | TC-01N |
| VAL-02 | TC-02P complete record accepted | TC-02N1, TC-02N2, TC-02N3 |
| VAL-03 | TC-03P accept a SECONDARY source with the required policy reference and an AUTHORITATIVE source explicitly listed in its policy | TC-03N1, TC-03N2, TC-03N3, TC-03N4, TC-03N5, TC-03N6 |
| VAL-04 | TC-04P resolved target accepted | TC-04N |
| VAL-05 | TC-05P accept correctly classified references including a P5 lead outside verified evidence | TC-05N1, TC-05N2, TC-05N3, TC-05N4, TC-05N5, TC-05N6 |
| VAL-06 | TC-06P revision-pinned claim accepted | TC-06N |
| VAL-07 | TC-07P accept an L1 VERIFIED claim with eligible P1–P4 supporting evidence and a verification basis, and an L1 UNVERIFIED claim without evidence when verification is optional | TC-07N, TC-07N1, TC-07N2, TC-07N3, TC-07N4, TC-07N5, TC-07N6 |
| VAL-08 | TC-08P linked evidence accepted | TC-08N1, TC-08N2, TC-08N3, TC-08N4 |
| VAL-09 | TC-09P accept the minimum provenance for each level (§5.4.1), including an L1 evidence item without `origin`, `collected_at`, `method`, or `actor` | TC-09N1, TC-09N2, TC-09N3, TC-09N4, TC-09N5 |
| VAL-10 | TC-10P valid tokens accepted | TC-10N1, TC-10N2, TC-10N3 |
| VAL-11 | TC-11P accept each allowed gate and decision pair in §9.2 with an in-scope `criterion_ref` and all other required fields | TC-11N, TC-11N1, TC-11N2, TC-11N3, TC-11N4, TC-11N5, TC-11N6, TC-11N7, TC-11N8, TC-11N9, TC-11N10, TC-11N11, TC-11N12, TC-11N13, TC-11N14, TC-11N15, TC-11N16, TC-11N17, TC-11N18, TC-11N19, TC-11N20, TC-11N21, TC-11N22, TC-11N23, TC-11N24, TC-11N25, TC-11N26, TC-11N27, TC-11N28 |
| VAL-12 | TC-12P resolved conflict accepted | TC-12N |
| VAL-13 | TC-13P existing target accepted | TC-13N |
| VAL-14 | TC-14P supersession with successor accepted | TC-14N |
| VAL-15 | TC-15P history traceable accepted | TC-15N |
| VAL-16 | TC-16P accept L3 with passing validation records and a verified PASS from an L3 assessment covering the same namespace, artifact ID and revision | TC-16N1, TC-16N2, TC-16N3, TC-16N4, TC-16N5, TC-16N6, TC-16N7, TC-16N8, TC-16N9, TC-16N10, TC-16N11, TC-16N12, TC-16N13, TC-16N14, TC-16N15, TC-16N16, TC-16N17, TC-16N18, TC-16N19, TC-16N20, TC-16N21, TC-16N22, TC-16N23 |
| VAL-17 | TC-17P authorized approval accepted | TC-17N |

## 11. Conformance Levels

### 11.1 Mandatory field mapping by level

| Field | L1 — Identifiable | L2 — Traceable | L3 — Governed |
|---|---|---|---|
| schema_version, id, namespace, title, description, type | MUST | MUST | MUST |
| lifecycle_status | MUST | MUST | MUST |
| source (reference object with `persistence_class` and `authority`) | MUST | MUST | MUST |
| conformance_level | MUST | MUST | MUST |
| updated_at | MUST | MUST | MUST |
| revision | COND — MUST when any claim is revision-sensitive | MUST | MUST |
| claim_status | COND — MUST when material claim | COND — MUST when material claim | COND — MUST when material claim |
| relationships | MAY | MUST | MUST |
| evidence | MUST be nonempty for VERIFIED claims or when verification is otherwise required, MAY otherwise | MUST be nonempty | MUST be nonempty |
| owner | MAY | SHOULD | MUST |
| decision_owner | COND — MUST when decision exists | COND — MUST when decision exists | COND — MUST when decision exists |
| decision / decision_date | COND — MUST when an outcome is recorded | COND — MUST when an outcome is recorded | COND — MUST when an outcome is recorded |
| criterion_ref | COND — MUST when `decision` is present | COND — MUST when `decision` is present | COND — MUST when `decision` is present |
| gate_ref | COND — MUST when decision exists | COND — MUST when decision exists | COND — MUST when decision exists |
| decision_reason | COND — MUST when SKIP or NOT_APPLICABLE | COND — MUST when SKIP or NOT_APPLICABLE | COND — MUST when SKIP or NOT_APPLICABLE |
| review_condition | COND — MUST when DEFERRED | COND — MUST when DEFERRED | COND — MUST when DEFERRED |
| approver | COND — MUST when an approval claim is made | COND — MUST when an approval claim is made | COND — MUST when an approval claim is made |
| validation_refs | — | — | MUST |
| conformance_assessment_ref | — | — | MUST |
| supersedes / superseded_by | COND — MUST when applicable | COND — MUST when applicable | COND — MUST when applicable |

### 11.2 Level definitions

**L1 — Identifiable:** the fields marked MUST in the L1 column, including the source reference with its persistence classification and authority designation (§5.3.3), and the applicable core vocabulary (lifecycle §6.2, claim §6.1, outcome §6.3, relationships §8).

**L2 — Traceable:** all L1 requirements, plus the fields marked MUST in the L2 column, evidence objects carrying `artifact_ref` and `applicable_revision`, reference-resolution validation, and status and relationship consistency checks.

**L3 — Governed:** all L2 requirements, plus the fields marked MUST in the L3 column — including `owner`, `decision_owner` where decisions exist, `validation_refs`, and `conformance_assessment_ref` pointing to actual validation and conformance assessment records — and conflict-resolution procedures, supersession management, and human authorization evidence where approval is claimed.

An implementation MUST declare its conformance level and MUST NOT claim a higher level unless all mandatory requirements are met. **Declaring L3 without linked validation and conformance records is a VAL-16 failure.** Conformance to AAP does not establish legal, regulatory, security, or organizational certification. L3 requires a verified PASS from the linked assessment under VAL-16. Any FAIL or BLOCKED result in `validation_refs` prevents conformance.

## 12. Deprecation, Supersession, and Change Management

When an artifact becomes obsolete: retain its identifier and historical record; set lifecycle state to DEPRECATED, SUPERSEDED, or ARCHIVED; record reason and effective date; identify the successor when one exists; preserve the relationship to the prior revision; review dependent annotations and references; revalidate affected claims and evidence for applicability.

A superseding artifact MUST NOT silently inherit approvals, evidence, or verification results from its predecessor. Changes to the AAP specification itself MUST be versioned under §7.2 and MUST preserve the V1.0, V1.1, V1.2, and V1.2.1 baselines and revision history.

## 13. Implementation and Adoption

AAP MAY be implemented in Markdown and structured documentation, issue and project tracking platforms, source-code repositories, research and experimentation systems, quality-assurance and audit systems, compliance and governance environments, knowledge graphs and metadata registries, and AI-agent orchestration systems.

Adoption SHOULD proceed incrementally: define namespaces and authoritative sources; select an initial artifact set; implement L1 records and validation; introduce L2 evidence and relationship tracing; introduce L3 governance and decision controls; automate repeatable checks including negative tests; evaluate cross-domain applicability; review and evolve local profiles without weakening core requirements.

## 14. Expected Outcomes

A properly implemented AAP should improve information discovery and navigation; consistency across documents and systems; requirements-to-implementation-to-evidence traceability; revision and provenance management; source authority and conflict visibility; ownership and decision accountability; audit readiness and historical continuity; collaboration between humans and automated systems; and maintainability of interconnected information. These are intended benefits, not guaranteed outcomes.

## 15. Limitations and Non-Guarantees

AAP does not independently guarantee correctness of source material; authenticity or completeness of evidence; quality or correctness of implementation; independence or competence of reviewers; security or access-control enforcement; legal or regulatory compliance; accuracy of automated classification; or approval, deployment, operational readiness, or production authorization.

## 16. Revision Record and Review Traceability

### 16.1 Baseline

AAP V1.0 established the initial five-layer conceptual architecture. V1.1 converted principles into normative requirements and added the record model, VAL-01–VAL-17, L1–L3 conformance, and supersession rules. V1.2 corrected V1.1's eight implementation-level inconsistencies and added claim-lifecycle separation, persistence classification, `criterion_ref`, negative-test requirements, and test-case mapping. V1.2.1 corrected V1.2's nine consistency findings and added the reference-object structure, level field mapping, and supersession authority.

Repository copies pinned to their publication commits include [V1.0](https://github.com/vitrixLab/trade/blob/d638e6a7cc0ed5b9e535d9a924f32aea6de38c76/docs/AAP_V1.0.md), [V1.1](https://github.com/vitrixLab/trade/blob/b47737e4b48d70cc6009e8cfe187291cdc94d48f/docs/AAP_V1.1.md), [V1.2](https://github.com/vitrixLab/trade/blob/6009c37b31f64d28e45fa5bcada9d60426146341/docs/AAP_V1.2.md), [V1.2.1](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.1.md). These links establish retrievability. Original provenance remains subject to verification.

### 16.2 V1.1 revision basis (historical)

See V1.1. Correction retained from V1.2: nine of ten V1.0 findings were fully incorporated in V1.1; the schema-authority finding was declared only.

### 16.3 V1.2 revision basis (historical)

See V1.2 §16.3.

### 16.4 V1.2.1 revision basis (historical)

See V1.2.1 §16.4.

### 16.5 V1.2.2 revision basis

The [published proposal](https://github.com/vitrixLab/trade/blob/98c687bfb2ff2200516fe62b32e0bbb0663ab19d/docs/AAP_V1.2.2.md) was followed by [draft 2](https://github.com/vitrixLab/trade/blob/4aaac8cad38d4d54aae5ddb3fa9e4fbdc0febc76/docs/AAP_V1.2.2.md), which clarified L1 evidence and reopened gate 10. [Draft 3](https://github.com/vitrixLab/trade/blob/59486499af178cc6f37154ba670ef2fc07a4e57c/docs/AAP_V1.2.2.md) revised authority references, decision records, gate aggregation, assessment matching and the test inventory in response to [PR #87](https://github.com/vitrixLab/trade/pull/87). Draft 4 clarifies when schema authority transfers and binds conformance assessments to the annotated artifact and revision following [review 6382809301](https://github.com/vitrixLab/trade/pull/87#pullrequestreview-6382809301). No schema supersession or approval is recorded. Draft 5 updates the [previous draft](https://github.com/vitrixLab/trade/blob/ddd3ab6f4dcb3e737e459b082145729c30d0558c/docs/AAP_V1.2.2.md) to enforce decision compatibility with the verified gate and use a core relationship in §7.3.

Draft 6 updates [draft 5](https://github.com/vitrixLab/trade/blob/2120525cd49a21d93e53b0d20bb9159fc7deca72/docs/AAP_V1.2.2.md) to require an explicit positive assessment for L3 following [review 6383441331](https://github.com/vitrixLab/trade/pull/87#pullrequestreview-6383441331).

Draft 7 extends the [draft 6](https://github.com/vitrixLab/trade/blob/fb0ce0a7488398e8f2242ea925ab07e815004cd4/docs/AAP_V1.2.2.md) criterion requirement to all decision outcomes at every level following [review 6383672750](https://github.com/vitrixLab/trade/pull/87#pullrequestreview-6383672750).

Draft 8 clarifies the [draft 7](https://github.com/vitrixLab/trade/blob/bb3b9eaa83c284f9ece3082aa89ae7e3616b8d55/docs/AAP_V1.2.2.md) evidence requirement for VERIFIED claims at L1 following [review 6383770964](https://github.com/vitrixLab/trade/pull/87#pullrequestreview-6383770964).

Draft 9 clarifies the [draft 8](https://github.com/vitrixLab/trade/blob/d9c7ebf9b3c715240a223ecd7dfb06d2776dfd9b/docs/AAP_V1.2.2.md) restrictions on P5 evidence following [review 6383894618](https://github.com/vitrixLab/trade/pull/87#pullrequestreview-6383894618).

Draft 10 updates [draft 9](https://github.com/vitrixLab/trade/blob/9db04f9cc6e5039b7affa0dcff52d57a3f7fa2c4/docs/AAP_V1.2.2.md?plain=1#L432) to prevent failed or blocked validation runs from supporting governed conformance, following the [validation reference finding](https://github.com/vitrixLab/trade/pull/87#discussion_r4956521075).

| V1.2.1 review finding | V1.2.2 disposition |
|---|---|
| Critical: `revision` conditional vs MUST at L2/L3 | Reconciled: §7.1 now states "MUST at L2 and L3; at L1, MUST when revision-sensitive"; §11.1 aligned |
| Critical: evidence object lacks artifact/revision | `artifact_ref` and `applicable_revision` added as mandatory evidence members (§5.4.1, §7.1.1); VAL-08 updated; negative tests TC-08N2/N3 |
| Critical: §16.5 review records violate own rule | Relabeled as incomplete provenance entries (§16.6) |
| High: §7.2 supersession excludes §7.1.1 | §7.2 defines a single transition for both §7.1 and §7.1.1 |
| High: source authority representation undefined | Added §5.3.3 and `authority` / `authority_declaration_ref` to source object; VAL-03 updated; TC-03N3/N4 |
| High: VAL-16 malformed reference-object tests missing | Added TC-16N4 (malformed validation_refs) and TC-16N5 (malformed conformance_assessment_ref) |
| High: VAL-09 mandatory provenance subset undefined | Added §5.4.1 mandatory provenance table; VAL-09 references it; TC-09N1–N5 |
| Medium: each negative condition needs own test ID | §10.1 and §10.2 expanded to individual test IDs |
| Medium: `criterion_ref` condition not repeated in §11.1 | Exact condition repeated in all three columns |

### 16.6 Review provenance entries (incomplete)

Review records are inputs, not approvals. A **completed review record** MUST contain reviewer identity or role, review date, artifact reference, and scope reviewed. A provenance entry with one or more of these fields missing is an **incomplete provenance entry**, MUST be labeled as such, and MUST NOT be cited as evidence of review, independence, or acceptance. Vendor or tool names MUST NOT be asserted without a verifiable record reference.

| Entry ID | Type | Reviewer (identity/role) | Date | Scope reviewed | Artifact reference | Status |
|---|---|---|---|---|---|---|
| [REV-001](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L107) | Incomplete provenance entry | **Missing** | 2026-12-16 | [V1.0](https://github.com/vitrixLab/trade/blob/d638e6a7cc0ed5b9e535d9a924f32aea6de38c76/docs/AAP_V1.0.md) review (10 findings) | **Missing** | Incomplete — not a completed review record |
| [REV-002](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L108) | Incomplete provenance entry | **Missing** | 2026-12-16 | [V1.1](https://github.com/vitrixLab/trade/blob/b47737e4b48d70cc6009e8cfe187291cdc94d48f/docs/AAP_V1.1.md) review (8 findings) | **Missing** | Incomplete — not a completed review record |
| [REV-003](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L109) | Incomplete provenance entry | **Missing** | 2026-12-16 | [V1.2](https://github.com/vitrixLab/trade/blob/6009c37b31f64d28e45fa5bcada9d60426146341/docs/AAP_V1.2.md) consistency review (9 findings) | **Missing** | Incomplete — not a completed review record |
| [REV-004](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L110) | Incomplete provenance entry | **Missing** | 2026-12-16 | [V1.2.1](https://github.com/vitrixLab/trade/blob/62e099980990aaaaba7e81febc49884232ff845d/docs/AAP_V1.2.1.md) consistency review (9 findings) | **Missing** | Incomplete — not a completed review record |

V1.2.2's corrections derive from these entries as review input only. They do not constitute independent review, acceptance, or approval of V1.2.2. Attribution remains open until a verifiable reference is recorded.

[AAP-RETRIEVAL-REPORT-001 ? ChatGPT & DeepSeek revision retrieval report](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L1-L28) distinguishes the archived editions from the original review events. Each entry ID links to the corresponding inventory row. The version links identify the documents reviewed. Both the reviewer and the original review artifact remain unverified for all four entries.

For [Gate 11 ? review provenance](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L208-L223), follow the [evidence recovery plan](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L191-L206) and apply the [completion criteria](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L130-L142) to each entry separately. Record any new review under its own date. See the disclosures for [DeepSeek review input](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L144-L156) and [ChatGPT contributions](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L158-L171).

## 17. Document Metadata

| Metadata | Value |
|---|---|
| Document ID | AAP-GEN-001 |
| Standard name | Annotation Architecture Process |
| Version | 1.2.2 |
| Scope | General-purpose |
| Document type | Architecture and operational process specification |
| Revision relationship | Normative consistency corrections to V1.2.1; historical baselines V1.0–V1.2.1 |
| Review basis | Incomplete provenance entries REV-001–REV-004 (§16.6); attribution unverified |
| Schema status | §§7.1 and 7.1.1 normative; formal JSON Schema not yet published |
| Validation status | VAL-01–VAL-17 normative; test mapping normative (§10.2); executable validator not supplied |
| Conformance model | L1 — Identifiable; L2 — Traceable; L3 — Governed |
| Implementation status | Technology-neutral; implementation not prescribed |
| Approval | Subject to adopting organization |
| Authorization | No implied certification, approval, deployment, or operational authorization |
| Revision policy | Versioned changes with preserved history |

**End of Document — AAP V1.2.2**

---

## Acceptance gates at V1.2.2

| # | Gate | Status |
|---|---|---|
| 1 | `revision` reconciled across §7.1 and §11.1 | ✅ |
| 2 | Evidence-to-artifact and evidence-to-revision explicit | ✅ `artifact_ref`, `applicable_revision`; VAL-08; TC-08N2/N3 |
| 3 | Incomplete review-provenance entries distinguished from completed review records | ✅ §16.6 |
| 4 | Supersession rule covers §7.1 and §7.1.1 | ✅ §7.2 |
| 5 | Source-authority representation defined | ✅ §5.3.3; VAL-03; TC-03N3/N4 |
| 6 | VAL-09 mandatory provenance testable | ✅ §5.4.1; TC-09N1–N5 |
| 7 | VAL-16 malformed reference-object tests | ✅ TC-16N4, TC-16N5, TC-16N7, TC-16N8 |
| 8 | Every negative condition has an identifiable test ID | ✅ §§10.1, 10.2 |
| 9 | `criterion_ref` condition repeated in §11.1 | ✅ all columns |
| 10 | Historical baselines preserved | ⚠️ **Open** — §16.1 links all four repository copies. Verify their provenance against the original editions before closure. |
| 11 | [Review provenance verified](https://github.com/vitrixLab/trade/blob/e5857550fd8ed506d385b85d0bf3367f2084e394/docs/CHATGPT_DEEPSEEK_DOCUMENT_VERSIONS_REVISIONS_RETRIEVAL_REPORT.md?plain=1#L101-L112) | ⚠️ **Open** — entries explicitly incomplete; original review evidence is still missing for all four entries |
| 12 | Executable validator | ⚠️ **Pending** — technical package deliverable |

**Freeze recommendation:** Keep V1.2.2 proposed until gates 10 and 11 close, remaining findings are dispositioned and the designated specification authority records its approval and effective date in [Issue #86](https://github.com/vitrixLab/trade/issues/86). No freeze, conformance or independent review is claimed. Gate 12 remains a separate milestone.

**Next deliverable:** After approval, a technical package against the approved revision — formal JSON Schema (superseding §§7.1/7.1.1 per §7.2), YAML examples and canonical fixtures, relationship registry, executable positive/negative test cases TC-01P/N through TC-17P/N with individual negative IDs, L1–L3 assessment checklist, and validator execution report.

**Milestone distinction retained:** complete specification (V1.2.2) ≠ published schema ≠ passing validator suite ≠ independently assessed conformance.

_AI transparency ? OpenAI Codex ? GPT-6 ? 17 December 2026 UTC ? Linked the retrieval report to ?16.6 and Gate 11. Checked the four inventory rows and archive links. Historical authorship, independence and approval remain unverified._

_AI assistance | OpenAI Codex, GPT-6 | 20 December 2026 | Draft 10 validation rules and test mappings checked statically. No executable validator run or approval._
