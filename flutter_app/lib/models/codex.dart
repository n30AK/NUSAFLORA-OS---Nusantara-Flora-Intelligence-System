import 'dart:convert';

/// Ringkasan flora dari RPC `codex_search`.
class FloraSummary {
  final String id;
  final String scientificName;
  final String commonName;
  final List<String> localNames;
  final String family;
  final List<String> kingdoms;
  final bool toxic;
  final bool verified;
  final String conservation;
  final bool endemic;
  final bool protectedId;
  final String? claimAllowed;
  final String? interactionSummary;
  final List<String> partsUsed;

  const FloraSummary({
    required this.id,
    required this.scientificName,
    required this.commonName,
    required this.localNames,
    required this.family,
    required this.kingdoms,
    required this.toxic,
    required this.verified,
    required this.conservation,
    required this.endemic,
    required this.protectedId,
    this.claimAllowed,
    this.interactionSummary,
    required this.partsUsed,
  });

  factory FloraSummary.fromJson(Map<String, dynamic> j) => FloraSummary(
        id: j['id'] as String,
        scientificName: j['scientific_name'] as String,
        commonName: j['common_name'] as String,
        localNames: _strList(j['local_names']),
        family: j['family'] as String,
        kingdoms: _strList(j['kingdoms']),
        toxic: j['toxic'] == true,
        verified: j['verified'] == true,
        conservation: (j['conservation'] ?? 'NE') as String,
        endemic: j['endemic'] == true,
        protectedId: j['protected_id'] == true,
        claimAllowed: j['claim_allowed'] as String?,
        interactionSummary: j['interaction_summary'] as String?,
        partsUsed: _strList(j['parts_used']),
      );
}

/// Detail flora dari RPC `codex_detail`.
class FloraDetail {
  final Map<String, dynamic> flora;
  final List<Citation> citations;
  final List<Map<String, dynamic>> certificates;
  final int peerReviewCount;
  final String disclaimer;

  const FloraDetail({
    required this.flora,
    required this.citations,
    required this.certificates,
    required this.peerReviewCount,
    required this.disclaimer,
  });

  factory FloraDetail.fromJson(Map<String, dynamic> j) {
    final rawFlora = (j['flora'] ?? <String, dynamic>{}) as Map<String, dynamic>;
    final cites = ((j['citations'] ?? []) as List)
        .map((e) => Citation.fromJson(e as Map<String, dynamic>))
        .toList();
    return FloraDetail(
      flora: rawFlora,
      citations: cites,
      certificates: ((j['certificates'] ?? []) as List)
          .map((e) => e as Map<String, dynamic>)
          .toList(),
      peerReviewCount: (j['peer_review_count'] ?? 0) as int,
      disclaimer: (j['disclaimer'] ?? '') as String,
    );
  }

  String get commonName => (flora['common_name'] ?? '') as String;
  String get scientificName => (flora['scientific_name'] ?? '') as String;
  String get family => (flora['family'] ?? '') as String;
  String get claimAllowed => (flora['claim_allowed'] ?? '') as String;
  String get doseNote => (flora['dose_note'] ?? '') as String;
  String get interactionSummary => (flora['interaction_summary'] ?? '') as String;
  bool get toxic => flora['toxic'] == true;
  bool get verified => flora['verified'] == true;
  List<String> get kingdoms => _strList(flora['kingdoms']);
  List<String> get localNames => _strList(flora['local_names']);
  List<String> get partsUsed => _strList(flora['parts_used']);
  List<String> get preparations => _strList(flora['preparations']);
  List<String> get contraindications => _strList(flora['contraindications']);
}

/// Satu sitasi Codex.
class Citation {
  final String id;
  final String kind;
  final String title;
  final String? author;
  final int? year;
  final String? publisher;
  final String? doi;
  final int evidenceTier;
  final String? claim;

  const Citation({
    required this.id,
    required this.kind,
    required this.title,
    this.author,
    this.year,
    this.publisher,
    this.doi,
    required this.evidenceTier,
    this.claim,
  });

  factory Citation.fromJson(Map<String, dynamic> j) => Citation(
        id: (j['id'] ?? '') as String,
        kind: (j['kind'] ?? '') as String,
        title: (j['title'] ?? '') as String,
        author: j['author'] as String?,
        year: j['year'] as int?,
        publisher: j['publisher'] as String?,
        doi: j['doi'] as String?,
        evidenceTier: (j['evidence_tier'] ?? 5) as int,
        claim: j['claim'] as String?,
      );

  String get tierLabel => switch (evidenceTier) {
        1 => 'T1 · regulasi/klinis',
        2 => 'T2 · review',
        3 => 'T3 · preklinik',
        4 => 'T4 · etnobotani',
        _ => 'T5 · naskah',
      };
}

/// Hasil cek interaksi dari RPC `codex_interaction`.
class InteractionResult {
  final String level; // HIJAU, KUNING, MERAH, TIDAK_DIKETAHUI
  final String drug;
  final String drugClass;
  final List<String> findings;
  final List<Map<String, dynamic>> sources;
  final String disclaimer;

