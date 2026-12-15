import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/shared/lib/api-client";

import { fileProblem, fileTypeLabel, formatFileSize, needsAnotherFile } from "./upload-file";

const MB = 1024 * 1024;
const NBSP = "\u00a0";

describe("fileProblem", () => {
  it("accepts PDF and DOCX up to 5 MB, whatever the case of the extension", () => {
    expect(fileProblem({ name: "curriculo.pdf", size: 5 * MB })).toBeNull();
    expect(fileProblem({ name: "Curriculo.DOCX", size: 1000 })).toBeNull();
  });

  it("refuses other types, including the old .doc", () => {
    expect(fileProblem({ name: "foto.jpg", size: 10 })).toBe("Envie o currículo em PDF ou DOCX.");
    expect(fileProblem({ name: "curriculo.doc", size: 10 })).not.toBeNull();
    expect(fileTypeLabel({ name: "pdf", size: 10 })).toBeNull();
  });

  it("refuses files over 5 MB", () => {
    expect(fileProblem({ name: "curriculo.pdf", size: 5 * MB + 1 })).toContain("passa de 5 MB");
  });
});

describe("formatFileSize", () => {
  it("uses the unit a person would", () => {
    expect(formatFileSize(0)).toBe(`1${NBSP}KB`);
    expect(formatFileSize(248 * 1024)).toBe(`248${NBSP}KB`);
    expect(formatFileSize(1.25 * MB)).toBe(`1,3${NBSP}MB`);
  });
});

describe("needsAnotherFile", () => {
  it("separates problems of the file from problems of the moment", () => {
    expect(needsAnotherFile(new ApiError(422, "too_many_pages", ""))).toBe(true);
    expect(needsAnotherFile(new ApiError(503, "storage_unavailable", ""))).toBe(false);
    expect(needsAnotherFile(new NetworkError())).toBe(false);
  });
});
