class Species {
  final String id;
  final String scientificName;
  final String family;
  final String? genus;
  final String lifeForm;
  final String verificationStatus;

  Species({required this.id, required this.scientificName, required this.family,
    this.genus, required this.lifeForm, required this.verificationStatus});

  factory Species.fromJson(Map<String, dynamic> json) => Species(
    id: json['species_id'],
    scientificName: json['scientific_name'],
    family: json['family'],
    genus: json['genus'],
    lifeForm: json['life_form'] ?? 'Herba',
    verificationStatus: json['verification_status'] ?? 'draft',
  );
}

class InteractionResult {
  final String level; // MERAH, KUNING, HIJAU
  final String message;
  InteractionResult(this.level, this.message);
}
