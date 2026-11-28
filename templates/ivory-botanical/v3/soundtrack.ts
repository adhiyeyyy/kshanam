// Content-addressed template asset; uploaded tracks match only by exact bytes and checksum.
export const referenceSoundtrack = {
  url: "/templates/ivory-botanical/v3/reference-song-16604c7d9eb7.mp3",
  checksum: "16604c7d9eb76a77ed71e185e1a2da5eee50247ded6e0175ffbaf24caca4373c",
  bytes: 3104600,
} as const;

export const royalSoundtrack = {
  url: "/templates/ivory-botanical/v3/reference-song-e5e1585a59c0.mp3",
  checksum: "e5e1585a59c03f3f67d32f90135eab2f4b1302de4c878cf03079eb385521b7ee",
  bytes: 3195715,
} as const;

export const bundledSoundtracks = [referenceSoundtrack, royalSoundtrack] as const;
