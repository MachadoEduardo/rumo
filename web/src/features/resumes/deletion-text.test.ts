import { describe, expect, it } from "vitest";

import { deletionText } from "./deletion-text";

describe("deletionText", () => {
  it("says how many analyses go away with the resume", () => {
    expect(deletionText(0)).toBe(
      "O arquivo e os dados deste currículo serão apagados. Não dá para desfazer.",
    );
    expect(deletionText(1)).toBe(
      "O arquivo, os dados deste currículo e a análise feita com ele serão apagados. Não dá para desfazer.",
    );
    expect(deletionText(3)).toBe(
      "O arquivo, os dados deste currículo e as 3 análises feitas com ele serão apagados. Não dá para desfazer.",
    );
  });
});