  const InteractionResult({
    required this.level,
    required this.drug,
    required this.drugClass,
    required this.findings,
    required this.sources,
    required this.disclaimer,
  });

  factory InteractionResult.fromJson(Map<String, dynamic> j) => InteractionResult(
        level: (j['level'] ?? 'TIDAK_DIKETAHUI') as String,
        drug: (j['drug'] ?? '') as String,
        drugClass: (j['drug_class'] ?? '') as String,
        findings: _strList(j['findings']),
        sources: ((j['sources'] ?? []) as List)
            .map((e) => e as Map<String, dynamic>)
            .toList(),
        disclaimer: (j['disclaimer'] ?? '') as String,
      );

  bool get isDanger => level == 'MERAH';
  bool get isCaution => level == 'KUNING';
}

/// Ringkasan dashboard dari RPC `codex_stats`.
class CodexStats {
  final int flora;
  final int verified;
  final int toxic;
  final int protectedFlora;
  final int manuscripts;
  final int citations;
  final int recipes;
  final int certificates;
  final int peerReviews;

  const CodexStats({
    required this.flora,
    required this.verified,
    required this.toxic,
    required this.protectedFlora,
    required this.manuscripts,
    required this.citations,
    required this.recipes,
    required this.certificates,
    required this.peerReviews,
  });

  factory CodexStats.fromJson(Map<String, dynamic> j) => CodexStats(
        flora: (j['flora'] ?? 0) as int,
        verified: (j['flora_verified'] ?? 0) as int,
        toxic: (j['flora_toxic'] ?? 0) as int,
        protectedFlora: (j['flora_protected'] ?? 0) as int,
        manuscripts: (j['manuscripts'] ?? 0) as int,
        citations: (j['citations'] ?? 0) as int,
        recipes: (j['recipes'] ?? 0) as int,
        certificates: (j['certificates_issued'] ?? 0) as int,
        peerReviews: (j['peer_reviews'] ?? 0) as int,
      );
}

/// Satu laporan agen dari edge function `ai-scan`.
class AgentReport {
  final String agent;
  final String status; // ok, warn, block
  final String note;

  const AgentReport({required this.agent, required this.status, required this.note});

  factory AgentReport.fromJson(Map<String, dynamic> j) => AgentReport(
        agent: (j['agent'] ?? '') as String,
        status: (j['status'] ?? 'ok') as String,
        note: (j['note'] ?? '') as String,
      );
}

class ScanResult {
  final String mode; // vision, demo
  final double confidence;
  final bool needsManualConfirmation;
  final String verdict; // HIJAU, KUNING, MERAH, BLOKIR
  final bool blocked;
  final String? claimAllowed;
  final String claimNote;
  final List<AgentReport> agents;
  final InteractionResult? interaction;
  final List<Citation> citations;
  final String? runId;
  final String? message;
  final String disclaimer;

  const ScanResult({
    required this.mode,
    required this.confidence,
    required this.needsManualConfirmation,
    required this.verdict,
    required this.blocked,
    this.claimAllowed,
    required this.claimNote,
    required this.agents,
    this.interaction,
    required this.citations,
    this.runId,
    this.message,
    required this.disclaimer,
  });

  factory ScanResult.fromJson(Map<String, dynamic> j) {
    final species = (j['species'] ?? <String, dynamic>{}) as Map<String, dynamic>;
    return ScanResult(
      mode: (j['mode'] ?? 'demo') as String,
      confidence: ((j['confidence'] ?? 0) as num).toDouble(),
      needsManualConfirmation: j['needs_manual_confirmation'] == true,
      verdict: (j['verdict'] ?? 'BLOKIR') as String,
      blocked: j['blocked'] == true,
      claimAllowed: j['claim_allowed'] as String?,
      claimNote: (j['claim_note'] ?? species['claim_allowed'] ?? '') as String,
      agents: ((j['agents'] ?? []) as List)
          .map((e) => AgentReport.fromJson(e as Map<String, dynamic>))
          .toList(),
      interaction: j['interaction'] == null
          ? null
          : InteractionResult.fromJson(j['interaction'] as Map<String, dynamic>),
      citations: ((j['citations'] ?? []) as List)
          .map((e) => Citation.fromJson(e as Map<String, dynamic>))
          .toList(),
      runId: j['run_id'] as String?,
      message: j['message'] as String?,
      disclaimer: (j['disclaimer'] ?? '') as String,
    );
  }
}

List<String> _strList(dynamic value) {
  if (value is List) return value.map((e) => e.toString()).toList();
  if (value is String && value.isNotEmpty) {
    try {
      final decoded = jsonDecode(value);
      if (decoded is List) return decoded.map((e) => e.toString()).toList();
    } catch (_) {}
    return [value];
  }
  return const [];
}
