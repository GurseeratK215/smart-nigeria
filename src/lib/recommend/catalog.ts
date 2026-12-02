export type Level = "Beginner" | "Intermediate" | "Advanced";

export interface CatalogCourse {
  id: string;
  title: string;
  level: Level;
  tags: string[];
}

/** Starter catalog. Tags use the same vocabulary as INTEREST_KEYWORDS. */
export const CATALOG: CatalogCourse[] = [
  { id: "py-101", title: "Python from Zero", level: "Beginner", tags: ["programming", "python"] },
  { id: "py-201", title: "Python for Data Analysis", level: "Intermediate", tags: ["programming", "python", "data"] },
  { id: "web-101", title: "Build Your First Website", level: "Beginner", tags: ["programming", "web"] },
  { id: "web-201", title: "JavaScript Apps That Work Offline", level: "Intermediate", tags: ["programming", "web"] },
  { id: "web-301", title: "Fast Web Apps on Slow Networks", level: "Advanced", tags: ["programming", "web", "systems"] },
  { id: "ds-101", title: "Spreadsheets and Data Basics", level: "Beginner", tags: ["data"] },
  { id: "ds-201", title: "Statistics with Real Datasets", level: "Intermediate", tags: ["data", "math"] },
  { id: "ai-101", title: "What AI Can and Cannot Do", level: "Beginner", tags: ["ai"] },
  { id: "ai-201", title: "Machine Learning Foundations", level: "Intermediate", tags: ["ai", "data", "math"] },
  { id: "ai-301", title: "Neural Networks in Practice", level: "Advanced", tags: ["ai", "math", "programming"] },
  { id: "rb-101", title: "Robotics and Sensors", level: "Beginner", tags: ["robotics", "electronics"] },
  { id: "rb-201", title: "Microcontroller Projects", level: "Intermediate", tags: ["robotics", "electronics", "programming"] },
  { id: "sys-201", title: "How Computers and Networks Work", level: "Intermediate", tags: ["systems"] },
  { id: "sys-301", title: "Operating Systems Essentials", level: "Advanced", tags: ["systems", "programming"] },
  { id: "math-101", title: "Algebra Refresher", level: "Beginner", tags: ["math"] },
  { id: "math-201", title: "Calculus for Science Students", level: "Intermediate", tags: ["math", "science"] },
  { id: "math-301", title: "Linear Algebra for Machine Learning", level: "Advanced", tags: ["math", "ai"] },
  { id: "sci-101", title: "Physics in Everyday Life", level: "Beginner", tags: ["science"] },
  { id: "sci-201", title: "Renewable Energy and Solar Power", level: "Intermediate", tags: ["science", "electronics"] },
  { id: "ag-101", title: "Modern Farming Techniques", level: "Beginner", tags: ["agriculture"] },
  { id: "ag-201", title: "Data-Driven Agriculture", level: "Intermediate", tags: ["agriculture", "data"] },
  { id: "bz-101", title: "Starting a Small Business", level: "Beginner", tags: ["business"] },
  { id: "bz-201", title: "Digital Marketing on a Budget", level: "Intermediate", tags: ["business", "web"] },
  { id: "hl-101", title: "Public Health Basics", level: "Beginner", tags: ["health", "science"] },
  { id: "hl-201", title: "Health Data and Epidemiology", level: "Intermediate", tags: ["health", "data"] },
];
