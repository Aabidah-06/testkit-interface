import { describe, it, expect } from "vitest";
import {
  applyCoverageFormatRecommendation,
  buildCoverageHtmlVariants,
  lookupCoverageTroubleshooting,
  parseWorkspaceMembers,
  populateProjectPathFromMembers,
  recommendCoverageFormat,
  type CommandOptions,
} from "./testkit";

const base: CommandOptions = {
  command: "coverage",
  path: "./contracts/my contract",
  format: "text",
  open: false,
  fn: "",
  ramp: "",
  strict: false,
};

describe("Coverage guidance (#453, #454, #455, #456)", () => {
  describe("#453: format decision guide", () => {
    it("recommends a format per consumer and only applies it when confirmed", () => {
      expect(recommendCoverageFormat("browser").format).toBe("html");
      expect(recommendCoverageFormat("terminal").format).toBe("text");
      expect(recommendCoverageFormat("tool").format).toBe("lcov");
      const rec = recommendCoverageFormat("browser");
      expect(applyCoverageFormatRecommendation(base, rec, false).format).toBe("text");
      expect(applyCoverageFormatRecommendation(base, rec, true).format).toBe("html");
    });
  });

  describe("#455: HTML command variants", () => {
    it("returns with and without --open, each independently copyable", () => {
      const variants = buildCoverageHtmlVariants(base);
      expect(variants.withoutOpen).toBe('soroban-testkit coverage "./contracts/my contract" --format html');
      expect(variants.withOpen).toBe('soroban-testkit coverage "./contracts/my contract" --format html --open');
    });
  });

  describe("#454: workspace member picker", () => {
    it("parses a Cargo.toml members snippet and plain lines", () => {
      const pasted = 'members = [\n  "contracts/escrow",\n  "contracts/my contract",\n]\n';
      expect(parseWorkspaceMembers(pasted)).toEqual(["contracts/escrow", "contracts/my contract"]);
      expect(parseWorkspaceMembers("contracts/token\n")).toEqual(["contracts/token"]);
    });

    it("populates the selected project path from pasted members", () => {
      const next = populateProjectPathFromMembers(base, '"contracts/my contract"', 0);
      expect(next.path).toBe("contracts/my contract");
      expect(populateProjectPathFromMembers(base, "", 0)).toBe(base);
    });
  });

  describe("#456: troubleshooting lookup", () => {
    it("maps missing-project and missing-tool symptoms to distinct checks", () => {
      const project = lookupCoverageTroubleshooting("error: could not find Cargo.toml in path");
      const tool = lookupCoverageTroubleshooting("error: no such command: `llvm-cov`");
      expect(project.map((e) => e.id)).toEqual(["missing-project"]);
      expect(tool.map((e) => e.id)).toEqual(["missing-tool"]);
      expect(lookupCoverageTroubleshooting("   ")).toEqual([]);
    });
  });
});
