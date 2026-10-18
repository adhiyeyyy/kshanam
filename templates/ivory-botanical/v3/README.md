# Ivory Botanical v3

## Reference soundtrack

The public demo uses `public/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3`, sourced from the user-supplied `zareqia.com.zip` (`zareqia.com/__l5e/assets-v1/40ff04bb-0b74-4971-bfc8-0dd5cb1d0835/track1.mp3`). The original file has a malformed ID3 size. Its first 118 metadata bytes are removed; all 3,714 MPEG audio frames are retained byte-for-byte, without transcoding. Original SHA-256: `3ccd950625b4278992809e597575cb1fd3ec27629199c4825d9a0e61959e3e0d` (3,104,718 bytes). The normalized MP3 is accepted by the existing strict media validator and can be uploaded through Photos & audio for a saved invitation. Only this exact static audio URL is accepted by the public render contract; arbitrary static/remote audio URLs remain rejected. Saved invitations continue to use their enabled uploaded soundtrack.

## Catalog and canvas refinement

Only v3 is offered for new invitations. Legacy v1/v2 exact pins and immutable publications remain supported. The public demo has no marketing layout or collection toolbar. Opening, Skip, reduced motion, and animation fallback align to the start of the invitation. Architectural frames replace the repeated leaf artwork throughout v3. Run `verify.refinement.mjs` with `KSHANAM_PLAYWRIGHT_MODULE` pointing to an installed Playwright module to check the fullscreen demo and music behavior without a database.

The controlled media route resolves authorization and exact version metadata first. Only the bundled track’s exact checksum, byte length, and MIME can redirect to its content-addressed static asset. That avoids buffering a complete remote MP3 before playback; other uploaded audio retains the existing delivery path. Redirects are never cached, so draft access is checked on every request.
