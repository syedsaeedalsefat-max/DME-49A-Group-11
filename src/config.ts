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
    { role: "S1", name: "PAVINRAJ A/L PURAVIN DASS", id: "ALAM024132", duty: "Geometry & Model Development" },
    { role: "S2", name: "SUDHISH", id: "ALAM024114", duty: "Simulation & Verification" },
    { role: "S3", name: "THAMUTHAREN A/L ANBALAGAN", id: "ALAM024157", duty: "Animation & Communication" },
  ] as readonly TeamMember[],
} as const;
