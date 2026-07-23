export class DomainInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainInputError";
  }
}
