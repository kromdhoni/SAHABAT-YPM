# Backend hardening checklist

This starter intentionally denies direct browser access to Firestore and Storage.
Before production:
- Add App Check enforcement in Firebase Console and validate tokens in all public routes.
- Add schema validation library and strict allowlists for every field.
- Add upload endpoint with file signature validation, malware scanning, image EXIF stripping,
  private object paths, short-lived signed URLs, and audit events.
- Add pagination, per-role case assignment filtering, and full detail endpoints.
- Add robust abuse controls (global and per-token quotas, abuse review, TTL cleanup).
- Review proxy/IP handling; do not assume `req.ip` is reliable behind every hosting layer.
- Ensure access-code failure counter is transactionally incremented and has independent
  distributed rate limiting. Consider lockout/rotation workflow and HMAC pepper rotation.
- Add CSRF strategy if cookie sessions are used. Current admin sample uses Firebase ID token.
- Enforce MFA for privileged users in Firebase Authentication and verify MFA policy operationally.
- Add audit-log integrity/retention controls; Firestore collection alone is not immutable.
- Use least-privilege IAM service accounts; separate deployer, runtime, and auditor.
- Configure Cloud Logging exclusions/redaction and review Google/Firebase provider logs.
- Implement retention/deletion, backup, restore drills, and incident response.
- Configure WhatsApp provider adapter to the exact official API schema and approved templates.
- Add security tests, dependency scanning, secret scanning, and penetration testing.
