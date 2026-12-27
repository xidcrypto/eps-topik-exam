export type QuestionSnapshot = {
  categoryId: string;
  prompt: string;
  passage: string | null;
  explanation: string | null;
  imageId: string | null;
  audioId: string | null;
  status: "draft" | "published";
  options: Array<{
    position: number;
    text: string | null;
    imageId: string | null;
    isCorrect: boolean;
  }>;
};

/** Stable key so MySQL JSON key order does not look like a new revision. */
export function questionSnapshotKey(snapshot: QuestionSnapshot) {
  return JSON.stringify({
    categoryId: snapshot.categoryId,
    prompt: snapshot.prompt,
    passage: snapshot.passage,
    explanation: snapshot.explanation,
    imageId: snapshot.imageId,
    audioId: snapshot.audioId,
    status: snapshot.status,
    options: [...snapshot.options]
      .sort((a, b) => a.position - b.position)
      .map((option) => ({
        position: option.position,
        text: option.text,
        imageId: option.imageId,
        isCorrect: option.isCorrect,
      })),
  });
}

export function questionSnapshotsEqual(left: QuestionSnapshot, right: QuestionSnapshot) {
  return questionSnapshotKey(left) === questionSnapshotKey(right);
}
