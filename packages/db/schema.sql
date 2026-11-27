-- EchoGrove core schema
-- Database: PostgreSQL 14+

CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    email           TEXT NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    display_name    TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tracks uploaded by artists. Status controls whether the track can be traded.
CREATE TABLE tracks (
    id                  BIGSERIAL PRIMARY KEY,
    uploader_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    title               TEXT NOT NULL,
    artist_name         TEXT NOT NULL,
    isrc                TEXT,                          -- optional, professional music ID
    license_scope       TEXT NOT NULL DEFAULT 'collectible',
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','active','delisted','frozen')),
    master_path         TEXT NOT NULL,                 -- high-fidelity WAV/FLAC
    preview_path        TEXT,                          -- streaming MP3/AAC
    supply              INTEGER NOT NULL CHECK (supply > 0),
    primary_price_cents INTEGER NOT NULL CHECK (primary_price_cents >= 0),
    artist_royalty_bps  INTEGER NOT NULL DEFAULT 1000  -- 10% in basis points (10000 = 100%)
                        CHECK (artist_royalty_bps BETWEEN 0 AND 10000),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Compliance: every upload is accompanied by a logged rights attestation.
CREATE TABLE rights_attestations (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    track_id        BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    terms_version   TEXT NOT NULL,                     -- e.g. 'v1-2026-11'
    agreed_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    ip_address      INET
);

-- One row per tradeable copy. Supply in tracks must equal count of copies.
CREATE TABLE copies (
    id          BIGSERIAL PRIMARY KEY,
    track_id    BIGINT NOT NULL REFERENCES tracks(id) ON DELETE RESTRICT,
    owner_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_copies_track ON copies(track_id);
CREATE INDEX idx_copies_owner ON copies(owner_id);

-- Fixed-price resale listings. One active listing per copy at a time.
CREATE TABLE listings (
    id          BIGSERIAL PRIMARY KEY,
    copy_id     BIGINT NOT NULL REFERENCES copies(id) ON DELETE CASCADE,
    seller_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    price_cents INTEGER NOT NULL CHECK (price_cents > 0),
    status      TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('active','sold','cancelled','frozen')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_active_listing_per_copy
    ON listings(copy_id) WHERE status = 'active';

-- Immutable ledger of every ownership change and the money split.
CREATE TABLE transfers (
    id                  BIGSERIAL PRIMARY KEY,
    copy_id             BIGINT NOT NULL REFERENCES copies(id) ON DELETE RESTRICT,
    from_user_id        BIGINT REFERENCES users(id),    -- NULL for primary sale
    to_user_id          BIGINT NOT NULL REFERENCES users(id),
    price_cents         INTEGER NOT NULL,
    platform_fee_cents  INTEGER NOT NULL,
    artist_royalty_cents INTEGER NOT NULL,
    kind                TEXT NOT NULL CHECK (kind IN ('primary','secondary')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_transfers_copy ON transfers(copy_id);

-- User-filed takedown / rights claims. Delisting freezes trading on the track.
CREATE TABLE claims (
    id          BIGSERIAL PRIMARY KEY,
    track_id    BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
    reporter_id BIGINT REFERENCES users(id),
    reason      TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','reviewing','resolved','dismissed')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Wallet balance per user (integer cents).
CREATE TABLE wallets (
    user_id       BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    balance_cents INTEGER NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);