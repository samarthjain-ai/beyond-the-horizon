export interface HangingCharacterConfig {
  ropeLength: number;
  maxPullDistance: number;
  maxSwingDistance: number;
  maxUpwardTravel: number;
  springStiffness: number;
  springDamping: number;
  gazeSensitivity: number;
  eyeLimitX: number;
  eyeLimitY: number;
  idleSway: number;
  activationThreshold: number;
  animationDuration: number;
  characterScale: number;
  anchorX: string;
  anchorY: string;
}

export const DEFAULT_HANGING_CHARACTER_CONFIG: HangingCharacterConfig = {
  ropeLength: 190,
  maxPullDistance: 148,
  // Limit horizontal drag so the rope stays visibly taut and the character
  // cannot fly to the corners of the screen. ≈30% of a 1440-px screen.
  maxSwingDistance: 420,
  maxUpwardTravel: 36,
  springStiffness: 420,
  springDamping: 32,
  gazeSensitivity: 0.7,
  eyeLimitX: 7,
  eyeLimitY: 5,
  idleSway: 4,
  activationThreshold: 78,
  animationDuration: 680,
  characterScale: 1,
  anchorX: "63%",
  anchorY: "0px",
};
