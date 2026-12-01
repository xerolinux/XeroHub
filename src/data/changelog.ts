export interface Release { date: string; iso: string[] }

// Newest first. Items allow <strong> for emphasis.
export const CHANGELOG: Release[] = [
  {
    date: '2026-12-01',
    iso: [
      'Brand-new <strong>GUI Installer</strong> (Xen).',
      'Better <strong>BTRFS</strong> support with <strong>Grub-BTRFS/Snapper</strong>.',
      'Fixed <strong>Encryption</strong> to be more robust user-choice.',
      'Auto detection for <strong>online</strong> and <strong>offline</strong> installs.',
      'The <strong>XeroLinux toolkit</strong> updated adding/removing stuff.',
      'Everything updated to latest (<strong>KDE/Kernel</strong> etc.).',
    ],
  },
];
