/// Minimal models mirroring the web API's `ScanResult` contract.

class SpeciesSummary {
  const SpeciesSummary({
    required this.id,
    required this.commonName,
    required this.scientificName,
    required this.family,
    required this.claimAllowed,
    required this.isToxic,
  });

  final String id;
  final String commonName;
  final String scientificName;
  final String family;
  final String claimAllowed;
  final bool isToxic;

  factory SpeciesSummary.fromJson(Map<String, dynamic> j) {
    final toxicity = j['toxicity'] as Map<String, dynamic>? ?? const {};
    return SpeciesSummary(
      id: j['id'] as String,
      commonName: j['commonName'] as String,
      scientificName: j['scientificName'] as String,
      family: j['family'] as String? ?? '',
      claimAllowed: j['claimAllowed'] as String? ?? '',
      isToxic: toxicity['isToxic'] == true,
    );
  }
}

class AgentResult {
  const AgentResult({
    required this.name,
    required this.role,
    required this.status,
    required this.summary,
  });

  final String name;
  final String role;
  final String status; // ok | warn | block
  final String summary;

  factory AgentResult.fromJson(Map<String, dynamic> j) => AgentResult(
        name: j['name'] as String,
        role: j['role'] as String? ?? '',
        status: j['status'] as String? ?? 'ok',
        summary: j['summary'] as String? ?? '',
      );
}

class ScanResult {
  const ScanResult({
    required this.species,
    required this.confidence,
    required this.mode,
    required this.agents,
    required this.triageLevel,
    required this.triageHeadline,
    required this.disclaimer,
  });

  final SpeciesSummary species;
  final double confidence;
  final String mode;
  final List<AgentResult> agents;
  final String triageLevel;
  final String triageHeadline;
  final String disclaimer;

  factory ScanResult.fromJson(Map<String, dynamic> j) {
    final triage = j['interactionTriage'] as Map<String, dynamic>? ?? const {};
    return ScanResult(
      species: SpeciesSummary.fromJson(j['species'] as Map<String, dynamic>),
      confidence: (j['confidence'] as num?)?.toDouble() ?? 0,
      mode: j['mode'] as String? ?? 'vision',
      agents: (j['agents'] as List<dynamic>? ?? const [])
          .map((e) => AgentResult.fromJson(e as Map<String, dynamic>))
          .toList(growable: false),
      triageLevel: triage['level'] as String? ?? 'TIDAK_DIKETAHUI',
      triageHeadline: triage['headline'] as String? ?? '',
      disclaimer: j['disclaimer'] as String? ?? '',
    );
  }

  bool get blocked => agents.any((a) => a.status == 'block');
}
