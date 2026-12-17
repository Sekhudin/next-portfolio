export class ContentValidationError extends Error {
  readonly filePath: string;
  readonly issues: readonly string[];

  constructor(filePath: string, issues: readonly string[]) {
    const details = issues.length > 0 ? `: ${issues.join("; ")}` : "";
    super(`Invalid content in "${filePath}"${details}`);
    this.name = "ContentValidationError";
    this.filePath = filePath;
    this.issues = issues;
  }
}

export class ContentNotFoundError extends Error {
  readonly collection: string;
  readonly identifier: string;
  readonly locale?: string;

  constructor(collection: string, identifier: string, locale?: string) {
    const localeSuffix = locale ? ` (locale: "${locale}")` : "";
    super(`Content not found in "${collection}" for "${identifier}"${localeSuffix}`);
    this.name = "ContentNotFoundError";
    this.collection = collection;
    this.identifier = identifier;
    this.locale = locale;
  }
}
