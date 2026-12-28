/** The names beside the stack, from the bottom sheet to the top. `from` is the lowest score in the level */
export const LEVELS = [
  { from: 0, name: "Beginner" },
  { from: 25, name: "Getting there" },
  { from: 50, name: "Good match" },
  { from: 75, name: "Strong match" },
  { from: 90, name: "Top of the pile" },
];

export const levelOf = (score: number) => LEVELS.filter(({ from }) => score >= from).length - 1;

/** The middle of a level, where its name is placed */
export const middleOf = (level: number) => (LEVELS[level].from + (LEVELS[level + 1]?.from ?? 100)) / 2;
