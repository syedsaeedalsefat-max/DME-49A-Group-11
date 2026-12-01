// EDIT THIS FILE ONLY TO UPDATE TEAM DETAILS.

export interface TeamMember {
  readonly role: string;
  readonly name: string;
  readonly id: string;
  readonly duty: string;
}

export const TEAM = {
  course: "DME49A — Diploma in Marine Engineering",
  group: "Group 11",
  title: "Static Structural Redesign of a Harbour-Service Auxiliary Cooling-Water Pump Support Bracket",
  equipment: "Harbour-Service Auxiliary Cooling-Water Pump Support Bracket",
  loadN: 1000,
  folderName: "DME49A_Group11_AI_Bracket_CaseStudy",
  members: [
    { role: "S1", name: "[S1 FULL NAME]", id: "[S1 MATRIC NO]", duty: "Geometry & Model Development" },
    { role: "S2", name: "[S2 FULL NAME]", id: "[S2 MATRIC NO]", duty: "Simulation & Verification" },
    { role: "S3", name: "[S3 FULL NAME]", id: "[S3 MATRIC NO]", duty: "Animation & Communication" },
  ] as readonly TeamMember[],
} as const;
