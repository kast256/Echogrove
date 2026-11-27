# EchoGrove Architecture

## Overview

EchoGrove is a music hosting and trading platform with three core flows:
upload, primary sale, and secondary resale. Every flow is backed by the
tables in packages/db/schema.sql. This document describes how they fit
together and what invariants the API layer must enforce.

## Core invariants

1. **One copy, one owner.** A row in copies has exactly one owner_id
   at any time. Ownership changes are recorded in 	ransfers and applied
   to copies.owner_id in the same transaction.
2. **Fixed supply.** 	racks.supply is set at upload time. The count of
   copies for a track must equal 	racks.supply. This is enforced in
   application code at mint time and should be checked by a periodic
   integrity job.
3. **One active listing per copy.** Enforced by the partial unique index
   one_active_listing_per_copy. A copy cannot be listed twice.
4. **Money is integer cents.** All prices, fees, and royalties are stored
   as integer cents. No floats anywhere in the money path.
5. **Royalties are basis points.** rtist_royalty_bps = 1000 means 10%.
   10000 means 100%. Splits are computed at trade time and recorded in
   	ransfers so historical records are stable even if rates change.

## Flow 1: Upload

1. Authenticated user POSTs a track with master file, metadata, and an
   explicit rights attestation.
2. Server validates the file, stores the master, generates a preview,
   and inserts:
   - a 	racks row with status = 'pending'
   - a ights_attestations row with 	erms_version, greed_at, ip_address
3. A moderator (initially, you) reviews and flips status to 'active'.
4. On activation, the artist sets supply and primary_price_cents, and
   the system mints supply rows into copies, all owned by the artist.

## Flow 2: Primary sale

1. A buyer POSTs a purchase for a track with status = 'active' and at
   least one unowned-by-buyer copy available.
2. In a single transaction:
   - select one copy owned by the artist that has no active listing
   - create a 	ransfers row with rom_user_id = NULL, kind = 'primary',
     price_cents = primary_price_cents, split into platform fee and
     artist royalty
   - update copies.owner_id to the buyer
3. The buyer now owns the copy and can hold or resell it.

## Flow 3: Secondary resale

1. A holder creates a listings row for a copy they own, with a price.
   The partial unique index prevents double-listing.
2. Another user POSTs a purchase against that listing. In a single
   transaction:
   - mark the listing status = 'sold'
   - create a 	ransfers row with rom_user_id = seller, kind = 'secondary',
     price_cents = listing.price_cents, split into platform fee and artist
     royalty (paid to 	racks.uploader_id)
   - update copies.owner_id to the buyer
3. The buyer now owns the copy.

## Flow 4: Claims and freeze

1. Any user can POST a claims row for a track they believe infringes.
2. A moderator reviews. If the claim has merit, set 	racks.status = 'frozen'
   and set all active listings for that track to status = 'frozen'.
   No trades can occur while frozen.
3. If resolved in the uploader's favor, revert to 'active'. If not,
   set 	racks.status = 'delisted' permanently.

## What is deliberately out of scope for v1

- Order books / matching engines (fixed-price listings only).
- Blockchain / on-chain tokens (database ownership is the source of truth).
- Fractional royalty shares (securities-law risk; not in v1).
- Custom per-artist license text (one standard collectible license).
