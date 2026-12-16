export const MIN_LENGTH = 200;
export const MAX_LENGTH = 15_000;
const COUNTER_FROM = 14_000;

const number = new Intl.NumberFormat("pt-BR");

function lengthOf(text: string): number {
  return text.trim().length;
}

export function isTooLong(text: string): boolean {
  return lengthOf(text) > MAX_LENGTH;
}

/** The same limits and words of the API, so most mistakes do not need a request. */
export function jobDescriptionProblem(text: string): string | null {
  if (lengthOf(text) === 0) return "Cole a descrição da vaga.";
  if (lengthOf(text) < MIN_LENGTH) {
    return "O texto está curto demais. Cole a descrição completa da vaga.";
  }
  if (isTooLong(text)) {
    return "O texto passa de 15 mil caracteres. Cole só a descrição da vaga.";
  }
  return null;
}

export function counterText(text: string): string | null {
  const length = lengthOf(text);
  if (length < COUNTER_FROM) return null;
  return `${number.format(length)} de ${number.format(MAX_LENGTH)} caracteres`;
}
