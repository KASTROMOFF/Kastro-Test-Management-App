import { ReactNode } from "react";

export enum Priority {
  Critical = 'Critical',
  High = 'High',
  Medium = 'Medium',
  Low = 'Low',
}

export enum Status {
  Pass = 'Pass',
  Fail = 'Fail',
  Blocked = 'Blocked',
  NotRun = 'Not Run',
  InProgress = 'In Progress',
}

export enum TestRunStatus {
    NotStarted = 'Not Started',
    InProgress = 'In Progress',
    Completed = 'Completed',
    OnHold = 'On Hold',
    Cancelled = 'Cancelled'
}

export enum DefectStatus {
    Open = 'Open',
    InProgress = 'In Progress',
    Resolved = 'Resolved',
    Closed = 'Closed',
    Reopened = 'Reopened'
}

export enum RequirementStatus {
    Active = 'Active',
    InReview = 'In Review',
    Approved = 'Approved',
    Deprecated = 'Deprecated'
}

export enum TestPlanStatus {
    Draft = 'Draft',
    Active = 'Active',
    Completed = 'Completed',
    Archived = 'Archived'
}

export enum UserRole {
    Admin = 'Admin',
    TestManager = 'Test Manager',
    Tester = 'Tester',
    Developer = 'Developer',
    Viewer = 'Viewer'
}

export enum UserStatus {
    Active = 'Active',
    Inactive = 'Inactive',
    Suspended = 'Suspended'
}


export interface TestCase {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  preconditions: string;
  steps: { step: number; action: string; expectedResult: string }[];
  expectedResults: string;
  assignee: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Section {
  id: string;
  name: string;
  testCases: TestCase[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  sections: Section[];
  createdAt: string;
}

export interface TestRun {
    id: string;
    name: string;
    description: string;
    status: TestRunStatus;
    assignee: string | null;
    projectId: string;
    testCases: {
        id: string;
        status: Status;
    }[];
    createdAt: string;
}

export interface Defect {
    id: string;
    title: string;
    description: string;
    status: DefectStatus;
    severity: Priority;
    priority: Priority;
    assignee: string | null;
    createdAt: string;
}

export interface Requirement {
    id: string;
    title: string;
    description: string;
    status: RequirementStatus;
    priority: Priority;
    createdAt: string;
}

export interface TestPlan {
    id: string;
    name: string;
    description: string;
    status: TestPlanStatus;
    owner: string | null;
    projectId: string;
    testCaseIds: string[];
    createdAt: string;
}

export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    createdAt: string;
    password?: string;
}

export interface AppSettings {
    appName: string;
}

export interface AppState {
  projects: Project[];
  testRuns: TestRun[];
  defects: Defect[];
  requirements: Requirement[];
  testPlans: TestPlan[];
  users: User[];
  settings: AppSettings;
  currentUser: User | null;
};

export type Action =
  | { type: 'LOAD_STATE'; payload: AppState }
  | { type: 'UPDATE_SETTINGS'; payload: AppSettings }
  | { type: 'LOGIN'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'REGISTER_USER'; payload: User }
  | { type: 'ADD_PROJECT'; payload: Project }
  | { type: 'UPDATE_PROJECT'; payload: Project }
  | { type: 'DELETE_PROJECT'; payload: string }
  | { type: 'ADD_SECTION'; payload: { projectId: string; section: Section } }
  | { type: 'UPDATE_SECTION'; payload: { projectId: string; section: Section } }
  | { type: 'DELETE_SECTION'; payload: { projectId: string; sectionId: string } }
  | { type: 'ADD_TEST_CASE'; payload: { projectId: string; sectionId: string; testCase: TestCase } }
  | { type: 'UPDATE_TEST_CASE'; payload: { projectId: string; sectionId: string; testCase: TestCase; newSectionId?: string } }
  | { type: 'DELETE_TEST_CASE'; payload: { projectId: string; sectionId: string; testCaseId: string } }
  | { type: 'MOVE_TEST_CASE', payload: { projectId: string; sourceSectionId: string; destSectionId: string; testCaseId: string } }
  | { type: 'ADD_TEST_SUITE', payload: { projectId: string; sectionName: string; testCases: Omit<TestCase, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'assignee'>[] } }
  | { type: 'ADD_BATCH_TEST_CASES', payload: { projectId: string; sectionId: string; testCases: Omit<TestCase, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'assignee'>[] } }
  | { type: 'ADD_TESTRUN'; payload: TestRun }
  | { type: 'UPDATE_TESTRUN'; payload: TestRun }
  | { type: 'DELETE_TESTRUN'; payload: string }
  | { type: 'UPDATE_TESTRUN_TESTCASE_STATUS'; payload: { testRunId: string; testCaseId: string; status: Status } }
  | { type: 'ADD_DEFECT'; payload: Defect }
  | { type: 'UPDATE_DEFECT'; payload: Defect }
  | { type: 'DELETE_DEFECT'; payload: string }
  | { type: 'ADD_REQUIREMENT'; payload: Requirement }
  | { type: 'UPDATE_REQUIREMENT'; payload: Requirement }
  | { type: 'DELETE_REQUIREMENT'; payload: string }
  | { type: 'ADD_TESTPLAN'; payload: TestPlan }
  | { type: 'UPDATE_TESTPLAN'; payload: TestPlan }
  | { type: 'DELETE_TESTPLAN'; payload: string }
  | { type: 'ADD_USER'; payload: User }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'DELETE_USER'; payload: string };