import { it, expect } from "vitest";
import { checkLaw } from "@core/check-law";
it("probe", () => { expect(checkLaw("carriers")).toBeUndefined(); });
