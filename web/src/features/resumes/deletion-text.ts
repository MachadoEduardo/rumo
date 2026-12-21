export function deletionText(matchCount: number): string {
  if (matchCount === 0) {
    return "O arquivo e os dados deste currículo serão apagados. Não dá para desfazer.";
  }
  const matches =
    matchCount === 1 ? "a análise feita com ele" : `as ${matchCount} análises feitas com ele`;
  return `O arquivo, os dados deste currículo e ${matches} serão apagados. Não dá para desfazer.`;
}
