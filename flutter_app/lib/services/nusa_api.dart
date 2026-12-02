import 'dart:convert';

import 'package:http/http.dart' as http;

/// Typed client for the NUSAFLORA HTTP API (v1).
///
/// Mirrors `src/lib/client/api.ts` on the web side: every endpoint returns
/// `{ ok, data | error, meta }`, and errors surface as [ApiException].
class NusaApi {
  NusaApi({String? baseUrl, http.Client? client})
      : baseUrl = baseUrl ??
            const String.fromEnvironment(
              'NUSAFLORA_API',
              defaultValue: 'http://10.0.2.2:3000',
            ),
        _client = client ?? http.Client();

  /// API origin. Defaults to the Android emulator loopback address.
  final String baseUrl;
  final http.Client _client;

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    Map<String, dynamic>? body,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    late http.Response res;
    try {
      res = await (method == 'GET'
          ? _client.get(uri, headers: {'Accept': 'application/json'})
          : _client.post(
              uri,
              headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
              },
              body: jsonEncode(body ?? const {}),
            ));
    } catch (_) {
      throw ApiException('NETWORK', 'Tidak dapat terhubung ke server.');
    }

    final decoded = jsonDecode(res.body) as Map<String, dynamic>;
    final ok = decoded['ok'] == true;
    if (!ok || res.statusCode >= 400) {
      final err = decoded['error'] as Map<String, dynamic>?;
      throw ApiException(
        (err?['code'] as String?) ?? 'HTTP_${res.statusCode}',
        (err?['message'] as String?) ?? 'Permintaan gagal.',
      );
    }
    return decoded['data'] as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> health() => _send('GET', '/api/health');

  Future<Map<String, dynamic>> searchSpecies(String query) => _send(
        'GET',
        '/api/species?q=${Uri.encodeQueryComponent(query)}',
      );

  /// Herba-Scan in assisted mode (a species chosen from the shortlist).
  Future<Map<String, dynamic>> scanAssisted({
    required String speciesId,
    List<String> drugs = const [],
  }) =>
      _send('POST', '/api/scan', body: {
        'speciesId': speciesId,
        'drugs': drugs,
      });

  /// Herba-Scan in vision mode (base64 image, never persisted by the server).
  Future<Map<String, dynamic>> scanImage({
    required String imageBase64,
    String mimeType = 'image/jpeg',
    List<String> drugs = const [],
  }) =>
      _send('POST', '/api/scan', body: {
        'imageBase64': imageBase64,
        'mimeType': mimeType,
        'drugs': drugs,
      });

  Future<Map<String, dynamic>> checkInteractions({
    String? speciesId,
    required List<String> drugs,
  }) =>
      _send('POST', '/api/interactions', body: {
        if (speciesId != null) 'speciesId': speciesId,
        'drugs': drugs,
      });

  Future<Map<String, dynamic>> traceBatch(String batchId) =>
      _send('GET', '/api/trace/$batchId');

  void dispose() => _client.close();
}

/// Error carrying the API's machine-readable [code].
class ApiException implements Exception {
  const ApiException(this.code, this.message);

  final String code;
  final String message;

  @override
  String toString() => 'ApiException($code): $message';
}
