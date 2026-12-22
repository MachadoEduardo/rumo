const day = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "medium",
  timeZone: "America/Sao_Paulo",
});

export function formatDay(date: string): string {
  return day.format(new Date(date));
}
