import { describe, expect, it } from "vitest";
import { extractInterests, normalizeInterest } from "@/lib/recommend/interest";
import { recommend, targetLevel } from "@/lib/recommend/engine";

describe("extractInterests", () => {
  it("ranks interests by frequency across titles", () => {
    const got = extractInterests(["Introduction to Artificial Intelligence", "Data Science with Python", "Machine Learning with Python"]);
    expect(got.slice(0, 2)).toEqual(["ai", "programming"]);
    expect(got).toContain("data");
  });

  it("matches whole words only", () => {
    expect(extractInterests(["Painting basics"])).toEqual([]);
    expect(normalizeInterest("Robotics")).toEqual(["robotics"]);
  });
});

describe("recommend", () => {
  it("picks level from grade and history", () => {
    expect(targetLevel(50, 5)).toBe("Beginner");
    expect(targetLevel(90, 0)).toBe("Intermediate");
    expect(targetLevel(90, 3)).toBe("Advanced");
  });

  it("follows interests, skips completed courses, and explains itself", () => {
    const { recommendations, interests } = recommend({ grade: 88, completedCourses: ["Python from Zero", "What AI Can and Cannot Do"], limit: 3 });
    expect(interests).toContain("ai");
    expect(recommendations.map((r) => r.title)).not.toContain("Python from Zero");
    expect(recommendations[0].reason).toMatch(/interest/);
    expect(recommendations).toHaveLength(3);
  });

  it("lets an explicit interest lead", () => {
    const { recommendations } = recommend({ grade: 70, completedCourses: [], interest: "farming" });
    expect(recommendations[0].courseId.startsWith("ag-")).toBe(true);
  });

  it("rejects out-of-range grades", () => {
    expect(() => recommend({ grade: 140, completedCourses: [] })).toThrow(RangeError);
  });
});
