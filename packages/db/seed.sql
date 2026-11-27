-- EchoGrove seed data
-- Run AFTER schema.sql. Safe to re-run only on a fresh database.

-- Demo artist (you). Replace the password hash with a real one from your auth layer.
INSERT INTO users (email, password_hash, display_name)
VALUES ('alexandritecamino@gmail.com', 'CHANGE_ME', 'Kast256')
RETURNING id;

-- Demo track. supply=100, primary price = 5.00 (500 cents), 10% artist royalty.
INSERT INTO tracks
    (uploader_id, title, artist_name, isrc, license_scope, status,
     master_path, preview_path, supply, primary_price_cents, artist_royalty_bps)
VALUES
    (1, 'First Light', 'Kast256', NULL, 'collectible', 'active',
     'media/masters/first-light.wav', 'media/previews/first-light.mp3',
     100, 500, 1000);

-- Rights attestation for the upload.
INSERT INTO rights_attestations (user_id, track_id, terms_version)
VALUES (1, 1, 'v1-2026-11');

-- Mint 100 copies, all initially owned by the artist.
INSERT INTO copies (track_id, owner_id)
SELECT 1, 1 FROM generate_series(1, 100);

-- Sanity checks (these should return the expected counts).
-- SELECT count(*) FROM copies WHERE track_id = 1;          -- expect 100
-- SELECT count(*) FROM copies WHERE track_id = 1 AND owner_id = 1; -- expect 100
