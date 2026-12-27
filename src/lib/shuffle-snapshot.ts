export type AttemptSection = "reading" | "listening";

export type ShufflableOption = {
  position: number;
};

export type ShufflableQuestion = {
  position: number;
  section: AttemptSection;
  options: ShufflableOption[];
};

function shuffleCopy<T>(items: readonly T[], random: () => number) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    const current = next[index]!;
    next[index] = next[swap]!;
    next[swap] = current;
  }
  return next;
}

/**
 * Freeze question order when an attempt starts.
 * Reading stays in positions 1–N. Listening follows, so a 40-question exam is 1–20 reading and 21–40 listening.
 * Shuffle never moves a question across sections. Option order is shuffled separately and keeps the correct flag on the option.
 */
export function arrangeAttemptSnapshot<T extends ShufflableQuestion>(
  snapshot: readonly T[],
  input: {
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    random?: () => number;
  },
): T[] {
  const random = input.random ?? Math.random;
  const reading = snapshot
    .filter((question) => question.section === "reading")
    .sort((a, b) => a.position - b.position);
  const listening = snapshot
    .filter((question) => question.section === "listening")
    .sort((a, b) => a.position - b.position);
  const ordered = [
    ...(input.shuffleQuestions ? shuffleCopy(reading, random) : reading),
    ...(input.shuffleQuestions ? shuffleCopy(listening, random) : listening),
  ];

  return ordered.map((question, index) => {
    const options = input.shuffleOptions
      ? shuffleCopy(question.options, random)
      : [...question.options].sort((a, b) => a.position - b.position);
    return {
      ...question,
      position: index + 1,
      options: options.map((option, optionIndex) => ({ ...option, position: optionIndex + 1 })),
    };
  });
}
