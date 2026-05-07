/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RiskLevel = 'low' | 'medium' | 'high';
export type Gender = 'Masculino' | 'Femenino' | 'Otro';

export interface Student {
  id: string;
  name: string;
  email: string;
  avatar: string;
  age: number;
  gender: Gender;
  averageGrade: number;
  connectionTime: number; // hours/week
  lateAssignments: number; // percentage
  lastLogin: string;
  riskLevel: RiskLevel;
  riskTrend: 'up' | 'down' | 'stable';
  lastIntervention?: string;
}

export interface DashboardStats {
  totalStudents: number;
  atRiskCount: number;
  averageClassGrade: number;
  engagementRate: number;
}
